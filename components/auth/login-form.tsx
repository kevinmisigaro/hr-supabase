"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Info } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { loginSchema, type LoginFormData } from "@/lib/validations/auth.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

export function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);

    try {
      const { error, data: authData } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (authData.user) {
        // Fetch user profile to check role and redirect accordingly
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, first_login")
          .eq("id", authData.user.id)
          .single();

        if (profile?.first_login) {
          router.push("/update-password");
          return;
        }

        toast.success("Login successful!");

        if (profile?.role === "admin" || profile?.role === "manager") {
          router.push("/management/dashboard");
        } else {
          router.push("/employee/dashboard");
        }
        router.refresh();
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertTitle>Demo Credentials</AlertTitle>
        <AlertDescription>
          <div className="mt-2 space-y-2 text-sm">
            <div className="font-medium">Use these credentials to test the application:</div>
            <div className="grid gap-2 mt-2">
              <div className="flex flex-col gap-1 p-2 bg-muted rounded">
                <span className="font-semibold text-primary">Admin</span>
                <span>Email: admin@demo.com</span>
                <span>Password: Admin@123</span>
              </div>
              <div className="flex flex-col gap-1 p-2 bg-muted rounded">
                <span className="font-semibold text-primary">Manager</span>
                <span>Email: manager@demo.com</span>
                <span>Password: Manager@123</span>
              </div>
              <div className="flex flex-col gap-1 p-2 bg-muted rounded">
                <span className="font-semibold text-primary">Employee</span>
                <span>Email: employee@demo.com</span>
                <span>Password: Employee@123</span>
              </div>
            </div>
          </div>
        </AlertDescription>
      </Alert>
      <Card>
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@company.com"
              {...register("email")}
              disabled={isLoading}
            />
            {errors.email && (
              <p className="text-sm text-red-500">{errors.email.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              {...register("password")}
              disabled={isLoading}
            />
            {errors.password && (
              <p className="text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign In
          </Button>
          <Link
            href="/reset-password"
            className="text-sm text-center text-blue-600 hover:underline"
          >
            Forgot your password?
          </Link>
        </CardFooter>
      </form>
    </Card>
    </div>
  );
}
