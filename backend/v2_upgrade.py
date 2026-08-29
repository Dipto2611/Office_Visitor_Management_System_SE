from app import app, db
from sqlalchemy import text
import traceback

with app.app_context():
    queries = [
        "ALTER TABLE user ADD COLUMN role VARCHAR(50) DEFAULT 'host'",
        "ALTER TABLE visitor ADD COLUMN email VARCHAR(100)",
        "ALTER TABLE visitor ADD COLUMN scheduled_time DATETIME",
        "ALTER TABLE visitor ADD COLUMN display_type VARCHAR(20) DEFAULT 'qr'",
        "ALTER TABLE visitor ADD COLUMN photo TEXT"
    ]

    for q in queries:
        try:
            db.session.execute(text(q))
            print(f"Success: {q}")
        except Exception as e:
            print(f"Skipped (might already exist): {q} - {e}")
            
    # Force admin@office.com to be admin role
    try:
        db.session.execute(text("UPDATE user SET role='admin' WHERE email='admin@office.com'"))
        db.session.commit()
        print("Updated admin@office.com to role='admin'")
    except Exception as e:
        print("Failed to update admin role:", e)
        
    print("V2 Database upgrades completed!")
