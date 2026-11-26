'use client';

import { useState } from 'react';
import { Element4, SearchNormal1 } from 'iconsax-react';
import type { Icon, IconSet, IconVariant } from '@betaversion/icons';
import { cn } from '@icons/ui/lib/utils';
import { IconView } from '@/components/icon-view';

/** Every category (icon set) with its count, iconsax-style. */
export function Categories({
  sets,
  icons,
  value,
  onChange,
  variant,
}: {
  sets: IconSet[];
  icons: Icon[];
  value: string | null;
  onChange: (id: string | null) => void;
  variant: IconVariant;
}) {
  const [filter, setFilter] = useState('');
  const f = filter.trim().toLowerCase();
  const shown = f ? sets.filter((s) => s.title.toLowerCase().includes(f)) : sets;
  const cover = (id: string) => icons.find((i) => i.set === id);

  const row = (id: string | null, title: string, count: number, thumb: React.ReactNode) => {
    const active = value === id;
    return (
      <button
        key={id ?? 'all'}
        onClick={() => onChange(id)}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors',
          active ? 'bg-primary/10 font-medium text-foreground dark:bg-primary/15' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
        )}
      >
        <span className="grid size-6 shrink-0 place-items-center">{thumb}</span>
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <span className={cn('text-xs tabular-nums', active ? 'text-primary' : 'text-muted-foreground')}>{count}</span>
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {sets.length > 8 && (
        <div className="relative">
          <SearchNormal1 color="currentColor" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter categories"
            aria-label="Filter categories"
            className="h-9 w-full rounded-xl border bg-muted/30 pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus:border-ring"
          />
        </div>
      )}
      <nav aria-label="Categories" className="space-y-1">
        {!f && row(null, 'All icons', icons.length, <Element4 color="currentColor" variant={value === null ? 'Bulk' : 'Linear'} className={cn('size-5', value === null && 'text-primary')} />)}
        {shown.map((s) => {
          const c = cover(s.id);
          return row(s.id, s.title, s.count, c ? <IconView icon={c} variant={variant} className="size-6" /> : null);
        })}
        {f && shown.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">No category matches.</p>}
      </nav>
    </div>
  );
}
