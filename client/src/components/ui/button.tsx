import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/20 disabled:pointer-events-none disabled:opacity-50 dark:focus-visible:ring-white/20',
  {
    variants: {
      variant: {
        default:
          'bg-[#171717] text-white hover:bg-[#2E2E2E] dark:bg-white dark:text-[#171717] dark:hover:bg-[#E5E5E5]',
        outline:
          'border border-[#EAEAEA] bg-white text-[#171717] hover:bg-[#F3F3F3] dark:border-[#2A2A2D] dark:bg-[#161618] dark:text-[#F5F5F5] dark:hover:bg-[#222225]',
        ghost:
          'text-[#737373] hover:bg-[#F3F3F3] hover:text-[#171717] dark:text-[#A3A3A3] dark:hover:bg-[#222225] dark:hover:text-white',
        destructive:
          'bg-red-600 text-white hover:bg-red-700',
        secondary:
          'bg-[#F8F8F8] text-[#171717] border border-[#EAEAEA] hover:bg-[#F3F3F3] dark:bg-[#1E1E21] dark:text-[#F5F5F5] dark:border-[#2A2A2D] dark:hover:bg-[#27272B]',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 rounded-lg px-2.5 text-xs',
        lg: 'h-10 rounded-lg px-5',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
