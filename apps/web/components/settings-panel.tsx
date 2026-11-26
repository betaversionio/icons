'use client';

import type { ReactNode } from 'react';
import { ArrowSwapHorizontal, TickCircle } from 'iconsax-react';
import type { Icon, IconSet } from '@betaversion/icons';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@icons/ui/components/accordion';
import { Button } from '@icons/ui/components/button';
import { ColorPicker } from '@icons/ui/components/color-picker';
import { Slider } from '@icons/ui/components/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@icons/ui/components/tooltip';
import { cn } from '@icons/ui/lib/utils';
import { Categories } from '@/components/categories';
import { Segmented } from '@/components/segmented';
import type { IconVariant } from '@betaversion/icons';
import { ANIMATIONS, BACKDROPS, PALETTES, VARIANTS, type Animation, type Backdrop, type Look } from '@/lib/options';

const upper = (c: string) => c.toUpperCase();

function Section({ value, title, aside, children }: { value: string; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <AccordionItem value={value}>
      <AccordionTrigger className="px-5 py-4 text-sm font-semibold hover:no-underline">
        <span className="flex flex-1 items-center justify-between pr-2">
          {title}
          {aside}
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-4 px-5 pb-5">{children}</AccordionContent>
    </AccordionItem>
  );
}

function Field({ label, aside, children }: { label: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** Left sidebar: how every icon is drawn, then the categories. Each section folds away. */
export function SettingsPanel({
  sets,
  icons,
  set,
  onSet,
  look,
  onLook,
}: {
  sets: IconSet[];
  icons: Icon[];
  set: string | null;
  onSet: (id: string | null) => void;
  look: Look;
  onLook: (patch: Partial<Look>) => void;
}) {
  return (
    <Accordion type="multiple" defaultValue={['colours', 'preview', 'categories']}>

      <Section value="colours" title="Colours">
        <Field label="Palette">
          <div className="grid grid-cols-4 gap-2">
            {PALETTES.map((p) => {
              const active = upper(p.primary) === upper(look.primary) && upper(p.secondary) === upper(look.secondary);
              return (
                <Tooltip key={p.name}>
                  <TooltipTrigger asChild>
                    <button
                      aria-label={`${p.name} palette`}
                      aria-pressed={active}
                      onClick={() => onLook({ primary: p.primary, secondary: p.secondary })}
                      className={cn(
                        'grid aspect-square place-items-center rounded-xl ring-offset-2 ring-offset-background transition hover:scale-105',
                        active && 'ring-2 ring-foreground',
                      )}
                      style={{ background: `linear-gradient(135deg, ${p.primary} 50%, ${p.secondary} 50%)` }}
                    >
                      {active && <TickCircle color="currentColor" variant="Bold" className="size-5 text-white drop-shadow" />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{p.name}</TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </Field>
        <Field
          label="Your colours"
          aside={
            <Button
              variant="ghost"
              size="sm"
              className="-mr-2 h-7 text-xs text-muted-foreground"
              onClick={() => onLook({ primary: look.secondary, secondary: look.primary })}
            >
              <ArrowSwapHorizontal color="currentColor" /> Swap
            </Button>
          }
        >
          <div className="space-y-2">
            {(['primary', 'secondary'] as const).map((k) => (
              <div key={k} className="flex items-center gap-3 rounded-xl border bg-muted/30 p-1.5 pr-3">
                <ColorPicker value={look[k]} onChange={(v) => onLook({ [k]: v })} className="size-8 shrink-0 rounded-lg border-0" />
                <span className="text-sm capitalize">{k}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground">{upper(look[k])}</span>
              </div>
            ))}
          </div>
        </Field>
      </Section>

      <Section value="preview" title="Preview">
        <Field label="Style">
          <Segmented<IconVariant> label="Style" value={look.variant} onChange={(variant) => onLook({ variant })} options={VARIANTS} />
        </Field>
        <Field label="Animation">
          <Segmented<Animation>
            label="Animation"
            value={look.animation}
            onChange={(animation) => onLook({ animation })}
            options={ANIMATIONS.map((a) => ({ value: a, label: a === 'none' ? 'Off' : a[0]!.toUpperCase() + a.slice(1) }))}
          />
        </Field>
        <Field label="Background">
          <Segmented<Backdrop>
            label="Background"
            value={look.backdrop}
            onChange={(backdrop) => onLook({ backdrop })}
            options={(Object.keys(BACKDROPS) as Backdrop[]).map((b) => ({ value: b, label: BACKDROPS[b].label }))}
          />
        </Field>
        <Field label="Grid size" aside={<span className="text-xs text-muted-foreground tabular-nums">{look.size}px</span>}>
          <Slider min={80} max={200} step={8} value={[look.size]} onValueChange={([v]) => v && onLook({ size: v })} />
        </Field>
      </Section>
      <Section value="categories" title="Categories" aside={<span className="text-xs font-normal text-muted-foreground tabular-nums">{sets.length}</span>}>
        <Categories sets={sets} icons={icons} value={set} onChange={onSet} variant={look.variant} />
      </Section>
    </Accordion>
  );
}
