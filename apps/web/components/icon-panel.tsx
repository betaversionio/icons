'use client';

import { useState } from 'react';
import { ArrowLeft2, ArrowRight2, Code1, DocumentDownload, Gallery, Link2, Mouse } from 'iconsax-react';
import type { Icon, IconVariant } from '@betaversion/icons';
import { Badge } from '@icons/ui/components/badge';
import { Button } from '@icons/ui/components/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@icons/ui/components/select';
import { toast } from '@icons/ui/components/sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@icons/ui/components/tabs';
import { cn } from '@icons/ui/lib/utils';
import { CodeBlock, type Lang } from '@/components/code-block';
import { IconView } from '@/components/icon-view';
import { Segmented } from '@/components/segmented';
import { bakedSvg, download, toPng } from '@/lib/export';
import { BACKDROPS, animClass, iconColours, type Look } from '@/lib/options';

const PNG_SIZES = ['64', '128', '256', '512', '1024'] as const;

type Platform = 'react' | 'native' | 'html';
const PLATFORMS: { value: Platform; label: string }[] = [
  { value: 'react', label: 'React' },
  { value: 'native', label: 'React Native' },
  { value: 'html', label: 'HTML' },
];

/** Install + usage snippets for the selected icon, in the current colours. */
function snippets(icon: Icon, primary: string, secondary: string, variant: IconVariant, platform: Platform): { title: string; lang: Lang; code: string }[] {
  const C = icon.component;
  const file = `${icon.set}/${icon.key}${variant === 'flat' ? '.flat' : ''}.svg`;
  if (platform === 'html')
    return [
      { title: 'CSS', lang: 'css', code: `/* on the icon or any parent */\n.brand {\n  --icon-primary: ${primary};\n  --icon-secondary: ${secondary};\n}` },
      {
        title: 'HTML',
        lang: 'html',
        code: `<!-- host ${file}, then -->\n<svg class="brand" viewBox="0 0 100 100" width="64" height="64">\n  <use href="/icons/${file}#i" />\n</svg>`,
      },
    ];
  const pkg = platform === 'react' ? '@betaversion/icons-react' : '@betaversion/icons-react-native';
  return [
    { title: 'Install', lang: 'bash', code: platform === 'react' ? `pnpm add ${pkg}` : `pnpm add ${pkg} react-native-svg` },
    {
      title: 'Usage',
      lang: 'tsx',
      // React Native's bundler keeps unused exports, so import the icon's own file there.
      code: `${platform === 'react' ? `import { ${C} } from '${pkg}';` : `import ${C} from '${pkg}/${C}';`}\n\nexport function Example() {\n  return (\n    <${C}\n      size={48}${variant === 'flat' ? '\n      variant="flat"' : ''}\n      primary="${primary}"\n      secondary="${secondary}"\n    />\n  );\n}`,
    },
    {
      title: 'Brand colours for every icon',
      lang: 'tsx',
      code: `import { IconProvider } from '${pkg}';\n\n<IconProvider primary="${primary}" secondary="${secondary}">\n  <App />\n</IconProvider>`,
    },
  ];
}

/** Right panel: the selected icon, its details, downloads and code. */
export function IconPanel({ icon, look, onStep }: { icon: Icon | null; look: Look; onStep: (delta: number) => void }) {
  const [png, setPng] = useState<string>('512');
  const [platform, setPlatform] = useState<Platform>('react');

  if (!icon) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <div className="grid size-14 place-items-center rounded-2xl border bg-muted/40">
          <Mouse color="currentColor" variant="Bulk" className="size-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium">Select an icon</p>
        <p className="text-xs leading-relaxed text-muted-foreground">Its preview, downloads and code appear here. Use ← → to move between icons.</p>
      </div>
    );
  }

  const { primary, secondary } = look;
  const base = `${icon.set}-${icon.key}${look.variant === 'flat' ? '-flat' : ''}`;
  const { variant } = look;
  const svg = () => bakedSvg(icon, primary, secondary, variant);
  const copySvg = async () => {
    await navigator.clipboard.writeText(svg());
    toast.success('SVG code copied');
  };

  return (
    <div className="flex h-full flex-col">
      <Tabs defaultValue="details" className="flex min-h-0 flex-1 flex-col">
        <div className="border-b p-4">
          <TabsList className="h-10 w-full rounded-xl p-1">
            <TabsTrigger value="details" className="flex-1 gap-1.5 rounded-lg">
              <Gallery color="currentColor" className="size-4" /> Details
            </TabsTrigger>
            <TabsTrigger value="code" className="flex-1 gap-1.5 rounded-lg">
              <Code1 color="currentColor" className="size-4" /> Code
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <TabsContent value="details" className="mt-0 space-y-5 p-5">
            <div style={iconColours(look)} className={cn('relative grid aspect-square place-items-center rounded-2xl border', BACKDROPS[look.backdrop].className)}>
              <IconView key={`${icon.id}-${look.animation}-${look.variant}`} icon={icon} variant={look.variant} className={cn('w-2/3', animClass(look.animation))} />
              <div className="absolute inset-x-2 top-1/2 flex -translate-y-1/2 justify-between">
                <Button variant="outline" size="icon-sm" className="rounded-full bg-background/80 backdrop-blur" aria-label="Previous icon" onClick={() => onStep(-1)}>
                  <ArrowLeft2 color="currentColor" />
                </Button>
                <Button variant="outline" size="icon-sm" className="rounded-full bg-background/80 backdrop-blur" aria-label="Next icon" onClick={() => onStep(1)}>
                  <ArrowRight2 color="currentColor" />
                </Button>
              </div>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">{icon.name}</h2>
                <p className="truncate font-mono text-xs text-muted-foreground">
                  {icon.id} · &lt;{icon.component} /&gt;
                </p>
              </div>
              {/* The URL holds this icon, colours and style, so the link shows exactly this. */}
              <Button
                variant="outline"
                size="sm"
                className="shrink-0 rounded-full"
                onClick={async () => {
                  await navigator.clipboard.writeText(window.location.href);
                  toast.success('Link copied', { description: 'It opens this icon in your colours and style.' });
                }}
              >
                <Link2 color="currentColor" /> Copy link
              </Button>
            </div>

            {/* At the sizes people will actually use it. */}
            <div style={iconColours(look)} className="flex items-end justify-between rounded-xl border px-4 py-3">
              {(
                [
                  ['size-5', 20],
                  ['size-8', 32],
                  ['size-12', 48],
                  ['size-16', 64],
                ] as const
              ).map(([size, px]) => (
                <div key={px} className="flex flex-col items-center gap-1.5">
                  <IconView icon={icon} variant={look.variant} className={size} />
                  <span className="text-[10px] text-muted-foreground tabular-nums">{px}</span>
                </div>
              ))}
            </div>

            {icon.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {icon.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="rounded-full px-2.5 font-normal">
                    {t}
                  </Badge>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="code" className="mt-0 space-y-3 p-5">
            <Segmented<Platform> label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS} />
            {snippets(icon, primary, secondary, variant, platform).map((s) => (
              <CodeBlock key={`${platform}-${s.title}`} {...s} />
            ))}
          </TabsContent>
        </div>
      </Tabs>

      <div className="space-y-2 border-t p-4">
        <div className="flex gap-2">
          <Select value={png} onValueChange={setPng}>
            <SelectTrigger className="h-10 w-28 rounded-full" aria-label="PNG size">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PNG_SIZES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s} px
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" className="h-10 flex-1 rounded-full" onClick={async () => download(`${base}@${png}.png`, await toPng(icon, primary, secondary, Number(png), variant))}>
            <Gallery color="currentColor" /> PNG
          </Button>
          <Button variant="outline" size="icon" className="size-10 rounded-full" aria-label="Copy SVG code" onClick={copySvg}>
            <Code1 color="currentColor" />
          </Button>
        </div>
        <Button className="h-12 w-full rounded-full text-base" onClick={() => download(`${base}.svg`, new Blob([svg()], { type: 'image/svg+xml' }))}>
          <DocumentDownload color="currentColor" variant="Bulk" className="size-5!" /> Download SVG
        </Button>
      </div>
    </div>
  );
}
