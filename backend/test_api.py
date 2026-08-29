import json
import os
import ssl
import urllib.request

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

TEST_EMAIL = os.getenv('OVMS_TEST_EMAIL', 'admin@example.com')
TEST_PASSWORD = os.getenv('OVMS_TEST_PASSWORD', 'change_admin_password')

# 1. Login
req = urllib.request.Request(
    'http://localhost:5001/api/login',
    data=json.dumps({"email": TEST_EMAIL, "password": TEST_PASSWORD}).encode('utf-8'),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
try:
    with urllib.request.urlopen(req, context=ctx) as response:
        login_data = json.loads(response.read().decode())
        print("Login Success:", login_data)
        token = login_data.get('token')
except urllib.error.HTTPError as e:
    print("Login Failed:", e.code, e.read().decode())
    exit(1)

# 2. Register
req2 = urllib.request.Request(
    'http://localhost:5001/api/register',
    data=json.dumps({
        "name": "Adam",
        "phone": "123",
        "host": "Jenny",
        "purpose": "Meeting"
    }).encode('utf-8'),
    headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'},
    method='POST'
)

try:
    with urllib.request.urlopen(req2, context=ctx) as response:
        reg_data = json.loads(response.read().decode())
        print("Register Success:", reg_data)
except urllib.error.HTTPError as e:
    print("Register Failed:", e.code, e.read().decode())

