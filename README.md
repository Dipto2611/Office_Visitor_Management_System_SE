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
├── test_newstd.csv
├── test_students.csv
└── credentials.txt   # local-only, not for GitHub
```

> Local files such as `.env`, `credentials.txt`, virtual environments, `node_modules`, build folders, and Python cache files are intentionally excluded from GitHub.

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

Create a local `.env` file in the `backend` folder using the example configuration as a template.

Example:

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=your_mysql_username
MYSQL_PASSWORD=your_mysql_password
MYSQL_DB=ovms_db

SECRET_KEY=your_secret_key
JWT_SECRET_KEY=your_jwt_secret_key
```

Replace the values with your own local setup.

> Do not commit `.env` files to GitHub.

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

The application creates and manages the required tables through the backend.

> The repository does not include a live database, personal database credentials, or private database passwords. Each user must configure their own local MySQL setup.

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

The recommended backend startup method is `python app.py`.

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

## Application Workflow

1. Open the application in the browser.
2. Log in using a configured account.
3. View the dashboard.
4. Register a visitor individually.
5. Upload a CSV/XLSX file for bulk registration.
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

Sensitive files such as `.env` and `credentials.txt` must remain local and must never be committed to GitHub.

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
