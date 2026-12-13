import { cn } from '@/utils/cn';

interface LogoProps {
  className?: string;
  showText?: boolean;
}

export function Logo({ className, showText = true }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#171717] text-white dark:bg-white dark:text-[#171717]">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="2.25" y="3" width="11.5" height="2.4" rx="1.2" fill="currentColor" />
          <rect x="2.25" y="6.8" width="8.5" height="2.4" rx="1.2" fill="currentColor" opacity="0.78" />
          <rect x="2.25" y="10.6" width="5.5" height="2.4" rx="1.2" fill="currentColor" opacity="0.52" />
        </svg>
      </div>
      {showText && (
        <span className="text-[15px] font-semibold tracking-tight text-[#171717] dark:text-white">
          SubTrack
        </span>
      )}
    </div>
  );
}
