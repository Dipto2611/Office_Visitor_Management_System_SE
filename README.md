# Office Visitor Management System (OVMS)

A full-stack web application for managing office visitors, visitor registration, QR-based check-in and check-out, visitor badges, and administrative tracking in a secure and user-friendly workflow.

OVMS was developed as an academic Software Engineering project with a practical, enterprise-style approach to authentication, visitor management, database operations, QR processing, PDF generation, and role-based access control.

## Features

- JWT-based authentication
- Admin and receptionist role-based access
- Single visitor registration
- Bulk visitor registration using CSV/XLSX files
- QR code generation for each visitor
- QR-based check-in and check-out
- Visitor badge generation
- PDF pass generation
- Visitor dashboard and status tracking
- Overstay monitoring
- Search and filtering of visitor records
- Responsive web interface

## Technology Stack

### Frontend
- React.js
- Vite
- Axios
- HTML5
- CSS3
- JavaScript

### Backend
- Python
- Flask
- Flask-SQLAlchemy
- SQLAlchemy
- Flask-CORS

### Database
- MySQL

### Security
- JWT authentication
- Bcrypt password hashing
- Environment-based configuration

### Processing and PDF Generation
- Pandas
- ReportLab
- qrcode
- pytz

## System Architecture

```text
React Frontend
      |
      v
  Flask REST API
      |
      v
SQLAlchemy ORM
      |
      v
MySQL Database
```

## Project Structure

```text
OVMS_SEModel/
├── .gitignore
├── README.md
├── backend/
│   ├── app.py
│   ├── alter_db.py
│   ├── credentials.example.txt
│   ├── requirements.txt
│   ├── reset_pw.py
│   ├── run.sh
│   ├── test_api.py
│   └── v2_upgrade.py
├── doc/
│   ├── 1.png
│   ├── 2.png
│   ├── 3.png
│   ├── 4.png
│   ├── 5.png
│   └── 6.png
├── frontend/
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── eslint.config.js
│   ├── vite.config.js
│   ├── public/
│   └── src/
├── live_sql.txt
└── credentials.txt   # local-only, not for GitHub
```

> Local files such as `.env`, `credentials.txt`, virtual environments, `node_modules`, build folders, and Python cache files are intentionally excluded from GitHub.
> Local-only visitor test CSVs are also excluded from version control.

## Prerequisites

Before running the project, make sure you have:

- Python
- Node.js and npm
- MySQL Server
- Git

The application is designed to work on both Windows and Linux.

## Installation and Setup

### 1. Clone the Repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd OVMS_SEModel
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

#### Windows

```powershell
venv\Scripts\activate
```

#### Linux/macOS

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a local `backend/.env` file using `backend/.env.example` as a template. Development mode defaults to local settings; production mode requires explicit database settings, independent secret keys, HTTPS frontend origins, and distinct private/public account emails.

Example:

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=your_mysql_username
MYSQL_PASSWORD=your_mysql_password
MYSQL_DB=ovms_db

APP_ENV=development
SECRET_KEY=replace_with_a_random_secret_at_least_32_characters
JWT_SECRET_KEY=use_a_different_random_secret_at_least_32_characters
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MYSQL_SSL_CA=
```

Replace the values with your own local setup.

> Do not commit `.env` files to GitHub.
> Production must set `APP_ENV=production`, distinct strong `SECRET_KEY` and `JWT_SECRET_KEY` values, database connection variables, four distinct `ADMIN_EMAIL`, `RECEPTIONIST_EMAIL`, `PUBLIC_DEMO_ADMIN_EMAIL`, and `PUBLIC_DEMO_RECEPTIONIST_EMAIL` values, and comma-separated HTTPS `CORS_ORIGINS`. Use a dedicated non-root MySQL account for the app. Production connections require TLS 1.2+ with certificate-chain and hostname verification; Python's system CA store is used unless `MYSQL_SSL_CA` points to a CA bundle. SQLAlchemy enables connection pre-ping and recycles pooled connections every five minutes.
> Never place backend database credentials or signing keys in frontend `VITE_` variables.

## Database Setup

OVMS uses MySQL as its database layer.

Make sure MySQL Server is installed and running locally.

Create the database:

```sql
CREATE DATABASE ovms_db;
```

The database name should match:

```env
MYSQL_DB=ovms_db
```

Tables and initial accounts are created only by explicitly running `backend/init_db.py` against an empty database. It requires `OVMS_ALLOW_DB_INIT=YES`, `OVMS_INIT_CONFIRM_DB` to exactly match `MYSQL_DB`, and `OVMS_INIT_CONFIRM_HOST` to exactly match `MYSQL_HOST`; it refuses databases that already contain tables or views. Configure unique credentials and email addresses for the private Admin, private Receptionist, public demo Admin, and public demo Receptionist before running it. It does not migrate an existing schema or reset existing passwords.

The public demo Admin retains the Admin role and existing workflows, except visitor deletion is rejected server-side for designated public demo accounts. The private Admin remains fully privileged. There is no public password-change endpoint; do not use private account credentials as demo credentials.

> The repository does not include a live database, personal database credentials, or private database passwords. Each user must configure their own local MySQL setup.
> Do not run the initializer against historical or production data without verifying the configured host and database name. No database initialization is performed automatically at application startup.

## Running the Application

OVMS requires the backend and frontend to run in separate terminals.

### Start the Backend

From the backend directory:

```bash
cd backend
python app.py
```

Backend URL:

```text
http://localhost:5001
```

For Windows local development, use the project virtual environment's Python. `APP_ENV=development` enables Flask debug mode; production must use Gunicorn with debug disabled. Direct startup does not create tables or seed accounts.

For Linux production hosting, run the backend from its directory with:

```bash
gunicorn --bind 0.0.0.0:$PORT app:app
```

For Render, set the service root directory to `backend`, the build command to `pip install -r requirements.txt`, and the start command to `gunicorn --bind 0.0.0.0:$PORT app:app`. Set `PYTHON_VERSION=3.12.10` to match the locally tested runtime; this avoids relying on Render's current 3.14 default, which has not been validated with the pinned packages.

Set `APP_ENV=production` and configure `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DB`, `SECRET_KEY`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `ADMIN_EMAIL`, `RECEPTIONIST_EMAIL`, `PUBLIC_DEMO_ADMIN_EMAIL`, and `PUBLIC_DEMO_RECEPTIONIST_EMAIL` in Render. Use the dedicated non-root TiDB runtime account, separate signing keys, and only the HTTPS Vercel origin in `CORS_ORIGINS`; `MYSQL_SSL_CA` is optional when using Python's system CA store. The production app rejects missing or example secret/database values, rejects the TiDB `root` account, and verifies TLS certificates and hostnames. Database initialization credentials and private account passwords are for the approved one-time initializer only; do not add them to the deployed service environment.

### Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### Vercel Frontend

Set the Vercel project root directory to `frontend`, use the Vite framework preset, build with `npm run build`, and use `dist` as the output directory. `frontend/vercel.json` provides the SPA fallback required by the app's `BrowserRouter`. Set `VITE_API_URL` to the Render API URL ending in `/api`, and set `VITE_DEMO_ADMIN_EMAIL`, `VITE_DEMO_ADMIN_PASSWORD`, `VITE_DEMO_RECEPTIONIST_EMAIL`, and `VITE_DEMO_RECEPTIONIST_PASSWORD` to the dedicated public demo account credentials. These demo credentials are embedded in the frontend bundle; do not put database credentials, private account passwords, or signing keys in Vercel.

## Application Workflow

1. Open the application in the browser.
2. Log in using a configured account.
3. View the dashboard.
4. Register a visitor individually.
5. Upload a CSV/XLSX/XLS file for bulk registration.
6. Generate visitor QR codes and badges.
7. Use the QR scanner for check-in and check-out.
8. Monitor visitor status and overstay conditions.

## Visitor Registration

### Single Visitor Registration

The system:

1. Accepts visitor details.
2. Validates the input.
3. Stores the visitor record in MySQL.
4. Creates a QR token.
5. Generates a badge or PDF.

### Bulk Visitor Registration

The bulk registration module accepts CSV/XLSX files and:

1. Reads the uploaded file using Pandas.
2. Validates the visitor data.
3. Processes entries in batches.
4. Stores valid records in MySQL.
5. Generates QR codes and visitor passes.

## QR Check-In / Check-Out

```text
Visitor QR Code
      |
      v
QR Scanner
      |
      v
QR Token Validation
      |
      v
Backend API
      |
      v
Database Update
      |
      v
Check-In / Check-Out Status
```

The application validates QR tokens and updates the visitor status and timestamps accordingly.

## Screenshots

### Login

![OVMS Login](doc/1.png)

### Dashboard

![OVMS Dashboard](doc/2.png)

### Visitor Registration

![OVMS Visitor Registration](doc/3.png)

### Bulk Visitor Registration

![OVMS Bulk Registration](doc/4.png)

### QR Scanner

![OVMS QR Scanner](doc/5.png)

### Visitor Badge

![OVMS Visitor Badge](doc/6.png)

## Security

The project includes:

- JWT-based authentication
- Role-based access control
- Bcrypt password hashing
- Environment-based database configuration
- Environment-based secret keys
- Local-only credential handling

Sensitive files such as `.env`, `credentials.txt`, database passwords, and signing keys must remain local and must never be committed to GitHub. `frontend/.env` may contain only public frontend configuration. Any `VITE_DEMO_*` login values are included in the public browser bundle and must match only the dedicated public demo accounts for fictional portfolio data, never private account credentials.

## Troubleshooting

### Python command not found

```bash
python --version
```

On some Linux systems:

```bash
python3 --version
```

### Python dependency error

Activate the virtual environment and run:

```bash
pip install -r requirements.txt
```

### MySQL connection error

Check that:

- MySQL Server is installed and running
- The `ovms_db` database exists
- The username and password in `.env` are correct
- The MySQL port is correct

Default MySQL port:

```text
3306
```

### Frontend dependency error

From the frontend folder:

```bash
npm install
npm run dev
```

### Backend and Frontend Connection Problem

Make sure both services are running:

```text
Backend  -> http://localhost:5001
Frontend -> http://localhost:5173
```

## Development

The project is divided into:

```text
backend/
frontend/
```

The backend contains the Flask API, authentication logic, database operations, QR processing, visitor management, and PDF generation. The frontend contains the React interface, dashboard, registration pages, and QR scanner.

## Academic Context

OVMS was developed as a Software Engineering academic project to demonstrate practical implementation of:

- Software Development Life Cycle concepts
- Agile development
- Requirement analysis
- System design
- Database design
- Authentication and authorization
- Modular development
- Testing
- Documentation
- User interface design
- Secure configuration management

## Future Enhancements

- Email and SMS notifications
- Advanced visitor analytics
- Multi-office support
- Detailed reporting
- Visitor history and audit logs
- Fine-grained role permissions
- Cloud database deployment
- Production-grade deployment and monitoring
