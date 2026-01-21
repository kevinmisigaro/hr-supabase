export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "employee" | "manager" | "admin";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";
export type AttendanceStatus =
  | "present"
  | "absent"
  | "half_day"
  | "on_leave"
  | "holiday"
  | "late";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          role: UserRole;
          first_login: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: UserRole;
          first_login?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          role?: UserRole;
          first_login?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      departments: {
        Row: {
          id: number;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      employees: {
        Row: {
          id: number;
          user_id: string | null;
          employee_code: string;
          first_name: string;
          last_name: string;
          email: string;
          phone: string | null;
          date_of_birth: string | null;
          joining_date: string;
          designation: string;
          department_id: number | null;
          manager_id: number | null;
          salary: number | null;
          is_active: boolean;
          address: string | null;
          emergency_contact: string | null;
          profile_photo_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          user_id?: string | null;
          employee_code: string;
          first_name: string;
          last_name: string;
          email: string;
          phone?: string | null;
          date_of_birth?: string | null;
          joining_date?: string;
          designation: string;
          department_id?: number | null;
          manager_id?: number | null;
          salary?: number | null;
          is_active?: boolean;
          address?: string | null;
          emergency_contact?: string | null;
          profile_photo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string | null;
          employee_code?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
          phone?: string | null;
          date_of_birth?: string | null;
          joining_date?: string;
          designation?: string;
          department_id?: number | null;
          manager_id?: number | null;
          salary?: number | null;
          is_active?: boolean;
          address?: string | null;
          emergency_contact?: string | null;
          profile_photo_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employees_manager_id_fkey";
            columns: ["manager_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employees_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      attendance: {
        Row: {
          id: number;
          employee_id: number;
          date: string;
          check_in: string | null;
          check_out: string | null;
          hours_worked: number | null;
          status: AttendanceStatus;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          employee_id: number;
          date?: string;
          check_in?: string | null;
          check_out?: string | null;
          hours_worked?: number | null;
          status?: AttendanceStatus;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          employee_id?: number;
          date?: string;
          check_in?: string | null;
          check_out?: string | null;
          hours_worked?: number | null;
          status?: AttendanceStatus;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          }
        ];
      };
      leave_types: {
        Row: {
          id: number;
          name: string;
          days_allowed: number;
          description: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          days_allowed: number;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          days_allowed?: number;
          description?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      leave_requests: {
        Row: {
          id: number;
          employee_id: number;
          leave_type_id: number;
          start_date: string;
          end_date: string;
          days_requested: number;
          reason: string;
          status: LeaveStatus;
          approved_by: string | null;
          approval_date: string | null;
          rejection_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: number;
          employee_id: number;
          leave_type_id: number;
          start_date: string;
          end_date: string;
          days_requested: number;
          reason: string;
          status?: LeaveStatus;
          approved_by?: string | null;
          approval_date?: string | null;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: number;
          employee_id?: number;
          leave_type_id?: number;
          start_date?: string;
          end_date?: string;
          days_requested?: number;
          reason?: string;
          status?: LeaveStatus;
          approved_by?: string | null;
          approval_date?: string | null;
          rejection_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leave_requests_leave_type_id_fkey";
            columns: ["leave_type_id"];
            isOneToOne: false;
            referencedRelation: "leave_types";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "leave_requests_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      employee_leave_balances: {
        Row: {
          id: number;
          employee_id: number;
          leave_type_id: number;
          year: number;
          total_days: number;
          used_days: number;
        };
        Insert: {
          id?: number;
          employee_id: number;
          leave_type_id: number;
          year?: number;
          total_days?: number;
          used_days?: number;
        };
        Update: {
          id?: number;
          employee_id?: number;
          leave_type_id?: number;
          year?: number;
          total_days?: number;
          used_days?: number;
        };
        Relationships: [
          {
            foreignKeyName: "employee_leave_balances_employee_id_fkey";
            columns: ["employee_id"];
            isOneToOne: false;
            referencedRelation: "employees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "employee_leave_balances_leave_type_id_fkey";
            columns: ["leave_type_id"];
            isOneToOne: false;
            referencedRelation: "leave_types";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: {
          id: number;
          user_id: string;
          title: string;
          message: string;
          type: string;
          is_read: boolean;
          link: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          title: string;
          message: string;
          type: string;
          is_read?: boolean;
          link?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          title?: string;
          message?: string;
          type?: string;
          is_read?: boolean;
          link?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      audit_logs: {
        Row: {
          id: number;
          user_id: string | null;
          action: string;
          entity_type: string | null;
          entity_id: number | null;
          changes: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          user_id?: string | null;
          action: string;
          entity_type?: string | null;
          entity_id?: number | null;
          changes?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          user_id?: string | null;
          action?: string;
          entity_type?: string | null;
          entity_id?: number | null;
          changes?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_employee_id: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_manager_or_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      get_leave_balance: {
        Args: {
          emp_id: number;
          leave_type: number;
        };
        Returns: number;
      };
      generate_employee_code: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
    };
    Enums: {
      user_role: UserRole;
      leave_status: LeaveStatus;
      attendance_status: AttendanceStatus;
    };
  };
}

// Helper types for easier use
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Department = Database["public"]["Tables"]["departments"]["Row"];
export type Employee = Database["public"]["Tables"]["employees"]["Row"];
export type Attendance = Database["public"]["Tables"]["attendance"]["Row"];
export type LeaveType = Database["public"]["Tables"]["leave_types"]["Row"];
export type LeaveRequest = Database["public"]["Tables"]["leave_requests"]["Row"];
export type LeaveBalance = Database["public"]["Tables"]["employee_leave_balances"]["Row"];
export type Notification = Database["public"]["Tables"]["notifications"]["Row"];
export type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];

// Extended types with relations
export type EmployeeWithRelations = Employee & {
  department?: Department | null;
  manager?: Employee | null;
  profile?: Profile | null;
};

export type LeaveRequestWithRelations = LeaveRequest & {
  employee?: Employee;
  leave_type?: LeaveType;
  approver?: Profile | null;
};

export type AttendanceWithEmployee = Attendance & {
  employee?: Employee;
};
