import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Geist_Mono, Poppins } from 'next/font/google';
import { Providers } from '@/components/providers';
import { BASE, DESCRIPTION, LINKS, NAME, SITE_URL, TAGLINE } from '@/lib/site';
import './globals.css';

const poppins = Poppins({ variable: '--font-poppins', subsets: ['latin'], weight: ['300', '400', '500', '600', '700'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

const TITLE = `${NAME}: ${TAGLINE}`;
const OG_IMAGE = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: `${NAME}: ${TAGLINE}` };

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: TITLE, template: `%s · ${NAME}` },
  description: DESCRIPTION,
  applicationName: NAME,
  keywords: ['icons', '3D icons', 'flat icons', 'SVG icons', 'free icons', 'recolourable icons', 'icon library', 'React icons', 'React Native icons', 'CSS variables', 'brand colours', 'MIT'],
  authors: [{ name: 'BetaVersion.IO', url: LINKS.github }],
  creator: 'BetaVersion.IO',
  publisher: 'BetaVersion.IO',
  category: 'design',
  alternates: { canonical: `${SITE_URL}/` },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/`,
    siteName: NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE],
    locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION, images: [OG_IMAGE.url] },
  robots: { index: true, follow: true },
  appleWebApp: { capable: true, title: NAME, statusBarStyle: 'default' },
  formatDetection: { telephone: false },
  // Next doesn't add basePath to metadata URLs, so they get it here (GitHub Pages: /icons).
  manifest: `${BASE}/manifest.webmanifest`,
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: '48x48' },
      { url: `${BASE}/icon.svg`, type: 'image/svg+xml' },
      { url: `${BASE}/favicon-16x16.png`, sizes: '16x16', type: 'image/png' },
      { url: `${BASE}/favicon-32x32.png`, sizes: '32x32', type: 'image/png' },
      { url: `${BASE}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { url: `${BASE}/icon-512.png`, sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: `${BASE}/apple-icon.png`, sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  // Colours the mobile browser bar to match the page.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#090909' },
  ],
};

// Structured data for search engines: the site, who makes it, and the open-source project.
const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', name: NAME, url: `${SITE_URL}/`, description: DESCRIPTION, inLanguage: 'en' },
    { '@type': 'Organization', name: 'BetaVersion.IO', url: 'https://github.com/betaversionio', logo: `${SITE_URL}/icon-512.png` },
    {
      '@type': 'SoftwareSourceCode',
      name: NAME,
      description: DESCRIPTION,
      codeRepository: LINKS.github,
      license: 'https://opensource.org/licenses/MIT',
      programmingLanguage: ['TypeScript', 'SVG'],
      runtimePlatform: ['React', 'React Native'],
      isAccessibleForFree: true,
    },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes sets the theme class on <html> before React hydrates.
    <html lang="en" suppressHydrationWarning className={`${poppins.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
