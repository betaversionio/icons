import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Geist_Mono, Poppins } from 'next/font/google';
import { Providers } from '@/components/providers';
import './globals.css';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const poppins = Poppins({ variable: '--font-poppins', subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'BetaIcons — recolourable 3D and flat icons',
  description: 'Tiny, sharp 3D and flat icons as SVG that take your two brand colours.',
  // Same mark as betaversion.io (files copied from betaversionio/apps/web/public).
  // Next doesn't add basePath to metadata URLs, so they get it here (GitHub Pages: /icons).
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico` },
      { url: `${BASE}/icon.svg`, type: 'image/svg+xml' },
      { url: `${BASE}/favicon-16x16.png`, sizes: '16x16', type: 'image/png' },
      { url: `${BASE}/favicon-32x32.png`, sizes: '32x32', type: 'image/png' },
      { url: `${BASE}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { url: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: `${BASE}/apple-icon.png`, sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the theme class on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning className={`${poppins.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
