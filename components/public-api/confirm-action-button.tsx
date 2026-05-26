"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ConfirmActionButtonProps = {
  label: string;
  confirmMessage: string;
  loading?: boolean;
  disabled?: boolean;
  variant?: "outline" | "destructive" | "ghost";
  size?: "sm" | "default";
  icon: React.ReactNode;
  onConfirm: () => void | Promise<void>;
  className?: string;
};

export function ConfirmActionButton({
  label,
  confirmMessage,
  loading = false,
  disabled = false,
  variant = "outline",
  size = "sm",
  icon,
  onConfirm,
  className,
}: ConfirmActionButtonProps) {
  const handleClick = async () => {
    if (!window.confirm(confirmMessage)) return;
    await onConfirm();
  };

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      disabled={disabled || loading}
      onClick={handleClick}
      className={cn(className)}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {label}
    </Button>
  );
}
