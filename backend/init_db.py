import os

import bcrypt
from sqlalchemy import inspect

from app import MYSQL_DB, MYSQL_HOST, User, app, db


def required_setting(name):
    value = os.getenv(name)
    if not value or not value.strip():
        raise RuntimeError(f'{name} must be set explicitly')
    return value


def main():
    if os.getenv('OVMS_ALLOW_DB_INIT') != 'YES':
        raise RuntimeError("Set OVMS_ALLOW_DB_INIT=YES to authorize fresh-database initialization")

    confirmed_database = required_setting('OVMS_INIT_CONFIRM_DB')
    if confirmed_database != MYSQL_DB:
        raise RuntimeError('OVMS_INIT_CONFIRM_DB must exactly match MYSQL_DB')

    confirmed_host = required_setting('OVMS_INIT_CONFIRM_HOST')
    if confirmed_host != MYSQL_HOST:
        raise RuntimeError('OVMS_INIT_CONFIRM_HOST must exactly match MYSQL_HOST')

    admin_email = required_setting('ADMIN_EMAIL')
    admin_password = required_setting('ADMIN_PASSWORD')
    receptionist_email = required_setting('RECEPTIONIST_EMAIL')
    receptionist_password = required_setting('RECEPTIONIST_PASSWORD')
    public_demo_admin_email = required_setting('PUBLIC_DEMO_ADMIN_EMAIL')
    public_demo_admin_password = required_setting('PUBLIC_DEMO_ADMIN_PASSWORD')
    public_demo_receptionist_email = required_setting('PUBLIC_DEMO_RECEPTIONIST_EMAIL')
    public_demo_receptionist_password = required_setting('PUBLIC_DEMO_RECEPTIONIST_PASSWORD')

    emails = (
        admin_email,
        receptionist_email,
        public_demo_admin_email,
        public_demo_receptionist_email,
    )
    if len({email.strip().casefold() for email in emails}) != len(emails):
        raise RuntimeError('Private and public demo accounts must use different email addresses')

    passwords = (
        admin_password,
        receptionist_password,
        public_demo_admin_password,
        public_demo_receptionist_password,
    )
    if len(set(passwords)) != len(passwords):
        raise RuntimeError('Each private and public demo account must use a different password')

    for password in passwords:
        if len(password) < 12 or len(password.encode('utf-8')) > 72:
            raise RuntimeError('Initialization passwords must be 12-72 UTF-8 bytes')
        if password.casefold().startswith(('change_', 'your_', 'replace_with_')):
            raise RuntimeError('Replace example passwords before initializing the database')

    admin_hash = bcrypt.hashpw(admin_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    receptionist_hash = bcrypt.hashpw(
        receptionist_password.encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')
    public_demo_admin_hash = bcrypt.hashpw(
        public_demo_admin_password.encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')
    public_demo_receptionist_hash = bcrypt.hashpw(
        public_demo_receptionist_password.encode('utf-8'),
        bcrypt.gensalt()
    ).decode('utf-8')

    with app.app_context():
        inspector = inspect(db.engine)
        existing_tables = inspector.get_table_names()
        existing_views = inspector.get_view_names()
        if existing_tables or existing_views:
            existing_objects = existing_tables + existing_views
            raise RuntimeError(
                'Refusing initialization because the configured database is not empty: '
                + ', '.join(existing_objects)
            )

        db.create_all()
        db.session.add_all([
            User(email=admin_email, password=admin_hash, role='admin'),
            User(email=receptionist_email, password=receptionist_hash, role='receptionist'),
            User(email=public_demo_admin_email, password=public_demo_admin_hash, role='admin'),
            User(
                email=public_demo_receptionist_email,
                password=public_demo_receptionist_hash,
                role='receptionist'
            )
        ])
        try:
            db.session.commit()
        except Exception:
            db.session.rollback()
            raise

    print(f'Initialized fresh database {MYSQL_DB} with private and public demo accounts.')


if __name__ == '__main__':
    main()
