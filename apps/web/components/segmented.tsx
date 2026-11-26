'use client';

import type { ReactNode } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@icons/ui/components/toggle-group';
import { cn } from '@icons/ui/lib/utils';

/** Pill-shaped single choice (iconsax-style): the active option is a raised chip. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode; title?: string }[];
  className?: string;
  label: string;
}) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      className={cn('w-full gap-0.5 rounded-xl border bg-muted/50 p-1', className)}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          title={o.title}
          aria-label={o.title}
          className="h-8 flex-1 rounded-lg px-2 text-[13px] text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm dark:data-[state=on]:bg-accent"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
