import * as React from 'react';
import { cn } from '@/utils/cn';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-lg border border-[#EAEAEA] bg-white px-3 py-1.5 text-[13px] text-[#171717] placeholder:text-[#A3A3A3] transition-colors focus:border-[#171717] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A2A2D] dark:bg-[#141416] dark:text-white dark:placeholder:text-[#737373] dark:focus:border-white/50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
