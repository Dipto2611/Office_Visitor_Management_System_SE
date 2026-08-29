import os

import bcrypt

from app import app, db, User

ADMIN_EMAIL = os.getenv('ADMIN_EMAIL', 'admin@company.com')
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'change_admin_password')

with app.app_context():
    u = User.query.filter_by(email=ADMIN_EMAIL).first()
    if u:
        hashed = bcrypt.hashpw(ADMIN_PASSWORD.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        u.password = hashed
        db.session.commit()
        print(f'Password reset successfully for {ADMIN_EMAIL}!')
    else:
        print(f'User {ADMIN_EMAIL} not found!')
