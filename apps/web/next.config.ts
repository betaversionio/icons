import type { NextConfig } from "next";

// GitHub Pages serves the site under /<repo>/ (betaversionio.github.io/icons/). The Pages
// workflow sets PAGES_BASE_PATH to that; locally it's unset and the site lives at /.
const basePath = process.env.PAGES_BASE_PATH || "";

const nextConfig: NextConfig = {
  // Fully static site (out/), deployable to GitHub Pages or any static host.
  output: "export",
  basePath,
  // Each page as <route>/index.html, which static hosts serve without rewrites.
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // No cacheComponents: it implies partial prerendering, which static export doesn't
  // support ("PPR cannot be enabled in export mode"). The page is fully client-side anyway.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
