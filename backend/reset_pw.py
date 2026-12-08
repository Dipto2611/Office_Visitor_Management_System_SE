import os

import bcrypt
from dotenv import load_dotenv

def main():
    load_dotenv()

    admin_email = os.getenv('ADMIN_EMAIL')
    admin_password = os.getenv('ADMIN_PASSWORD')
    if not admin_email or not admin_password:
        raise RuntimeError('Set ADMIN_EMAIL and ADMIN_PASSWORD explicitly before resetting a password')

    from app import app, db, User

    with app.app_context():
        user = User.query.filter_by(email=admin_email).first()
        if user:
            hashed = bcrypt.hashpw(admin_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            user.password = hashed
            db.session.commit()
            print(f'Password reset successfully for {admin_email}!')
        else:
            print(f'User {admin_email} not found!')


if __name__ == '__main__':
    main()
