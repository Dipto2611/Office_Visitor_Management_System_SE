import os
import io
import ssl
import uuid
from datetime import datetime, timedelta
from functools import wraps
from urllib.parse import quote_plus, urlsplit

from dotenv import load_dotenv
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import jwt
import bcrypt
import pytz
import pandas as pd
import qrcode
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

load_dotenv()

APP_ENV = os.getenv('APP_ENV', 'development').strip().lower()
if APP_ENV not in {'development', 'production'}:
    raise RuntimeError("APP_ENV must be 'development' or 'production'")

if APP_ENV == 'production':
    required_settings = (
        'MYSQL_HOST',
        'MYSQL_USER',
        'MYSQL_PASSWORD',
        'MYSQL_DB',
        'MYSQL_PORT',
        'ADMIN_EMAIL',
        'RECEPTIONIST_EMAIL',
        'PUBLIC_DEMO_ADMIN_EMAIL',
        'PUBLIC_DEMO_RECEPTIONIST_EMAIL',
        'SECRET_KEY',
        'JWT_SECRET_KEY',
        'CORS_ORIGINS',
    )
    missing_settings = [
        name for name in required_settings
        if not os.getenv(name) or not os.getenv(name).strip()
    ]
    if missing_settings:
        raise RuntimeError(
            'Missing required production environment variables: '
            + ', '.join(missing_settings)
        )

    SECRET_KEY = os.environ['SECRET_KEY']
    JWT_SECRET_KEY = os.environ['JWT_SECRET_KEY']
    placeholder_prefixes = ('your_', 'replace_with_', 'change_')
    if any(
        value.strip().lower().startswith(placeholder_prefixes)
        for value in (SECRET_KEY, JWT_SECRET_KEY, os.environ['MYSQL_PASSWORD'])
    ):
        raise RuntimeError('Production secrets and database passwords must not be example placeholders')
    if len(SECRET_KEY) < 32 or len(JWT_SECRET_KEY) < 32:
        raise RuntimeError('Production SECRET_KEY and JWT_SECRET_KEY must be at least 32 characters')
    if SECRET_KEY == JWT_SECRET_KEY:
        raise RuntimeError('Production SECRET_KEY and JWT_SECRET_KEY must be different')

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ['CORS_ORIGINS'].split(',')
        if origin.strip()
    ]
    if not CORS_ORIGINS:
        raise RuntimeError('CORS_ORIGINS must contain at least one HTTPS frontend origin')
    for origin in CORS_ORIGINS:
        parsed_origin = urlsplit(origin)
        if (
            parsed_origin.scheme != 'https'
            or not parsed_origin.netloc
            or parsed_origin.path not in ('', '/')
            or parsed_origin.query
            or parsed_origin.fragment
            or '*' in origin
        ):
            raise RuntimeError(
                'Production CORS_ORIGINS must contain HTTPS origins without wildcards or paths'
            )

    MYSQL_HOST = os.environ['MYSQL_HOST']
    MYSQL_USER = os.environ['MYSQL_USER']
    MYSQL_PASSWORD = os.environ['MYSQL_PASSWORD']
    MYSQL_DB = os.environ['MYSQL_DB']
    MYSQL_PORT = os.environ['MYSQL_PORT']
    if MYSQL_USER.casefold() == 'root' or MYSQL_USER.rsplit('.', 1)[-1].casefold() == 'root':
        raise RuntimeError('Production MYSQL_USER must be a dedicated non-root database account')

    PRIVATE_ADMIN_EMAIL = os.environ['ADMIN_EMAIL'].strip().casefold()
    PRIVATE_RECEPTIONIST_EMAIL = os.environ['RECEPTIONIST_EMAIL'].strip().casefold()
    PUBLIC_DEMO_ADMIN_EMAIL = os.environ['PUBLIC_DEMO_ADMIN_EMAIL'].strip().casefold()
    PUBLIC_DEMO_RECEPTIONIST_EMAIL = os.environ['PUBLIC_DEMO_RECEPTIONIST_EMAIL'].strip().casefold()
    account_emails = (
        PRIVATE_ADMIN_EMAIL,
        PRIVATE_RECEPTIONIST_EMAIL,
        PUBLIC_DEMO_ADMIN_EMAIL,
        PUBLIC_DEMO_RECEPTIONIST_EMAIL,
    )
    if len(set(account_emails)) != len(account_emails):
        raise RuntimeError('Private and public demo accounts must use distinct email addresses')
else:
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    MYSQL_DB = os.getenv('MYSQL_DB', 'ovms_db')
    MYSQL_PORT = os.getenv('MYSQL_PORT', '3306')
    PRIVATE_ADMIN_EMAIL = os.getenv('ADMIN_EMAIL', '').strip().casefold()
    PRIVATE_RECEPTIONIST_EMAIL = os.getenv('RECEPTIONIST_EMAIL', '').strip().casefold()
    PUBLIC_DEMO_ADMIN_EMAIL = os.getenv('PUBLIC_DEMO_ADMIN_EMAIL', '').strip().casefold()
    PUBLIC_DEMO_RECEPTIONIST_EMAIL = os.getenv(
        'PUBLIC_DEMO_RECEPTIONIST_EMAIL',
        ''
    ).strip().casefold()
    SECRET_KEY = os.getenv('SECRET_KEY', 'change_this_secret_key')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', SECRET_KEY)
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            'CORS_ORIGINS',
            'http://localhost:5173,http://127.0.0.1:5173'
        ).split(',')
        if origin.strip()
    ]

app = Flask(__name__)
CORS(app, origins=CORS_ORIGINS)

# ================= CONFIG =================
app.config['SQLALCHEMY_DATABASE_URI'] = (
    f"mysql+pymysql://{MYSQL_USER}:{quote_plus(MYSQL_PASSWORD)}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}"
)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = SECRET_KEY
app.config['JWT_SECRET_KEY'] = JWT_SECRET_KEY
app.config['APP_ENV'] = APP_ENV
app.config['MYSQL_DB'] = MYSQL_DB
app.config['PUBLIC_DEMO_ACCOUNT_EMAILS'] = frozenset(
    email for email in (PUBLIC_DEMO_ADMIN_EMAIL, PUBLIC_DEMO_RECEPTIONIST_EMAIL) if email
)

if APP_ENV == 'production':
    mysql_ssl_ca = os.getenv('MYSQL_SSL_CA', '').strip() or None
    mysql_tls_context = ssl.create_default_context(cafile=mysql_ssl_ca)
    mysql_tls_context.minimum_version = ssl.TLSVersion.TLSv1_2
    app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
        'connect_args': {'ssl': mysql_tls_context},
        'pool_pre_ping': True,
        'pool_recycle': 300,
    }

db = SQLAlchemy(app)

# ================= TIMEZONE HELPERS =================
IST = pytz.timezone('Asia/Kolkata')

def get_ist_now():
    return datetime.now(IST)

def is_public_demo_account(user):
    return (user.email or '').strip().casefold() in app.config['PUBLIC_DEMO_ACCOUNT_EMAILS']

def can_demo_account_access_visitor(user, visitor):
    return not is_public_demo_account(user) or visitor.user_id == user.id

# ================= MODELS =================

class User(db.Model):
    __tablename__ = 'user'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(50), default='receptionist')

class Visitor(db.Model):
    __tablename__ = 'visitor'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    host = db.Column(db.String(100))
    purpose = db.Column(db.String(200))
    qr_token = db.Column(db.String(200), unique=True, nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending, checked-in, checked-out
    checkin_time = db.Column(db.DateTime)
    checkout_time = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=get_ist_now)
    email = db.Column(db.String(100))
    scheduled_time = db.Column(db.DateTime)
    display_type = db.Column(db.String(20), default='qr')
    photo = db.Column(db.Text)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    token_expires_at = db.Column(db.DateTime)
    expected_checkout = db.Column(db.DateTime)

    def to_dict(self):
        # Calculate Overstay: use expected_checkout if set, otherwise default 8-hour rule
        is_overstay = False
        if self.status == 'checked-in' and self.checkin_time:
            now_naive = get_ist_now().replace(tzinfo=None)
            if self.expected_checkout:
                # Custom limit: overstay if current time exceeds the expected checkout
                is_overstay = now_naive > self.expected_checkout
            else:
                # Default: overstay if checked in for more than 8 hours
                is_overstay = (now_naive - self.checkin_time) > timedelta(hours=8)

        return {
            "id": self.id,
            "name": self.name,
            "phone": self.phone,
            "host": self.host,
            "purpose": self.purpose,
            "status": self.status,
            "checkin_time": self.checkin_time.strftime("%d %b %Y, %I:%M %p IST") if self.checkin_time else None,
            "checkout_time": self.checkout_time.strftime("%d %b %Y, %I:%M %p IST") if self.checkout_time else None,
            "qr_token": self.qr_token,
            "created_at": self.created_at.strftime("%d %b %Y, %I:%M %p IST") if self.created_at else None,
            "email": self.email,
            "scheduled_time": self.scheduled_time.strftime("%d %b %Y, %I:%M %p IST") if self.scheduled_time else None,
            "display_type": self.display_type,
            "photo": self.photo,
            "is_overstay": is_overstay,
            "token_expires_at": self.token_expires_at.strftime("%d %b %Y, %I:%M %p IST") if self.token_expires_at else None,
            "expected_checkout": self.expected_checkout.strftime("%d %b %Y, %I:%M %p IST") if self.expected_checkout else None
        }

# ================= AUTH DECORATOR =================

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get('Authorization')

        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'message': 'Token missing or invalid format'}), 401

        try:
            token = auth_header.split(" ")[1]
            jwt_secret = app.config.get('JWT_SECRET_KEY') or app.config.get('SECRET_KEY')
            data = jwt.decode(token, jwt_secret, algorithms=["HS256"])
            current_user = User.query.filter_by(id=data['sub']).first()
            if not current_user:
                return jsonify({'message': 'User not found'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token expired'}), 401
        except Exception as e:
            return jsonify({'message': 'Invalid token'}), 401

        return f(current_user, *args, **kwargs)

    return decorated

# ================= ROUTES =================

@app.route("/")
def home():
    return jsonify({"message": "Backend AMS V2.2 (IST-Compliant) Running ✅"})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Missing email or password'}), 400

    email = data.get('email')
    password = data.get('password')

    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({'message': 'User not found'}), 404

    # Check password
    try:
        if bcrypt.checkpw(password.encode('utf-8'), user.password.encode('utf-8')):
            jwt_secret = app.config.get('JWT_SECRET_KEY') or app.config.get('SECRET_KEY')
            token = jwt.encode({
                'sub': user.id,
                'email': user.email,
                'role': user.role,
                'exp': datetime.utcnow() + timedelta(days=7)
            }, jwt_secret, algorithm="HS256")

            return jsonify({
                'token': token,
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'role': user.role
                }
            })
        else:
            return jsonify({'message': 'Invalid credentials'}), 401
    except Exception as e:
        return jsonify({'message': f'Error checking password status: {str(e)}'}), 500

@app.route('/api/register', methods=['POST'])
@token_required
def register(current_user):
    # Admin is now allowed to register visitors as well (Fixing TC-02)
    data = request.get_json()
    
    # Enforce mandatory fields at backend level
    required_fields = ["name", "phone", "host", "purpose", "scheduled_time"]
    if not data or not all(data.get(k) for k in required_fields):
        return jsonify({'message': 'Missing mandatory fields (Name, Phone, Host, Purpose, Time)'}), 400

    # Phone Uniqueness Check
    existing_visitor = Visitor.query.filter_by(phone=data['phone']).first()
    if existing_visitor:
        return jsonify({'message': f'Phone number {data["phone"]} is already present in the DB!'}), 400

    qr_token = str(uuid.uuid4())
    
    # Parse scheduled_time securely and localize it to IST
    scheduled_dt = None
    if data.get('scheduled_time'):
        try:
            temp_dt = datetime.fromisoformat(data['scheduled_time'].replace('Z', '+00:00'))
            scheduled_dt = temp_dt.astimezone(IST)
        except ValueError:
            pass

    # Parse expected_checkout time (optional custom overstay limit)
    expected_checkout_dt = None
    if data.get('expected_checkout'):
        try:
            temp_dt = datetime.fromisoformat(data['expected_checkout'].replace('Z', '+00:00'))
            expected_checkout_dt = temp_dt.astimezone(IST)
        except ValueError:
            pass

    visitor = Visitor(
        name=data['name'],
        phone=data['phone'],
        host=data.get('host', ''),
        purpose=data.get('purpose', ''),
        qr_token=qr_token,
        email=data.get('email'),
        scheduled_time=scheduled_dt,
        display_type=data.get('display_type', 'qr'),
        photo=data.get('photo', ''),
        user_id=current_user.id,
        token_expires_at=get_ist_now() + timedelta(days=1),
        expected_checkout=expected_checkout_dt
    )

    db.session.add(visitor)
    db.session.commit()
    
    return jsonify({
        'message': 'Visitor Registered Successfully (IST Rec)' ,
        'visitor': visitor.to_dict(),
        'qrToken': qr_token
    }), 201

# ================= BULK PDF GENERATOR =================

def generate_bulk_pdf(visitors_list):
    """Generate a single PDF with boarding-pass style badges for all visitors.
    Layout: 2 badges per A4 page, each badge is a dark-left + white-right card.
    """
    buf = io.BytesIO()
    badge_w = 535  # 595 - 60
    badge_h = 260
    
    # Custom pagesize for a single perfectly cropped badge
    c = canvas.Canvas(buf, pagesize=(badge_w + 60, badge_h + 60))
    margin_x = 30
    bx = margin_x
    by = 30
    
    dark_color = HexColor('#0f172a')  # slate-950
    accent_color = HexColor('#4f46e5')  # indigo-600
    text_dark = HexColor('#1e293b')
    text_light = HexColor('#94a3b8')
    
    left_panel_w = 180
    
    for idx, v in enumerate(visitors_list):
        # --- LEFT PANEL (Dark with QR) ---
        c.setFillColor(dark_color)
        c.roundRect(bx, by, left_panel_w, badge_h, 12, fill=1, stroke=0)
        
        # "VISITOR PASS" label
        c.setFillColor(HexColor('#ffffff'))
        c.setFont('Helvetica-Bold', 6)
        c.drawCentredString(bx + left_panel_w / 2, by + badge_h - 25, 'VISITOR PASS')
        
        # QR Code
        qr_img = qrcode.make(v['qr_token'], box_size=4, border=1)
        qr_buf = io.BytesIO()
        qr_img.save(qr_buf, format='PNG')
        qr_buf.seek(0)
        from reportlab.lib.utils import ImageReader
        qr_reader = ImageReader(qr_buf)
        qr_size = 120
        qr_x = bx + (left_panel_w - qr_size) / 2
        qr_y = by + (badge_h - qr_size) / 2 - 5
        
        # White background behind QR
        c.setFillColor(HexColor('#ffffff'))
        c.roundRect(qr_x - 6, qr_y - 6, qr_size + 12, qr_size + 12, 8, fill=1, stroke=0)
        c.drawImage(qr_reader, qr_x, qr_y, qr_size, qr_size)
        
        # Token ID
        c.setFillColor(HexColor('#cbd5e1'))
        c.setFont('Courier-Bold', 8)
        token_short = v['qr_token'][:8].upper()
        c.drawCentredString(bx + left_panel_w / 2, by + 15, token_short)
        
        # --- RIGHT PANEL (White with details) ---
        right_x = bx + left_panel_w
        right_w = badge_w - left_panel_w
        
        # White background
        c.setFillColor(HexColor('#ffffff'))
        c.roundRect(right_x, by, right_w, badge_h, 12, fill=1, stroke=0)
        
        # Border around right panel
        c.setStrokeColor(HexColor('#e2e8f0'))
        c.setLineWidth(0.5)
        c.roundRect(right_x, by, right_w, badge_h, 12, fill=0, stroke=1)
        
        # Header: "OVMS Portal"
        c.setFillColor(accent_color)
        c.setFont('Helvetica-Bold', 6)
        c.drawString(right_x + 20, by + badge_h - 30, 'OVMS PORTAL — OFFICE VISITOR MANAGEMENT')
        
        # Name
        c.setFillColor(text_dark)
        c.setFont('Helvetica-Bold', 20)
        name_display = v['name'][:20].upper()
        c.drawString(right_x + 20, by + badge_h - 55, name_display)
        
        # Details grid
        detail_y = by + badge_h - 85
        col1_x = right_x + 20
        col2_x = right_x + right_w / 2 + 10
        
        def draw_field(x, y, label, value):
            c.setFillColor(text_light)
            c.setFont('Helvetica-Bold', 6)
            c.drawString(x, y + 10, label.upper())
            c.setFillColor(text_dark)
            c.setFont('Helvetica-Bold', 9)
            c.drawString(x, y, str(value)[:25])
        
        draw_field(col1_x, detail_y, 'Host', v.get('host', 'General'))
        draw_field(col2_x, detail_y, 'Purpose', v.get('purpose', 'Visit'))
        phone_val = str(v.get('phone', '—'))
        if phone_val and phone_val != '—' and not phone_val.startswith('+91'):
            phone_val = f'+91 {phone_val}'
        draw_field(col1_x, detail_y - 35, 'Phone', phone_val)
        draw_field(col2_x, detail_y - 35, 'Email', v.get('email', '—'))
        
        # Registration time
        c.setFillColor(text_light)
        c.setFont('Helvetica-Bold', 6)
        c.drawString(col1_x, detail_y - 70 + 10, 'CHECK-IN TIME')
        c.setFillColor(text_dark)
        c.setFont('Helvetica-Bold', 9)
        reg_time = get_ist_now().strftime('%d %b %Y, %I:%M %p IST')
        c.drawString(col1_x, detail_y - 70, reg_time)
        
        # Bottom accent bar
        c.setFillColor(accent_color)
        c.rect(right_x, by, right_w, 6, fill=1, stroke=0)
        
        # Start a new page for each badge
        if idx < len(visitors_list) - 1:
            c.showPage()
    
    c.save()
    buf.seek(0)
    return buf

# ================= BULK REGISTER ROUTE =================

@app.route('/api/bulk-register', methods=['POST'])
@token_required
def bulk_register(current_user):
    """Accept a CSV/XLSX file upload, register all students, return a combined PDF."""
    
    # 1. Get file and common fields
    if 'file' not in request.files:
        return jsonify({'message': 'No file uploaded'}), 400
    
    file = request.files['file']
    if not file.filename:
        return jsonify({'message': 'Empty filename'}), 400
    
    common_host = request.form.get('host', 'General Office')
    common_purpose = request.form.get('purpose', 'Group Visit')
    
    # Parse expected_checkout if provided
    expected_checkout_dt = None
    ec_raw = request.form.get('expected_checkout', '')
    if ec_raw:
        try:
            temp_dt = datetime.fromisoformat(ec_raw.replace('Z', '+00:00'))
            expected_checkout_dt = temp_dt.astimezone(IST)
        except ValueError:
            pass
    
    # 2. Parse file
    filename = file.filename.lower()
    try:
        if filename.endswith('.csv'):
            df = pd.read_csv(file)
        elif filename.endswith('.xlsx'):
            df = pd.read_excel(file, engine='openpyxl')
        elif filename.endswith('.xls'):
            df = pd.read_excel(file, engine='xlrd')
        else:
            return jsonify({'message': 'Unsupported file format. Use CSV, XLSX, or XLS.'}), 400
    except Exception as e:
        return jsonify({'message': f'Failed to parse file: {str(e)}'}), 400
    
    # 3. Clean & validate
    df = df.dropna(how='all')  # Remove completely empty rows
    df.columns = [col.strip().lower() for col in df.columns]  # Normalize headers
    
    if 'name' not in df.columns:
        return jsonify({'message': 'CSV/Excel must have a "name" column.'}), 400
    
    # Remove rows with empty names
    df = df[df['name'].notna() & (df['name'].astype(str).str.strip() != '')]
    
    if len(df) == 0:
        return jsonify({'message': 'No valid entries found in file.'}), 400
    
    if len(df) > 200:
        return jsonify({'message': f'Too many entries ({len(df)}). Maximum is 200.'}), 400
    
    # 4. Bulk insert with transaction safety
    created_visitors = []
    failed_entries = []
    
    try:
        for _, row in df.iterrows():
            name = str(row.get('name', '')).strip()
            phone = str(row.get('phone', '')).strip() if pd.notna(row.get('phone')) else ''
            email = str(row.get('email', '')).strip() if pd.notna(row.get('email')) else ''
            host = str(row.get('host', '')).strip() if pd.notna(row.get('host')) and str(row.get('host', '')).strip() else common_host
            purpose = str(row.get('purpose', '')).strip() if pd.notna(row.get('purpose')) and str(row.get('purpose', '')).strip() else common_purpose
            
            if not name:
                failed_entries.append({'name': '(empty)', 'reason': 'Name is required'})
                continue
            
            qr_token = str(uuid.uuid4())
            
            visitor = Visitor(
                name=name,
                phone=phone,
                host=host,
                purpose=purpose,
                qr_token=qr_token,
                email=email if email else None,
                display_type='qr',
                user_id=current_user.id,
                token_expires_at=get_ist_now() + timedelta(days=1),
                expected_checkout=expected_checkout_dt
            )
            db.session.add(visitor)
            created_visitors.append({
                'name': name,
                'phone': phone,
                'email': email,
                'host': host,
                'purpose': purpose,
                'qr_token': qr_token
            })
        
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Database error: {str(e)}'}), 500
    
    if not created_visitors:
        return jsonify({'message': 'No visitors were created. Check your file data.'}), 400
    
    # 5. Generate combined PDF
    try:
        pdf_buffer = generate_bulk_pdf(created_visitors)
    except Exception as e:
        # Visitors are already saved, return success info even if PDF fails
        return jsonify({
            'message': f'{len(created_visitors)} visitors registered, but PDF generation failed: {str(e)}',
            'success_count': len(created_visitors),
            'failed_count': len(failed_entries)
        }), 207
    
    # 6. Return PDF file
    return send_file(
        pdf_buffer,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'bulk_passes_{get_ist_now().strftime("%Y%m%d_%H%M%S")}.pdf'
    )


@app.route('/api/checkin', methods=['POST'])
@token_required
def checkin(current_user):
    # Admin is now allowed to perform check-ins (Fixing TC-02)
    data = request.get_json()
    qr_token = data.get('qrToken')

    if not qr_token:
        return jsonify({'message': 'Missing qrToken'}), 400

    visitor = Visitor.query.filter_by(qr_token=qr_token).first()

    if not visitor:
        return jsonify({'message': 'Invalid QR or Visitor not found'}), 404

    if not can_demo_account_access_visitor(current_user, visitor):
        return jsonify({'message': 'Public demo accounts can only manage their own visitors.'}), 403

    # Check for token expiration
    if visitor.token_expires_at:
        # DB stores naive UTC-equivalent IST, so we compare safely
        if get_ist_now().replace(tzinfo=None) > visitor.token_expires_at:
            return jsonify({'message': 'QR Token has expired. Please register again.'}), 400

    if visitor.status != "pending":
        return jsonify({'message': f'Invalid state (current status: {visitor.status})'}), 400
        
    if visitor.scheduled_time:
        # Prevent early check-in (allow 15 mins grace period, compare in IST)
        if get_ist_now() < (visitor.scheduled_time.astimezone(IST) - timedelta(minutes=15)):
            return jsonify({'message': f'Too early for check-in. Scheduled for {visitor.scheduled_time.strftime("%I:%M %p IST")}'}), 400

    visitor.status = "checked-in"
    visitor.checkin_time = get_ist_now()
    db.session.commit()

    host_name = visitor.host if visitor.host else "Admin"
    return jsonify({
        'message': f'Entry Allowed. Host ({host_name}) notified.',
        'visitor': visitor.to_dict()
    })

@app.route('/api/checkout', methods=['POST'])
@token_required
def checkout(current_user):
    # Admin is now allowed to perform check-outs (Fixing TC-02)
    data = request.get_json()
    qr_token = data.get('qrToken')

    if not qr_token:
        return jsonify({'message': 'Missing qrToken'}), 400

    visitor = Visitor.query.filter_by(qr_token=qr_token).first()

    if not visitor:
        return jsonify({'message': 'Invalid QR or Visitor not found'}), 404

    if not can_demo_account_access_visitor(current_user, visitor):
        return jsonify({'message': 'Public demo accounts can only manage their own visitors.'}), 403

    if visitor.status != "checked-in":
        return jsonify({'message': 'Visitor not checked in'}), 400

    visitor.status = "checked-out"
    visitor.checkout_time = get_ist_now()
    db.session.commit()

    return jsonify({
        'message': 'Exit Recorded',
        'visitor': visitor.to_dict()
    })

@app.route('/api/visitor/<int:visitor_id>', methods=['DELETE'])
@token_required
def delete_visitor(current_user, visitor_id):
    if current_user.role != 'admin':
        return jsonify({'message': 'Unauthorized. Admin access required.'}), 403

    if is_public_demo_account(current_user):
        return jsonify({'message': 'Deletion is disabled for public demo accounts.'}), 403

    visitor = Visitor.query.get(visitor_id)
    if not visitor:
        return jsonify({'message': 'Visitor not found'}), 404

    db.session.delete(visitor)
    db.session.commit()

    return jsonify({'message': f'Visitor {visitor.name} deleted successfully'})

@app.route('/api/dashboard', methods=['GET'])
@token_required
def get_dashboard(current_user):
    search = request.args.get('search', '').strip()
    status = request.args.get('status', '').strip()
    date_val = request.args.get('date', '').strip()

    query = Visitor.query

    # Role-based restriction
    if current_user.role != 'admin' or is_public_demo_account(current_user):
        query = query.filter_by(user_id=current_user.id)
    
    # Text Search Filter
    if search:
        search_fmt = f"%{search}%"
        query = query.filter(db.or_(
            Visitor.name.ilike(search_fmt),
            Visitor.phone.ilike(search_fmt),
            Visitor.host.ilike(search_fmt)
        ))
    
    # Status filter
    if status and status != 'all':
        query = query.filter_by(status=status)

    # Date filter
    if date_val:
        # Assumes date_val is 'YYYY-MM-DD'
        query = query.filter(db.func.date(Visitor.created_at) == date_val)

    visitors = query.order_by(Visitor.created_at.desc()).all()
    return jsonify({
        'visitors': [v.to_dict() for v in visitors]
    })
    
@app.route('/api/analytics', methods=['GET'])
@token_required
def get_analytics(current_user):
    query = Visitor.query
    if current_user.role != 'admin' or is_public_demo_account(current_user):
        query = query.filter_by(user_id=current_user.id)

    total = query.count()
    checked_in = query.filter_by(status='checked-in').count()
    checked_out = query.filter_by(status='checked-out').count()
    pending = query.filter_by(status='pending').count()
    
    return jsonify({
        'total_visitors': total,
        'checked_in_count': checked_in,
        'checked_out_count': checked_out,
        'pending_count': pending
    })

# ================= MAIN =================

if __name__ == '__main__':
    app.run(
        host='127.0.0.1',
        port=int(os.getenv('PORT', '5001')),
        debug=APP_ENV == 'development',
    )
