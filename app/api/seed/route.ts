import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const users = [
  {
    email: "admin@demo.com",
    password: "Admin@123",
    role: "admin" as const,
    firstName: "Alice",
    lastName: "Admin",
    designation: "System Administrator",
    department: "HR",
    salary: 90000,
    joiningDate: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000),
  },
  {
    email: "manager@demo.com",
    password: "Manager@123",
    role: "manager" as const,
    firstName: "Bob",
    lastName: "Manager",
    designation: "Engineering Manager",
    department: "Engineering",
    salary: 70000,
    joiningDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
  },
  {
    email: "employee@demo.com",
    password: "Employee@123",
    role: "employee" as const,
    firstName: "Charlie",
    lastName: "Employee",
    designation: "Frontend Developer",
    department: "Engineering",
    salary: 45000,
    joiningDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
    managerEmail: "manager@demo.com",
  },
];

export async function POST() {
  const supabase = await createClient();
  const results: any[] = [];

  try {
    // Seed departments first
    const departments = [
      { name: "Engineering", description: "Software & IT" },
      { name: "HR", description: "Human Resources" },
      { name: "Sales", description: "Sales & Marketing" },
    ];

    for (const dept of departments) {
      await supabase.from("departments").upsert(dept, {
        onConflict: "name",
        ignoreDuplicates: true,
      });
    }

    // Seed leave types
    const leaveTypes = [
      {
        name: "Annual Leave",
        days_allowed: 20,
        description: "Paid annual leave",
      },
      { name: "Sick Leave", days_allowed: 10, description: "Medical leave" },
      {
        name: "Casual Leave",
        days_allowed: 7,
        description: "Short-term personal leave",
      },
    ];

    for (const leave of leaveTypes) {
      await supabase.from("leave_types").upsert(leave, {
        onConflict: "name",
        ignoreDuplicates: true,
      });
    }

    // Create users
    for (const user of users) {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.admin.createUser({
            email: user.email,
            password: user.password,
            email_confirm: true,
          });

        if (authError) {
          results.push({
            email: user.email,
            success: false,
            error: authError.message,
            details: authError,
          });
          continue;
        }

        // Create profile
        const { error: profileError } = await supabase.from("profiles").upsert({
          id: authData.user.id,
          email: user.email,
          role: user.role,
        });

        if (profileError) {
          results.push({
            email: user.email,
            success: false,
            step: "profile",
            error: profileError.message,
          });
          continue;
        }

        // Get department
        const { data: deptData } = await supabase
          .from("departments")
          .select("id")
          .eq("name", user.department)
          .single();

        if (!deptData) {
          results.push({
            email: user.email,
            success: false,
            step: "department",
            error: `Department ${user.department} not found`,
          });
          continue;
        }

        // Get manager ID if needed
        let managerId = null;
        if (user.managerEmail) {
          const { data: managerProfile } = await supabase
            .from("profiles")
            .select("id")
            .eq("email", user.managerEmail)
            .single();

          if (managerProfile) {
            const { data: managerEmployee } = await supabase
              .from("employees")
              .select("id")
              .eq("user_id", managerProfile.id)
              .single();

            managerId = managerEmployee?.id;
          }
        }

        // Generate employee code
        const { data: codeData } = await supabase.rpc("generate_employee_code");
        const employeeCode =
          codeData ||
          `EMP${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`;

        // Create employee record
        const { error: employeeError } = await supabase
          .from("employees")
          .insert({
            user_id: authData.user.id,
            employee_code: employeeCode,
            first_name: user.firstName,
            last_name: user.lastName,
            email: user.email,
            joining_date: user.joiningDate.toISOString().split("T")[0],
            designation: user.designation,
            department_id: deptData.id,
            manager_id: managerId,
            salary: user.salary,
            is_active: true,
          });

        if (employeeError) {
          results.push({
            email: user.email,
            success: false,
            step: "employee",
            error: employeeError.message,
          });
          continue;
        }

        results.push({
          email: user.email,
          success: true,
          userId: authData.user.id,
          employeeCode,
        });
      } catch (error: any) {
        results.push({
          email: user.email,
          success: false,
          error: error.message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      results,
      credentials: users.map((u) => ({
        email: u.email,
        password: u.password,
        role: u.role,
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        results,
      },
      { status: 500 },
    );
  }
}
