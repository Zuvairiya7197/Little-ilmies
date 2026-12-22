const CDN_DOMAIN = process.env.ASSETS_CDN_DOMAIN;

/** Public URL of a testimonial file: the Cloudflare assets Worker in
 * production; without it (local dev) a route that redirects to a
 * short-lived storage link. */
export function testimonialAssetUrl(key: string) {
  if (CDN_DOMAIN) return `https://${CDN_DOMAIN}/${key}`;
  return `/api/testimonial-assets/${key}`;
}
