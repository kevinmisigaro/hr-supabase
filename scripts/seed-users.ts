import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), ".env.local") });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const users = [
  {
    email: "admin@demo.com",
    password: "Admin@123",
    role: "admin",
    firstName: "Alice",
    lastName: "Admin",
    designation: "System Administrator",
    department: "HR",
    salary: 90000,
    joiningDate: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000), // 2 years ago
  },
  {
    email: "manager@demo.com",
    password: "Manager@123",
    role: "manager",
    firstName: "Bob",
    lastName: "Manager",
    designation: "Engineering Manager",
    department: "Engineering",
    salary: 70000,
    joiningDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1 year ago
  },
  {
    email: "employee@demo.com",
    password: "Employee@123",
    role: "employee",
    firstName: "Charlie",
    lastName: "Employee",
    designation: "Frontend Developer",
    department: "Engineering",
    salary: 45000,
    joiningDate: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), // 3 months ago
    managerEmail: "manager@demo.com",
  },
];

async function seedUsers() {
  console.log("🌱 Starting user seeding...\n");

  // First, seed departments
  console.log("📁 Creating departments...");
  const departments = [
    { name: "Engineering", description: "Software & IT" },
    { name: "HR", description: "Human Resources" },
    { name: "Sales", description: "Sales & Marketing" },
  ];

  for (const dept of departments) {
    const { error } = await supabase.from("departments").upsert(dept, {
      onConflict: "name",
      ignoreDuplicates: true,
    });
    if (error) console.error(`Error creating department ${dept.name}:`, error);
    else console.log(`✅ Department: ${dept.name}`);
  }

  // Seed leave types
  console.log("\n📋 Creating leave types...");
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
    const { error } = await supabase.from("leave_types").upsert(leave, {
      onConflict: "name",
      ignoreDuplicates: true,
    });
    if (error) console.error(`Error creating leave type ${leave.name}:`, error);
    else console.log(`✅ Leave type: ${leave.name}`);
  }

  console.log("\n👥 Cleaning up existing users...\n");

  // First, delete existing users if they exist
  for (const user of users) {
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existingUser = existingUsers?.users.find(
      (u) => u.email === user.email,
    );

    if (existingUser) {
      console.log(`🗑️  Deleting existing user: ${user.email}`);
      const { error: deleteError } = await supabase.auth.admin.deleteUser(
        existingUser.id,
      );
      if (deleteError) {
        console.error(`  ❌ Error deleting user:`, deleteError);
      } else {
        console.log(`  ✅ User deleted`);
      }
    }
  }

  console.log("\n👥 Creating users...\n");

  // Create users
  for (const user of users) {
    console.log(`Creating user: ${user.email}`);

    try {
      // 1. Create auth user
      const { data: authData, error: authError } =
        await supabase.auth.admin.createUser({
          email: user.email,
          password: user.password,
          email_confirm: true,
        });

      if (authError) {
        console.error(`❌ Error creating auth user ${user.email}:`, authError);
        console.error(
          `   Full error details:`,
          JSON.stringify(authError, null, 2),
        );
        continue;
      }

      console.log(`  ✅ Auth user created: ${authData.user.id}`);

      // 2. Create profile
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: authData.user.id,
        email: user.email,
        role: user.role,
      });

      if (profileError) {
        console.error(`  ❌ Error creating profile:`, profileError);
        continue;
      }

      console.log(`  ✅ Profile created with role: ${user.role}`);

      // 3. Get department ID
      const { data: deptData } = await supabase
        .from("departments")
        .select("id")
        .eq("name", user.department)
        .single();

      if (!deptData) {
        console.error(`  ❌ Department not found: ${user.department}`);
        continue;
      }

      // 4. Get manager ID if needed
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

      // 5. Generate employee code
      const { data: codeData } = await supabase.rpc("generate_employee_code");
      const employeeCode =
        codeData ||
        `EMP${String(Math.floor(Math.random() * 10000)).padStart(4, "0")}`;

      // 6. Create employee record
      const { error: employeeError } = await supabase.from("employees").upsert({
        user_id: authData.user.id,
        employee_code: employeeCode,
        first_name: user.firstName,
        last_name: user.lastName,
        joining_date: user.joiningDate.toISOString().split("T")[0],
        designation: user.designation,
        department_id: deptData.id,
        manager_id: managerId,
        salary: user.salary,
        is_active: true,
      });

      if (employeeError) {
        console.error(`  ❌ Error creating employee:`, employeeError);
        continue;
      }

      console.log(`  ✅ Employee created: ${employeeCode}`);
      console.log(`  ✨ Complete!\n`);
    } catch (error) {
      console.error(`❌ Unexpected error for ${user.email}:`, error);
    }
  }

  console.log("🎉 Seeding complete!\n");
  console.log("📝 Login credentials:");
  console.log("━".repeat(50));
  users.forEach((user) => {
    console.log(
      `${user.role.toUpperCase().padEnd(10)} | ${user.email.padEnd(25)} | ${user.password}`,
    );
  });
  console.log("━".repeat(50));
}

seedUsers()
  .then(() => {
    console.log("\n✅ Done!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Fatal error:", error);
    process.exit(1);
  });
