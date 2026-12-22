/**
 * Testimonial photos, screenshots and videos live in storage under
 * testimonials/<uuid>.<ext>. They're public (the shop shows them to
 * anyone), so like covers they're served by the Cloudflare assets Worker
 * and never pass through a Vercel function. Client-safe: no server imports.
 */

export const TESTIMONIAL_MAX_IMAGES = 6;
export const TESTIMONIAL_MAX_IMAGE_BYTES = 5 * 1024 * 1024; // after browser compression
export const TESTIMONIAL_MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const TESTIMONIAL_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
export const TESTIMONIAL_IMAGE_TYPES = ["image/webp", "image/jpeg", "image/png"] as const;

const KEY = /^testimonials\/[0-9a-f-]{36}(\.thumb|\.poster)?\.(webp|jpe?g|png|mp4|webm|mov)$/;

export function isTestimonialKey(key: string) {
  return KEY.test(key);
}

export function isTestimonialImageKey(key: string) {
  return KEY.test(key) && /\.(webp|jpe?g|png)$/.test(key) && !/\.(thumb|poster)\.webp$/.test(key);
}

export function isTestimonialVideoKey(key: string) {
  return KEY.test(key) && /\.(mp4|webm|mov)$/.test(key);
}

export function isTestimonialPosterKey(key: string) {
  return KEY.test(key) && key.endsWith(".poster.webp");
}

/** The small copy of a WebP photo, or null (other formats have none). */
export function testimonialThumbKey(imageKey: string): string | null {
  if (!imageKey.endsWith(".webp") || /\.(thumb|poster)\.webp$/.test(imageKey)) return null;
  return imageKey.replace(/\.webp$/, ".thumb.webp");
}

/** Pulls the video id out of any YouTube link (watch, youtu.be, shorts,
 * embed) or a bare 11-character id. Null if it isn't one. */
export function parseYoutubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? null;
    }
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
