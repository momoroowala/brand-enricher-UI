// Static export so the app can be served from GitHub Pages.
// On Pages the site lives under /brand-enricher-UI, so basePath/assetPrefix
// are applied only in that build (GITHUB_PAGES=true, set by the workflow).
const isPages = process.env.GITHUB_PAGES === 'true';
const repo = 'brand-enricher-UI';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: isPages ? `/${repo}` : '',
  assetPrefix: isPages ? `/${repo}/` : '',
};

export default nextConfig;
