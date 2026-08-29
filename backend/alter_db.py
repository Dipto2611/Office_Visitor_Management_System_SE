from app import app, db
from sqlalchemy import text
import traceback

with app.app_context():
    try:
        db.session.execute(text("ALTER TABLE visitor ADD COLUMN host VARCHAR(100)"))
        print("Added 'host' column")
    except Exception as e:
        print("Host column might already exist or error:", e)

    try:
        db.session.execute(text("ALTER TABLE visitor ADD COLUMN purpose VARCHAR(200)"))
        print("Added 'purpose' column")
    except Exception as e:
        print("Purpose column might already exist or error:", e)
        
    db.session.commit()
    print("Database schema updated!")
