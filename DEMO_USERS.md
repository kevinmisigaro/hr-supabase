# Demo Users

Use these credentials to login and test the HR ERP application.

## Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@demo.com | Admin@123 |
| Manager | manager@demo.com | Manager@123 |
| Employee | employee@demo.com | Employee@123 |

---

## User Details

### Admin - Alice Admin
- **Email:** admin@demo.com
- **Password:** Admin@123
- **Employee Code:** EMP0001
- **Role:** admin
- **Designation:** System Administrator
- **Department:** HR
- **Access:** Full system access including user management, all employee data, and system configuration

### Manager - Bob Manager
- **Email:** manager@demo.com
- **Password:** Manager@123
- **Employee Code:** EMP0002
- **Role:** manager
- **Designation:** Engineering Manager
- **Department:** Engineering
- **Access:** Can view and manage team members, approve leave requests, and view team attendance

### Employee - Charlie Employee
- **Email:** employee@demo.com
- **Password:** Employee@123
- **Employee Code:** EMP0003
- **Role:** employee
- **Designation:** Frontend Developer
- **Department:** Engineering
- **Reports To:** Bob Manager
- **Access:** Can view own profile, submit leave requests, and check in/out for attendance

---

## Setup Instructions

Before using these demo users, you must create them in Supabase:

1. Go to **Supabase Dashboard** → **Authentication** → **Users**
2. Click **Add user** for each user above
3. Enter the email and password
4. Check **Auto Confirm User**
5. Run the `003_demo_users.sql` migration to set up profiles and employee records
