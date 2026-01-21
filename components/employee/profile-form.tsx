"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import {
  profileUpdateSchema,
  type ProfileUpdateFormData,
} from "@/lib/validations/employee.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Employee } from "@/lib/types/database.types";

interface ProfileFormProps {
  employee: Employee;
  onCancel: () => void;
}

export function ProfileForm({ employee, onCancel }: ProfileFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileUpdateFormData>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      phone: employee.phone || "",
      address: employee.address || "",
      emergency_contact: employee.emergency_contact || "",
    },
  });

  const onSubmit = async (data: ProfileUpdateFormData) => {
    setIsLoading(true);

    try {
      const { error } = await supabase
        .from("employees")
        .update({
          phone: data.phone || null,
          address: data.address || null,
          emergency_contact: data.emergency_contact || null,
        })
        .eq("id", employee.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Profile updated successfully");
      router.refresh();
      onCancel();
    } catch (error) {
      toast.error("Failed to update profile");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Contact Information</CardTitle>
        <CardDescription>
          Update your contact details. Other information can only be changed by
          HR.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              placeholder="(123) 456-7890"
              {...register("phone")}
              disabled={isLoading}
            />
            {errors.phone && (
              <p className="text-sm text-red-500">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              placeholder="Enter your full address"
              rows={3}
              {...register("address")}
              disabled={isLoading}
            />
            {errors.address && (
              <p className="text-sm text-red-500">{errors.address.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="emergency_contact">Emergency Contact</Label>
            <Input
              id="emergency_contact"
              placeholder="Name - Phone Number"
              {...register("emergency_contact")}
              disabled={isLoading}
            />
            {errors.emergency_contact && (
              <p className="text-sm text-red-500">
                {errors.emergency_contact.message}
              </p>
            )}
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
