import * as React from 'react';
import { cn } from '@/utils/cn';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-lg border border-[#EAEAEA] bg-white px-3 py-1.5 text-[13px] text-[#171717] transition-colors focus:border-[#171717] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A2A2D] dark:bg-[#141416] dark:text-white dark:focus:border-white/50',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-[76px] w-full rounded-lg border border-[#EAEAEA] bg-white px-3 py-2 text-[13px] text-[#171717] placeholder:text-[#A3A3A3] transition-colors focus:border-[#171717] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A2A2D] dark:bg-[#141416] dark:text-white dark:placeholder:text-[#737373] dark:focus:border-white/50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
