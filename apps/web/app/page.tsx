import { Suspense } from 'react';
import { GalleryPreview, GalleryWithUrl } from '@/components/gallery-url';

// The URL-driven gallery reads search params, so it renders in the browser; the static
// HTML holds the default view instead (all icons, crawlable) until it takes over.
export default function Home() {
  return (
    <Suspense fallback={<GalleryPreview />}>
      <GalleryWithUrl />
    </Suspense>
  );
}
