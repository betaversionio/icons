'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloseCircle, SearchNormal1, Setting4 } from 'iconsax-react';
import type { Icon, IconSet } from '@betaversion/icons';
import { Button } from '@icons/ui/components/button';
import { Kbd } from '@icons/ui/components/kbd';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@icons/ui/components/sheet';
import { cn } from '@icons/ui/lib/utils';
import { IconPanel } from '@/components/icon-panel';
import { IconView } from '@/components/icon-view';
import { Logo } from '@/components/logo';
import { SettingsPanel } from '@/components/settings-panel';
import { SiteLinks } from '@/components/site-links';
import { ThemeSwitch } from '@/components/theme-switch';
import { BACKDROPS, DEFAULT_LOOK, animClass, iconColours, type Look } from '@/lib/options';
import { useMedia } from '@/lib/use-media';

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable=true], [role=listbox], [role=slider]');

/** What's on screen; kept in the URL (see gallery-url.tsx) so any view can be shared as a link. */
export interface ViewState {
  query: string;
  set: string | null;
  icon: string | null;
  look: Look;
}
export type ViewPatch = Partial<Omit<ViewState, 'look'>> & { look?: Partial<Look> };

export const DEFAULT_VIEW: ViewState = { query: '', set: null, icon: null, look: DEFAULT_LOOK };

export function Gallery({
  sets,
  icons,
  state,
  update,
}: {
  sets: IconSet[];
  icons: Icon[];
  state: ViewState;
  update: (patch: ViewPatch) => void;
}) {
  const { query, set, look, icon: selectedId } = state;
  const setQuery = (query: string) => update({ query });
  const setSet = (set: string | null) => update({ set });
  const setSelectedId = useCallback((icon: string | null) => update({ icon }), [update]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const wide = useMedia('(min-width: 1280px)'); // right panel docked (else a sheet)
  const large = useMedia('(min-width: 1024px)'); // sidebar docked (else a sheet)
  const onLook = useCallback((patch: Partial<Look>) => update({ look: patch }), [update]);

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      icons.filter(
        (i) =>
          (!set || i.set === set) &&
          (!q ||
            [i.key, i.name, i.set, i.component, ...i.tags].some((w) => w.toLowerCase().includes(q)) ||
            // what it depicts, by whole word: "rocket" finds developer/deploy, "car" doesn't find "card"
            i.description.toLowerCase().split(/[^a-z0-9]+/).some((w) => w === q || w === `${q}s`)),
      ),
    [icons, set, q],
  );
  const selected = icons.find((i) => i.id === selectedId) ?? null;
  const setTitle = set ? (sets.find((s) => s.id === set)?.title ?? set) : 'All icons';
  const step = useCallback(
    (delta: number) => {
      if (!shown.length) return;
      const at = shown.findIndex((i) => i.id === selectedId);
      setSelectedId(shown[(at + delta + shown.length) % shown.length]!.id);
    },
    [shown, selectedId, setSelectedId],
  );
  const clearFilters = () => update({ query: '', set: null });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTyping(e.target))) {
        e.preventDefault();
        search.current?.focus();
        return;
      }
      if (isTyping(e.target) || document.querySelector('[role=dialog]')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
      if (e.key === 'Escape') setSelectedId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, setSelectedId]);

  // Keep the selected cell in view while stepping through icons.
  useEffect(() => {
    if (selectedId) document.getElementById(`cell-${selectedId}`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  const pickSet = (id: string | null) => {
    setSet(id);
    setSidebarOpen(false);
  };
  const sidebar = <SettingsPanel sets={sets} icons={icons} set={set} onSet={pickSet} look={look} onLook={onLook} />;
  const panel = <IconPanel icon={selected} look={look} onStep={step} />;

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh" style={iconColours(look)}>
      {/* Header */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background px-3 sm:gap-3 sm:px-4 lg:static lg:px-5">
        <div className="flex items-center gap-2.5">
          <Logo className="size-8 text-foreground" />
          <span className="hidden text-lg font-semibold tracking-tight min-[420px]:inline">BetaIcons</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="rounded-full lg:hidden" aria-label="Customise" onClick={() => setSidebarOpen(true)}>
            <Setting4 color="currentColor" /> <span className="hidden sm:inline">Customise</span>
          </Button>
          <SiteLinks />
          <ThemeSwitch />
        </div>
      </header>

      <div className="flex flex-1 lg:min-h-0">
        {/* Left: categories and settings */}
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-r lg:block">{sidebar}</aside>

        {/* Centre: toolbar + grid */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-16 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-background px-4 lg:static lg:px-5">
            <div className="relative flex min-w-0 flex-1 items-center">
              <SearchNormal1 color="currentColor" className="pointer-events-none absolute left-0 size-5 text-muted-foreground" />
              <input
                ref={search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Escape') return;
                  setQuery('');
                  e.currentTarget.blur();
                }}
                placeholder={set ? `Search ${setTitle}…` : 'Search icons…'}
                aria-label="Search icons"
                className="h-10 w-full bg-transparent pr-14 pl-8 text-sm outline-none placeholder:text-muted-foreground"
              />
              <div className="absolute right-0 flex items-center">
                {query ? (
                  <Button variant="ghost" size="icon-sm" aria-label="Clear search" onClick={() => setQuery('')}>
                    <CloseCircle color="currentColor" />
                  </Button>
                ) : (
                  <Kbd className="hidden md:inline-flex">⌘K</Kbd>
                )}
              </div>
            </div>
          </div>

          <div className="sticky top-32 z-20 flex h-10 shrink-0 items-center justify-between border-b bg-background px-4 text-xs text-muted-foreground lg:static lg:px-5">
            <span>
              <span className="font-medium text-foreground">{setTitle}</span> · {shown.length} {shown.length === 1 ? 'icon' : 'icons'}
              {q && <> matching “{query.trim()}”</>}
            </span>
            {(q || set) && (
              <button className="hover:text-foreground" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          <div className="flex-1 lg:min-h-0 lg:overflow-y-auto">
            {shown.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-8 py-24 text-center">
                <p className="text-muted-foreground">No icons match “{query.trim()}”.</p>
                <Button variant="outline" className="rounded-full" onClick={clearFilters}>
                  Clear filters
                </Button>
              </div>
            ) : (
              // Hairline grid: every cell draws its right and bottom edge; the
              // wrapper hides the last column's right edge against the panel.
              <div className="overflow-hidden">
                <div className="-mr-px grid" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${look.size}px, 1fr))` }}>
                  {shown.map((icon) => {
                    const active = icon.id === selectedId;
                    return (
                      <button
                        key={`${icon.id}-${look.animation}-${look.variant}`}
                        id={`cell-${icon.id}`}
                        onClick={() => setSelectedId(active ? null : icon.id)}
                        aria-pressed={active}
                        aria-label={icon.name}
                        className={cn(
                          'group relative flex aspect-square scroll-mt-44 scroll-mb-4 items-center justify-center border-r border-b outline-none transition-colors focus-visible:z-10 lg:scroll-mt-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                          BACKDROPS[look.backdrop].className,
                          look.backdrop === 'page' && (active ? 'bg-accent' : 'hover:bg-accent/50'),
                          active && 'ring-2 ring-primary ring-inset',
                        )}
                      >
                        <IconView icon={icon} variant={look.variant} className={cn('w-[58%] transition-transform group-hover:scale-105', animClass(look.animation))} />
                        <span
                          className={cn(
                            'absolute inset-x-2 bottom-1.5 truncate text-center text-[11px] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100',
                            active && 'opacity-100',
                            look.backdrop === 'dark' ? 'text-zinc-400' : look.backdrop === 'page' ? 'text-muted-foreground' : 'text-zinc-500',
                          )}
                        >
                          {icon.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right: the selected icon (docked on wide screens) */}
        <aside className="hidden w-80 shrink-0 border-l xl:block">{panel}</aside>
      </div>

      {/* Narrow screens: the sidebar and the icon panel slide in. */}
      <Sheet open={sidebarOpen && !large} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="w-80 overflow-y-auto p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
          <SheetHeader className="border-b p-5 text-left">
            <SheetTitle>Customise</SheetTitle>
            <SheetDescription>Categories, colours and preview.</SheetDescription>
          </SheetHeader>
          {sidebar}
        </SheetContent>
      </Sheet>
      <Sheet open={!wide && !!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-[22rem] max-w-full p-0 sm:max-w-sm [&>button:last-child]:top-5">
          <SheetHeader className="sr-only">
            <SheetTitle>{selected?.name ?? 'Icon'}</SheetTitle>
            <SheetDescription>Preview, download and code for this icon.</SheetDescription>
          </SheetHeader>
          <div className="h-full pt-10">{panel}</div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
