import { cn } from '@/utils/cn';
import { getInitials } from '@/utils/format';

interface ServiceAvatarProps {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function ServiceAvatar({ name, size = 'md', className }: ServiceAvatarProps) {
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg border border-[#EAEAEA] bg-[#F8F8F8] font-semibold text-[#171717] dark:border-[#2A2A2D] dark:bg-[#1E1E22] dark:text-white',
        size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-xs',
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
