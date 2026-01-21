-- ============================================
-- COMPLETE HR ERP SETUP FOR FRESH SUPABASE PROJECT
-- ============================================
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- Then click "Run" to execute
-- ============================================

-- ============================================
-- STEP 1: Extensions & Enums
-- ============================================

-- Required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User roles
CREATE TYPE user_role AS ENUM ('employee', 'manager', 'admin');

-- Attendance status
CREATE TYPE attendance_status AS ENUM (
  'present',
  'absent',
  'half_day',
  'on_leave',
  'holiday',
  'late'
);

-- Leave request status
CREATE TYPE leave_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'cancelled'
);

-- ============================================
-- STEP 2: Core Tables
-- ============================================

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  role user_role NOT NULL DEFAULT 'employee',
  first_login BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Departments
CREATE TABLE departments (
  id BIGSERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Employees
CREATE TABLE employees (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID UNIQUE REFERENCES profiles(id) ON DELETE SET NULL,
  employee_code TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  date_of_birth DATE,
  joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
  designation TEXT NOT NULL,
  department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL,
  manager_id BIGINT REFERENCES employees(id) ON DELETE SET NULL,
  salary NUMERIC(10,2),
  is_active BOOLEAN DEFAULT TRUE,
  address TEXT,
  emergency_contact TEXT,
  profile_photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Attendance
CREATE TABLE attendance (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIMESTAMPTZ,
  check_out TIMESTAMPTZ,
  hours_worked NUMERIC(4,2),
  status attendance_status DEFAULT 'present',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, date)
);

-- Leave Types
CREATE TABLE leave_types (
  id BIGSERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  days_allowed INTEGER NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Leave Requests
CREATE TABLE leave_requests (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type_id BIGINT NOT NULL REFERENCES leave_types(id) ON DELETE RESTRICT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days_requested NUMERIC(4,1) NOT NULL,
  reason TEXT NOT NULL,
  status leave_status DEFAULT 'pending',
  approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  approval_date TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT check_dates CHECK (end_date >= start_date)
);

-- Employee Leave Balances
CREATE TABLE employee_leave_balances (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type_id BIGINT NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
  total_days NUMERIC(4,1) NOT NULL DEFAULT 0,
  used_days NUMERIC(4,1) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, leave_type_id, year)
);

-- Notifications
CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  link TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id BIGINT,
  changes JSONB,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- STEP 3: Indexes for Performance
-- ============================================

CREATE INDEX idx_employees_user_id ON employees(user_id);
CREATE INDEX idx_employees_manager_id ON employees(manager_id);
CREATE INDEX idx_employees_department_id ON employees(department_id);
CREATE INDEX idx_employees_is_active ON employees(is_active);

CREATE INDEX idx_attendance_employee_date ON attendance(employee_id, date);
CREATE INDEX idx_attendance_date ON attendance(date);

CREATE INDEX idx_leave_requests_employee_id ON leave_requests(employee_id);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);
CREATE INDEX idx_leave_requests_dates ON leave_requests(start_date, end_date);

CREATE INDEX idx_leave_balances_employee_year ON employee_leave_balances(employee_id, year);

CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ============================================
-- STEP 4: Database Functions
-- ============================================

-- Generate Employee Code
CREATE OR REPLACE FUNCTION generate_employee_code()
RETURNS TEXT AS $$
DECLARE
  max_num INTEGER;
  new_code TEXT;
BEGIN
  SELECT COALESCE(MAX(CAST(SUBSTRING(employee_code FROM 4) AS INTEGER)), 0) + 1
  INTO max_num
  FROM employees;
  new_code := 'EMP' || LPAD(max_num::TEXT, 4, '0');
  RETURN new_code;
END;
$$ LANGUAGE plpgsql;

-- Calculate Hours Worked
CREATE OR REPLACE FUNCTION calculate_hours_worked()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.check_in IS NOT NULL AND NEW.check_out IS NOT NULL THEN
    NEW.hours_worked := ROUND(EXTRACT(EPOCH FROM (NEW.check_out - NEW.check_in)) / 3600, 2);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update Timestamps
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create Profile on User Signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (NEW.id, NEW.email, 'employee');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Initialize Leave Balances for New Employee
CREATE OR REPLACE FUNCTION initialize_leave_balances()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO employee_leave_balances (employee_id, leave_type_id, year, total_days)
  SELECT
    NEW.id,
    lt.id,
    EXTRACT(YEAR FROM CURRENT_DATE),
    lt.days_allowed
  FROM leave_types lt
  WHERE lt.is_active = true;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Get Leave Balance
CREATE OR REPLACE FUNCTION get_leave_balance(emp_id BIGINT, leave_type BIGINT)
RETURNS NUMERIC AS $$
DECLARE
  balance NUMERIC;
BEGIN
  SELECT (elb.total_days - elb.used_days)
  INTO balance
  FROM employee_leave_balances elb
  WHERE elb.employee_id = emp_id
    AND elb.leave_type_id = leave_type
    AND elb.year = EXTRACT(YEAR FROM CURRENT_DATE);
  RETURN COALESCE(balance, 0);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STEP 5: Triggers
-- ============================================

-- Calculate hours worked on attendance
CREATE TRIGGER attendance_hours_trigger
  BEFORE INSERT OR UPDATE ON attendance
  FOR EACH ROW EXECUTE FUNCTION calculate_hours_worked();

-- Update timestamps
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_leave_requests_updated_at
  BEFORE UPDATE ON leave_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_leave_balances_updated_at
  BEFORE UPDATE ON employee_leave_balances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Initialize leave balances for new employee
CREATE TRIGGER init_employee_leave_balances
  AFTER INSERT ON employees
  FOR EACH ROW EXECUTE FUNCTION initialize_leave_balances();

-- ============================================
-- STEP 6: Row Level Security (RLS) Setup
-- ============================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper functions for RLS
CREATE OR REPLACE FUNCTION get_my_employee_id()
RETURNS BIGINT AS $$
  SELECT id FROM employees WHERE user_id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
$$ LANGUAGE sql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION is_manager_or_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('manager', 'admin')
  )
$$ LANGUAGE sql SECURITY DEFINER;

-- ============================================
-- STEP 7: RLS Policies
-- ============================================

-- Profiles policies
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (is_admin());
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (is_admin());

-- Departments policies
CREATE POLICY "All authenticated can view departments" ON departments
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert departments" ON departments
  FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "Admins can update departments" ON departments
  FOR UPDATE TO authenticated USING (is_admin());
CREATE POLICY "Admins can delete departments" ON departments
  FOR DELETE TO authenticated USING (is_admin());

-- Employees policies
CREATE POLICY "Users can view own employee record" ON employees
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Managers can view their team" ON employees
  FOR SELECT USING (manager_id = get_my_employee_id() OR is_admin());
CREATE POLICY "Admins can view all employees" ON employees
  FOR SELECT USING (is_admin());
CREATE POLICY "Users can update own employee record" ON employees
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Admins can insert employees" ON employees
  FOR INSERT TO authenticated WITH CHECK (is_admin());
CREATE POLICY "Admins can update any employee" ON employees
  FOR UPDATE USING (is_admin());

-- Attendance policies
CREATE POLICY "Users can view own attendance" ON attendance
  FOR SELECT USING (employee_id = get_my_employee_id());
CREATE POLICY "Users can insert own attendance" ON attendance
  FOR INSERT WITH CHECK (employee_id = get_my_employee_id());
CREATE POLICY "Users can update today's attendance" ON attendance
  FOR UPDATE USING (employee_id = get_my_employee_id() AND date = CURRENT_DATE);
CREATE POLICY "Managers can view team attendance" ON attendance
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = attendance.employee_id
      AND e.manager_id = get_my_employee_id()
    ) OR is_admin()
  );
CREATE POLICY "Admins can manage all attendance" ON attendance
  FOR ALL USING (is_admin());

-- Leave types policies
CREATE POLICY "All can view active leave types" ON leave_types
  FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY "Admins can view all leave types" ON leave_types
  FOR SELECT USING (is_admin());
CREATE POLICY "Admins can manage leave types" ON leave_types
  FOR ALL USING (is_admin());

-- Leave requests policies
CREATE POLICY "Users can view own leave requests" ON leave_requests
  FOR SELECT USING (employee_id = get_my_employee_id());
CREATE POLICY "Users can insert own leave requests" ON leave_requests
  FOR INSERT WITH CHECK (employee_id = get_my_employee_id());
CREATE POLICY "Users can update own pending requests" ON leave_requests
  FOR UPDATE USING (employee_id = get_my_employee_id() AND status = 'pending');
CREATE POLICY "Managers can view team leave requests" ON leave_requests
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = leave_requests.employee_id
      AND e.manager_id = get_my_employee_id()
    ) OR is_admin()
  );
CREATE POLICY "Managers can update team leave requests" ON leave_requests
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = leave_requests.employee_id
      AND e.manager_id = get_my_employee_id()
    ) OR is_admin()
  );

-- Leave balances policies
CREATE POLICY "Users can view own balances" ON employee_leave_balances
  FOR SELECT USING (employee_id = get_my_employee_id());
CREATE POLICY "Managers can view team balances" ON employee_leave_balances
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.id = employee_leave_balances.employee_id
      AND e.manager_id = get_my_employee_id()
    ) OR is_admin()
  );
CREATE POLICY "Admins can manage balances" ON employee_leave_balances
  FOR ALL USING (is_admin());

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can update own notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "System can insert notifications" ON notifications
  FOR INSERT TO authenticated WITH CHECK (true);

-- Audit logs policies
CREATE POLICY "Admins can view audit logs" ON audit_logs
  FOR SELECT USING (is_admin());
CREATE POLICY "System can insert audit logs" ON audit_logs
  FOR INSERT TO authenticated WITH CHECK (true);

-- ============================================
-- STEP 8: Seed Default Data
-- ============================================

-- Insert default departments
INSERT INTO departments (name, description) VALUES
  ('Engineering', 'Software development and engineering team'),
  ('Sales', 'Sales and business development team'),
  ('Marketing', 'Marketing and communications team'),
  ('HR', 'Human resources team'),
  ('Finance', 'Finance and accounting team')
ON CONFLICT (name) DO NOTHING;

-- Insert default leave types
INSERT INTO leave_types (name, days_allowed, description) VALUES
  ('Annual Leave', 20, 'Paid annual vacation leave'),
  ('Sick Leave', 10, 'Paid sick leave for health-related absences'),
  ('Casual Leave', 12, 'Casual/personal leave for short absences')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- ✅ SCHEMA SETUP COMPLETE!
-- ============================================
-- Next steps:
-- 1. Create demo users via Supabase Dashboard (see instructions below)
-- 2. Run the employee seeding SQL (next section)
-- ============================================
