import type { MetadataRoute } from 'next';
import { DESCRIPTION, NAME } from '@/lib/site';

export const dynamic = 'force-static';

// Paths are relative to the manifest's own URL, so they work under any basePath (/icons on GitHub Pages).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${NAME}: recolourable 3D icons`,
    short_name: NAME,
    description: DESCRIPTION,
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0a0a0a',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  };
}
