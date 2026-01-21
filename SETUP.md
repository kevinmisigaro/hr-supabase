# 🚀 Fresh Supabase Project Setup Guide

This guide will walk you through setting up your HR ERP system on a fresh Supabase project.

## 📋 Prerequisites

- Fresh Supabase project created
- Environment variables updated in `.env.local`

## 🔧 Setup Steps

### Step 1: Run Database Schema Migration

1. **Open your Supabase Dashboard**: https://eiswtafohnzftmtqdmja.supabase.co

2. **Navigate to**: SQL Editor → New Query

3. **Copy and paste** the entire contents of:

   ```
   supabase/migrations/002_complete_setup.sql
   ```

4. **Click "Run"** to execute the migration

5. **Verify success**: You should see "Success. No rows returned" message

This will create:

- ✅ All database tables (profiles, employees, departments, etc.)
- ✅ All functions and triggers
- ✅ Row Level Security (RLS) policies
- ✅ Default departments and leave types
- ✅ Indexes for performance

---

### Step 2: Create Demo Users via Dashboard

**⚠️ IMPORTANT**: You must create auth users via the Supabase Dashboard, not SQL.

1. **Navigate to**: Authentication → Users

2. **Click "Add user"** button

3. **Create User 1 - Admin**:
   - Email: `admin@demo.com`
   - Password: `Admin@123`
   - ✅ **Check "Auto Confirm User"**
   - Click "Create user"

4. **Create User 2 - Manager**:
   - Email: `manager@demo.com`
   - Password: `Manager@123`
   - ✅ **Check "Auto Confirm User"**
   - Click "Create user"

5. **Create User 3 - Employee**:
   - Email: `employee@demo.com`
   - Password: `Employee@123`
   - ✅ **Check "Auto Confirm User"**
   - Click "Create user"

---

### Step 3: Create Employee Records & Demo Data

1. **Go back to**: SQL Editor → New Query

2. **Copy and paste** the entire contents of:

   ```
   supabase/migrations/003_demo_users.sql
   ```

3. **Click "Run"** to execute

This will:

- ✅ Update user roles (admin, manager, employee)
- ✅ Create employee records for all 3 users
- ✅ Create sample attendance records
- ✅ Create a sample leave request
- ✅ Set up manager-employee relationships

---

### Step 4: Verify Setup

At the bottom of the `003_demo_users.sql` script, there's a verification query that will show:

```
employee_code | full_name      | email               | role     | designation           | department  | manager
--------------+----------------+---------------------+----------+-----------------------+-------------+---------
EMP0001       | Alice Admin    | admin@demo.com      | admin    | System Administrator  | HR          | NULL
EMP0002       | Bob Manager    | manager@demo.com    | manager  | Engineering Manager   | Engineering | NULL
EMP0003       | Charlie Employee| employee@demo.com  | employee | Frontend Developer    | Engineering | Bob Manager
```

---

### Step 5: Test Login

1. **Open your app**: http://localhost:3002/login

2. **Try logging in with**:

   **Admin Account:**
   - Email: `admin@demo.com`
   - Password: `Admin@123`
   - Should redirect to: `/management/dashboard`

   **Manager Account:**
   - Email: `manager@demo.com`
   - Password: `Manager@123`
   - Should redirect to: `/management/dashboard`

   **Employee Account:**
   - Email: `employee@demo.com`
   - Password: `Employee@123`
   - Should redirect to: `/employee/dashboard`

---

## 🎯 What You Get

### Demo Users

| Role     | Email             | Password     | Access Level               |
| -------- | ----------------- | ------------ | -------------------------- |
| Admin    | admin@demo.com    | Admin@123    | Full system access         |
| Manager  | manager@demo.com  | Manager@123  | Team management + own data |
| Employee | employee@demo.com | Employee@123 | Own data only              |

### Demo Data

- **5 Departments**: Engineering, Sales, Marketing, HR, Finance
- **3 Leave Types**: Annual Leave (20 days), Sick Leave (10 days), Casual Leave (12 days)
- **3 Employees**: Admin, Manager, Employee (with manager-employee relationship)
- **Attendance Records**: Last 5 working days for all employees
- **Leave Request**: 1 pending leave request for employee

### Features Enabled

- ✅ Role-based access control (RBAC)
- ✅ Row Level Security (RLS)
- ✅ Automatic profile creation on signup
- ✅ Automatic leave balance initialization
- ✅ Automatic hours calculation for attendance
- ✅ Manager-employee hierarchies
- ✅ Leave approval workflows

---

## 🔍 Troubleshooting

### Issue: Login fails with "Invalid credentials"

**Solution**: Make sure you:

1. Created users via Supabase Dashboard (not SQL)
2. Checked "Auto Confirm User" when creating users
3. Ran the `003_demo_users.sql` script to create employee records

### Issue: RLS policies blocking access

**Solution**: The RLS policies are correctly configured. If you're having issues:

1. Verify the user is logged in (check browser dev tools → Application → Cookies)
2. Check that the profile has the correct role in the database
3. Ensure the employee record exists and is linked to the user_id

### Issue: "Database error creating new user" when using Admin API

**Solution**: This is why we use the Supabase Dashboard method. The Dashboard bypasses certain database triggers that can cause issues with the Admin API.

---

## 📚 Next Steps

After setup is complete, you can:

1. **Add more employees** via the admin dashboard
2. **Test leave requests** and approval workflows
3. **Track attendance** with check-in/check-out
4. **Customize leave types** and department structure
5. **Explore the codebase** and add new features

---

## 🛠️ Development Commands

```bash
# Start development server
npm run dev -- -p 3002

# Run TypeScript checks
npx tsc --noEmit

# Run linter
npm run lint
```

---

## 📝 Database Schema Overview

```
auth.users (Supabase Auth)
    ↓
profiles (User roles & metadata)
    ↓
employees (Employee details)
    ├── departments
    ├── manager (self-reference)
    ├── attendance
    ├── leave_requests
    └── employee_leave_balances
```

---

## 🔐 Security Notes

- All tables have RLS enabled
- Users can only see their own data by default
- Managers can see their team's data
- Admins have full access
- Service role key should NEVER be exposed to the client

---

## ✅ Setup Complete!

Your HR ERP system is now ready to use. Happy coding! 🎉
