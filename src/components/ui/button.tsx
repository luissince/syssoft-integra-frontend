import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  cn(
    "inline-flex items-center justify-center",
    "whitespace-nowrap text-sm font-normal",
    "rounded ring-offset-background transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
    "gap-2"
  ),
  {
    variants: {
      variant: {
        default: cn(
          "bg-primary text-primary-foreground hover:bg-primary/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2"
        ),
        destructive: cn(
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
        ),

        outline: cn(
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        ),

        secondary: cn(
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
        ),

        ghost: cn(
          "hover:bg-accent hover:text-accent-foreground",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
        ),

        link: cn(
          "text-primary underline-offset-4 hover:underline",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2",
          "focus:outline-none focus:ring-2 focus:ring-ring"
        ),
        success: cn(
          "bg-success text-success-foreground hover:bg-success/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-success focus-visible:ring-offset-2"
        ),

        warning: cn(
          "bg-warning text-warning-foreground hover:bg-warning/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-warning focus-visible:ring-offset-2"
        ),

        info: cn(
          "bg-info text-info-foreground hover:bg-info/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-info focus-visible:ring-offset-2"
        ),

        error: cn(
          "bg-error text-error-foreground hover:bg-error/90",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-error focus-visible:ring-offset-2"
        ),
        muted: cn(
          "bg-gray-200 text-gray-700 hover:bg-gray-300",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-gray-400 focus-visible:ring-offset-2"
        ),
        white: cn(
          "bg-white text-gray-700 border border-gray-200",
          "hover:bg-gray-50 hover:border-gray-300",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-gray-300 focus-visible:ring-offset-2"
        ),
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded px-3",
        lg: "h-11 rounded px-8",
        icon: "h-10 w-10",
        auto: "px-3 py-2"
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }