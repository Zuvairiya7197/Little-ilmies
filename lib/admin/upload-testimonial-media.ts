import { getPresignedUploadUrl, uploadToPresignedUrl } from "@/lib/admin/direct-upload";
import {
  TESTIMONIAL_IMAGE_TYPES,
  TESTIMONIAL_MAX_IMAGE_BYTES,
  TESTIMONIAL_MAX_VIDEO_BYTES,
  testimonialThumbKey,
} from "@/lib/testimonials/assets";

/**
 * Testimonial photos, screenshots and videos go from the admin's browser
 * straight to B2 (the server only signs the upload), so no file passes
 * through a Vercel function.
 */

// Big enough that a tall WhatsApp screenshot stays readable.
const IMAGE_MAX_DIMENSION = 2000;
const IMAGE_QUALITY = 0.85;
const THUMB_WIDTH = 400;
const THUMB_QUALITY = 0.72;
const POSTER_MAX_DIMENSION = 900;

async function put(key: string, file: Blob, contentType: string, onProgress: (pct: number) => void = () => {}) {
  const { uploadUrl } = await getPresignedUploadUrl({ kind: "testimonial", key, contentType, fileSize: file.size });
  await uploadToPresignedUrl(uploadUrl, file as File, contentType, onProgress);
}

function encodeCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
  scale: number,
  quality: number
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(blob && blob.type === "image/webp" ? blob : null), "image/webp", quality)
  );
}

/** Uploads one photo/screenshot as WebP plus a small copy. Returns its key. */
export async function uploadTestimonialImage(file: File, onProgress?: (pct: number) => void): Promise<string> {
  const id = crypto.randomUUID();
  let full: Blob | null = null;
  let thumb: Blob | null = null;
  try {
    const bitmap = await createImageBitmap(file);
    const longest = Math.max(bitmap.width, bitmap.height);
    [full, thumb] = await Promise.all([
      encodeCanvas(bitmap, bitmap.width, bitmap.height, Math.min(1, IMAGE_MAX_DIMENSION / longest), IMAGE_QUALITY),
      encodeCanvas(bitmap, bitmap.width, bitmap.height, Math.min(1, THUMB_WIDTH / bitmap.width), THUMB_QUALITY),
    ]);
    bitmap.close();
  } catch {
    // Not decodable here; try the original below.
  }

  if (full) {
    const key = `testimonials/${id}.webp`;
    await put(key, full, "image/webp", onProgress);
    const thumbKey = testimonialThumbKey(key);
    // Optional: the card falls back to the full image.
    if (thumb && thumbKey) await put(thumbKey, thumb, "image/webp").catch(() => {});
    return key;
  }

  // Browsers that can't make WebP (older Safari): send the original.
  const type = (TESTIMONIAL_IMAGE_TYPES as readonly string[]).includes(file.type) ? file.type : null;
  if (!type) throw new Error(`${file.name}: please use a JPG, PNG or WebP image.`);
  if (file.size > TESTIMONIAL_MAX_IMAGE_BYTES) throw new Error(`${file.name} is larger than 5 MB.`);
  const key = `testimonials/${id}.${type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg"}`;
  await put(key, file, type, onProgress);
  return key;
}

function videoType(file: File): { type: string; ext: string } | null {
  const name = file.name.toLowerCase();
  if (file.type === "video/mp4" || name.endsWith(".mp4") || name.endsWith(".m4v")) return { type: "video/mp4", ext: "mp4" };
  if (file.type === "video/webm" || name.endsWith(".webm")) return { type: "video/webm", ext: "webm" };
  if (file.type === "video/quicktime" || name.endsWith(".mov")) return { type: "video/quicktime", ext: "mov" };
  return null;
}

/** A frame about a second in, as a WebP poster, or null if the browser
 * can't decode the video (e.g. an iPhone HEVC .mov in Chrome). */
export function videoPosterFrame(file: File): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let settled = false;
    const done = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(blob);
    };
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 0) / 4);
    };
    video.onseeked = async () => {
      const longest = Math.max(video.videoWidth, video.videoHeight);
      if (!longest) return done(null);
      done(await encodeCanvas(video, video.videoWidth, video.videoHeight, Math.min(1, POSTER_MAX_DIMENSION / longest), 0.8));
    };
    video.onerror = () => done(null);
    setTimeout(() => done(null), 15000);
    video.src = url;
  });
}

/** Uploads a video and its poster frame. */
export async function uploadTestimonialVideo(
  file: File,
  onProgress: (pct: number) => void
): Promise<{ videoPath: string; videoPosterPath: string | null }> {
  const kind = videoType(file);
  if (!kind) throw new Error("Please use an MP4, WebM or MOV video.");
  if (file.size > TESTIMONIAL_MAX_VIDEO_BYTES) {
    throw new Error(
      `This video is ${(file.size / 1024 / 1024).toFixed(0)} MB; the limit is 50 MB. Compress it first (WhatsApp's own compression or a free tool like HandBrake works well).`
    );
  }

  const id = crypto.randomUUID();
  const videoPath = `testimonials/${id}.${kind.ext}`;
  const poster = await videoPosterFrame(file);
  await put(videoPath, file, kind.type, onProgress);

  let videoPosterPath: string | null = null;
  if (poster) {
    videoPosterPath = `testimonials/${id}.poster.webp`;
    await put(videoPosterPath, poster, "image/webp").catch(() => {
      videoPosterPath = null;
    });
  }
  return { videoPath, videoPosterPath };
}
