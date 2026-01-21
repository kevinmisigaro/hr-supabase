-- ============================================
-- DEMO USERS & EMPLOYEES SETUP
-- ============================================
-- ⚠️ IMPORTANT: Run this AFTER creating auth users via Supabase Dashboard
-- ============================================

-- This script assumes you've already created these 3 users via:
-- Supabase Dashboard → Authentication → Users → Add user
--
-- 1. admin@demo.com / Admin@123 (✅ Auto Confirm User)
-- 2. manager@demo.com / Manager@123 (✅ Auto Confirm User)
-- 3. employee@demo.com / Employee@123 (✅ Auto Confirm User)
--
-- ============================================

-- ============================================
-- STEP 1: Update Profiles with Correct Roles
-- ============================================

-- Update admin role
UPDATE profiles
SET role = 'admin', first_login = FALSE
WHERE email = 'admin@demo.com';

-- Update manager role
UPDATE profiles
SET role = 'manager', first_login = FALSE
WHERE email = 'manager@demo.com';

-- Update employee role (already employee by default, but set first_login)
UPDATE profiles
SET first_login = FALSE
WHERE email = 'employee@demo.com';

-- ============================================
-- STEP 2: Create Employee Records
-- ============================================

-- Create Admin Employee Record
INSERT INTO employees (
  user_id,
  employee_code,
  first_name,
  last_name,
  email,
  phone,
  date_of_birth,
  joining_date,
  designation,
  department_id,
  salary,
  is_active
)
SELECT
  p.id,
  'EMP0001',
  'Alice',
  'Admin',
  'admin@demo.com',
  '+1-555-0101',
  '1985-03-15',
  CURRENT_DATE - INTERVAL '2 years',
  'System Administrator',
  d.id,
  90000.00,
  TRUE
FROM profiles p
JOIN departments d ON d.name = 'HR'
WHERE p.email = 'admin@demo.com'
ON CONFLICT (user_id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  designation = EXCLUDED.designation,
  department_id = EXCLUDED.department_id,
  salary = EXCLUDED.salary;

-- Create Manager Employee Record
INSERT INTO employees (
  user_id,
  employee_code,
  first_name,
  last_name,
  email,
  phone,
  date_of_birth,
  joining_date,
  designation,
  department_id,
  salary,
  is_active
)
SELECT
  p.id,
  'EMP0002',
  'Bob',
  'Manager',
  'manager@demo.com',
  '+1-555-0102',
  '1988-07-22',
  CURRENT_DATE - INTERVAL '1 year',
  'Engineering Manager',
  d.id,
  70000.00,
  TRUE
FROM profiles p
JOIN departments d ON d.name = 'Engineering'
WHERE p.email = 'manager@demo.com'
ON CONFLICT (user_id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  designation = EXCLUDED.designation,
  department_id = EXCLUDED.department_id,
  salary = EXCLUDED.salary;

-- Create Employee Record (reports to Manager)
INSERT INTO employees (
  user_id,
  employee_code,
  first_name,
  last_name,
  email,
  phone,
  date_of_birth,
  joining_date,
  designation,
  department_id,
  manager_id,
  salary,
  is_active
)
SELECT
  p.id,
  'EMP0003',
  'Charlie',
  'Employee',
  'employee@demo.com',
  '+1-555-0103',
  '1995-11-08',
  CURRENT_DATE - INTERVAL '3 months',
  'Frontend Developer',
  d.id,
  m.id,
  45000.00,
  TRUE
FROM profiles p
JOIN departments d ON d.name = 'Engineering'
JOIN employees m ON m.employee_code = 'EMP0002'
WHERE p.email = 'employee@demo.com'
ON CONFLICT (user_id) DO UPDATE SET
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  designation = EXCLUDED.designation,
  department_id = EXCLUDED.department_id,
  manager_id = EXCLUDED.manager_id,
  salary = EXCLUDED.salary;

-- ============================================
-- STEP 3: Create Sample Attendance Records
-- ============================================

-- Create attendance for the last 5 working days for all employees
INSERT INTO attendance (employee_id, date, check_in, check_out, status)
SELECT
  e.id,
  d.date,
  d.date + TIME '09:00:00',
  d.date + TIME '17:30:00',
  'present'
FROM employees e
CROSS JOIN (
  SELECT CURRENT_DATE - INTERVAL '1 day' * s AS date
  FROM generate_series(0, 4) AS s
  WHERE EXTRACT(DOW FROM CURRENT_DATE - INTERVAL '1 day' * s) NOT IN (0, 6)
) d
WHERE e.email IN ('admin@demo.com', 'manager@demo.com', 'employee@demo.com')
ON CONFLICT (employee_id, date) DO NOTHING;

-- ============================================
-- STEP 4: Create Sample Leave Request
-- ============================================

-- Create a pending leave request for the employee
INSERT INTO leave_requests (
  employee_id,
  leave_type_id,
  start_date,
  end_date,
  days_requested,
  reason,
  status
)
SELECT
  e.id,
  lt.id,
  CURRENT_DATE + INTERVAL '7 days',
  CURRENT_DATE + INTERVAL '9 days',
  3,
  'Family vacation',
  'pending'
FROM employees e
JOIN leave_types lt ON lt.name = 'Annual Leave'
WHERE e.email = 'employee@demo.com'
ON CONFLICT DO NOTHING;

-- ============================================
-- ✅ DEMO DATA SETUP COMPLETE!
-- ============================================
-- You can now login with:
-- 
-- 👤 Admin:
--    Email: admin@demo.com
--    Password: Admin@123
--    Role: System Administrator
--
-- 👤 Manager:
--    Email: manager@demo.com
--    Password: Manager@123
--    Role: Engineering Manager
--
-- 👤 Employee:
--    Email: employee@demo.com
--    Password: Employee@123
--    Role: Frontend Developer (reports to Manager)
--
-- ============================================

-- Verify the setup
SELECT
  e.employee_code,
  e.first_name || ' ' || e.last_name AS full_name,
  e.email,
  p.role,
  e.designation,
  d.name AS department,
  m.first_name || ' ' || m.last_name AS manager
FROM employees e
JOIN profiles p ON p.id = e.user_id
JOIN departments d ON d.id = e.department_id
LEFT JOIN employees m ON m.id = e.manager_id
WHERE e.email IN ('admin@demo.com', 'manager@demo.com', 'employee@demo.com')
ORDER BY e.employee_code;
