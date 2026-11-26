import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

// Note: crawlers only read robots.txt at a domain's root, so under GitHub Pages' /icons/
// this takes effect once the site moves to its own domain. The sitemap link still helps.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
