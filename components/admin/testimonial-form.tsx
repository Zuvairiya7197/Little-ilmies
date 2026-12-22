"use client";

/* eslint-disable @next/next/no-img-element -- admin previews of local
   object URLs and storage files; next/image can't optimize either. */

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Film,
  Heart,
  ImagePlus,
  Loader2,
  Mail,
  MessageCircle,
  ShieldAlert,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { removeUnattachedUpload } from "@/lib/admin/direct-upload";
import { uploadTestimonialImage, uploadTestimonialVideo } from "@/lib/admin/upload-testimonial-media";
import { TESTIMONIAL_MAX_IMAGES } from "@/lib/testimonials/assets";

type Source = "AMAZON" | "GIFTED" | "WHATSAPP" | "CUSTOMER";

export interface TestimonialFormValues {
  id?: string;
  source: Source;
  authorName: string;
  authorDetail: string;
  rating: number;
  title: string;
  body: string;
  sourceUrl: string;
  productId: string;
  givenAt: string; // yyyy-mm-dd
  youtubeUrl: string;
  isPublished: boolean;
  featured: boolean;
  sortOrder: number;
  images: { key: string; preview: string }[];
  video: { key: string; posterKey: string | null; preview: string | null } | null;
}

const sources: { value: Source; label: string; hint: string; icon: typeof Star }[] = [
  { value: "WHATSAPP", label: "WhatsApp message", hint: "A chat screenshot, voice note or video a parent sent", icon: MessageCircle },
  { value: "AMAZON", label: "Amazon review", hint: "Copy the review and its stars, and paste its link", icon: ShoppingBag },
  { value: "GIFTED", label: "Gifted copy", hint: "A parent you gave a free copy to (shown with a disclosure)", icon: Heart },
  { value: "CUSTOMER", label: "Other message", hint: "Email, Instagram DM, a note in person…", icon: Mail },
];

function Field({ label, optional, hint, children }: { label: string; optional?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <label className="mt-4 block">
      <span className="mb-1.5 block text-sm font-semibold text-ink-600">
        {label} {optional && <span className="font-normal text-ink-300">(optional)</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  );
}

export function TestimonialForm({
  initial,
  products,
}: {
  initial: TestimonialFormValues;
  products: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [uploadingImages, setUploadingImages] = useState(0);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Files uploaded in this visit and not saved yet, removed again if dropped.
  const freshUploads = useRef(new Set<string>());
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof TestimonialFormValues>(key: K, value: TestimonialFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const busy = uploadingImages > 0 || videoProgress !== null || saving || deleting;

  function dropUpload(key: string | null | undefined) {
    if (key && freshUploads.current.has(key)) {
      freshUploads.current.delete(key);
      void removeUnattachedUpload(key);
      // The photo's small copy, if it has one.
      if (key.endsWith(".webp") && !key.endsWith(".poster.webp")) void removeUnattachedUpload(key.replace(/\.webp$/, ".thumb.webp"));
    }
  }

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = TESTIMONIAL_MAX_IMAGES - values.images.length;
    const chosen = Array.from(files).slice(0, room);
    if (files.length > room) setError(`At most ${TESTIMONIAL_MAX_IMAGES} photos; only the first ${room} were added.`);
    setUploadingImages((n) => n + chosen.length);
    await Promise.all(
      chosen.map(async (file) => {
        try {
          const key = await uploadTestimonialImage(file);
          freshUploads.current.add(key);
          setValues((current) => ({ ...current, images: [...current.images, { key, preview: URL.createObjectURL(file) }] }));
        } catch (err) {
          setError(err instanceof Error ? err.message : `Could not upload ${file.name}.`);
        } finally {
          setUploadingImages((n) => n - 1);
        }
      })
    );
  }

  async function addVideo(file: File | undefined) {
    if (!file) return;
    setError(null);
    setVideoProgress(0);
    try {
      const { videoPath, videoPosterPath } = await uploadTestimonialVideo(file, setVideoProgress);
      freshUploads.current.add(videoPath);
      if (videoPosterPath) freshUploads.current.add(videoPosterPath);
      // Replacing an unsaved upload: remove the old one.
      dropUpload(values.video?.key);
      dropUpload(values.video?.posterKey);
      setValues((current) => ({
        ...current,
        youtubeUrl: "",
        video: { key: videoPath, posterKey: videoPosterPath, preview: URL.createObjectURL(file) },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the video.");
    } finally {
      setVideoProgress(null);
      if (videoInput.current) videoInput.current.value = "";
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(values.id ? `/api/admin/testimonials/${values.id}` : "/api/admin/testimonials", {
        method: values.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: values.source,
          authorName: values.authorName,
          authorDetail: values.authorDetail,
          rating: values.rating,
          title: values.title,
          body: values.body,
          sourceUrl: values.sourceUrl,
          productId: values.productId,
          givenAt: values.givenAt || undefined,
          youtubeUrl: values.video ? "" : values.youtubeUrl,
          isPublished: values.isPublished,
          featured: values.featured,
          sortOrder: values.sortOrder,
          imagePaths: values.images.map((image) => image.key),
          videoPath: values.video?.key ?? null,
          videoPosterPath: values.video?.posterKey ?? null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the testimonial.");
        return;
      }
      freshUploads.current.clear();
      router.push("/admin/testimonials");
      router.refresh();
    } catch {
      setError("Could not save the testimonial. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!values.id || !window.confirm("Delete this testimonial and its photos and video? This can't be undone.")) return;
    setDeleting(true);
    setError(null);
    const res = await fetch(`/api/admin/testimonials/${values.id}`, { method: "DELETE" });
    if (!res.ok) {
      setDeleting(false);
      setError("Could not delete the testimonial.");
      return;
    }
    router.push("/admin/testimonials");
    router.refresh();
  }

  const isAmazon = values.source === "AMAZON";

  return (
    <form onSubmit={onSubmit} className="grid max-w-5xl gap-5 lg:grid-cols-[1fr_22rem]" noValidate>
      <div className="card-surface p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink-600">Where is it from?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {sources.map(({ value, label, hint, icon: Icon }) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl p-3 ring-2 transition-colors has-[:focus-visible]:ring-ink-300",
                  values.source === value ? "bg-ink-50 ring-ink-400" : "bg-cream-50 ring-transparent hover:bg-cream-200"
                )}
              >
                <input type="radio" name="source" value={value} checked={values.source === value} onChange={() => set("source", value)} className="sr-only" />
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
                <span>
                  <span className="block text-sm font-bold text-ink-700">{label}</span>
                  <span className="block text-xs text-ink-400">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Parent's name to show" hint="First name, or e.g. “Umm Yusuf”. Ask before using a full name.">
            <input value={values.authorName} onChange={(e) => set("authorName", e.target.value)} maxLength={40} className="admin-input" />
          </Field>
          <Field label="About them" optional hint="e.g. Mum of 3 · Dubai">
            <input value={values.authorDetail} onChange={(e) => set("authorDetail", e.target.value)} maxLength={60} className="admin-input" />
          </Field>
        </div>

        <fieldset className="mt-4">
          <legend className="mb-1.5 text-sm font-semibold text-ink-600">
            Star rating {!isAmazon && <span className="font-normal text-ink-300">(only if the parent gave one)</span>}
          </legend>
          <div className="flex flex-wrap items-center">
            {[1, 2, 3, 4, 5].map((stars) => (
              <label key={stars} className="tap-target flex cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink-300">
                <input type="radio" name="rating" checked={values.rating === stars} onChange={() => set("rating", stars)} className="sr-only" />
                <Star className={cn("h-7 w-7", stars <= values.rating ? "fill-gold-400 text-gold-400" : "fill-ink-100 text-ink-100")} aria-hidden="true" />
                <span className="sr-only">{stars} {stars === 1 ? "star" : "stars"}</span>
              </label>
            ))}
            {values.rating > 0 && !isAmazon && (
              <button type="button" onClick={() => set("rating", 0)} className="ml-2 text-xs font-semibold text-ink-400 hover:underline">
                No stars
              </button>
            )}
          </div>
        </fieldset>

        <Field label="Headline" optional>
          <input value={values.title} onChange={(e) => set("title", e.target.value)} maxLength={80} className="admin-input" />
        </Field>
        <Field
          label="What they said"
          optional={values.images.length > 0 || Boolean(values.video) || Boolean(values.youtubeUrl)}
          hint="Their exact words. Typing out a screenshot's text helps people who can't read the image."
        >
          <textarea value={values.body} onChange={(e) => set("body", e.target.value)} rows={6} maxLength={3000} className="admin-input py-3" />
        </Field>

        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field label="Book it's about" optional>
            <select value={values.productId} onChange={(e) => set("productId", e.target.value)} className="admin-input">
              <option value="">Not about one book</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.title}</option>
              ))}
            </select>
          </Field>
          <Field label="Date they wrote it">
            <input type="date" value={values.givenAt} onChange={(e) => set("givenAt", e.target.value)} className="admin-input" />
          </Field>
        </div>

        <Field
          label={isAmazon ? "Link to the Amazon review" : "Link to the original"}
          optional
          hint={isAmazon ? "On Amazon, open the review, tap its title and copy the address. Visitors can check it's real." : "e.g. an Instagram post. Leave empty for private chats."}
        >
          <input value={values.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="https://" className="admin-input" />
        </Field>
      </div>

      <div className="flex flex-col gap-5">
        <div className="card-surface p-5">
          <h2 className="text-sm font-semibold text-ink-600">Photos & screenshots</h2>
          <p className="mt-0.5 text-xs text-ink-400">Up to {TESTIMONIAL_MAX_IMAGES}. Compressed in your browser before upload.</p>
          <p className="mt-2 flex items-start gap-1.5 rounded-xl bg-gold-50 px-3 py-2 text-xs text-gold-700">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Ask the parent first, and crop or blur their phone number, profile photo and any children&apos;s faces before uploading.
          </p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {values.images.map((image) => (
              <li key={image.key} className="relative aspect-square overflow-hidden rounded-xl bg-cream-200">
                <img src={image.preview} alt="" className="h-full w-full object-cover object-top" />
                <button
                  type="button"
                  onClick={() => {
                    dropUpload(image.key);
                    set("images", values.images.filter((i) => i.key !== image.key));
                  }}
                  className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-ink-900/70 text-cream-50"
                  aria-label="Remove photo"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
            {values.images.length < TESTIMONIAL_MAX_IMAGES && (
              <li>
                <button
                  type="button"
                  onClick={() => imageInput.current?.click()}
                  disabled={uploadingImages > 0}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-ink-200 text-xs font-semibold text-ink-400 hover:border-ink-300 hover:text-ink-600"
                >
                  {uploadingImages > 0 ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <ImagePlus className="h-5 w-5" aria-hidden="true" />}
                  {uploadingImages > 0 ? "Uploading…" : "Add"}
                </button>
              </li>
            )}
          </ul>
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            hidden
            onChange={(e) => {
              void addImages(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="card-surface p-5">
          <h2 className="text-sm font-semibold text-ink-600">Video</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            Upload one (MP4/MOV, up to 50 MB; under 15 MB is best) or paste a YouTube link. It only loads when a visitor taps play.
          </p>
          {values.video ? (
            <div className="relative mt-3 overflow-hidden rounded-xl bg-ink-800">
              {values.video.preview ? (
                <video src={values.video.preview} controls playsInline preload="metadata" className="max-h-72 w-full" />
              ) : (
                <p className="p-6 text-center text-xs text-cream-100">Video uploaded</p>
              )}
              <button
                type="button"
                onClick={() => {
                  dropUpload(values.video?.key);
                  dropUpload(values.video?.posterKey);
                  set("video", null);
                }}
                className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-ink-900/70 px-2.5 py-1 text-xs font-semibold text-cream-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => videoInput.current?.click()}
                disabled={videoProgress !== null}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 py-5 text-sm font-semibold text-ink-400 hover:border-ink-300 hover:text-ink-600"
              >
                {videoProgress !== null ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Uploading… {Math.round(videoProgress)}%
                  </>
                ) : (
                  <>
                    <Film className="h-4 w-4" aria-hidden="true" />
                    Upload video
                  </>
                )}
              </button>
              {videoProgress !== null && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="h-full rounded-full bg-sage-500 transition-[width]" style={{ width: `${videoProgress}%` }} />
                </div>
              )}
              <Field label="…or YouTube link" optional>
                <input
                  value={values.youtubeUrl}
                  onChange={(e) => set("youtubeUrl", e.target.value)}
                  placeholder="https://youtube.com/shorts/…"
                  className="admin-input"
                />
              </Field>
            </>
          )}
          <input ref={videoInput} type="file" accept="video/mp4,video/webm,video/quicktime,.mov,.m4v" hidden onChange={(e) => void addVideo(e.target.files?.[0])} />
        </div>

        <div className="card-surface p-5">
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={values.isPublished} onChange={(e) => set("isPublished", e.target.checked)} className="mt-1 h-4 w-4 accent-ink-500" />
            <span className="text-sm">
              <span className="font-semibold text-ink-700">Published</span>
              <span className="block text-xs text-ink-400">Shown on the Reviews page (and the book&apos;s page if one is chosen).</span>
            </span>
          </label>
          <label className="mt-3 flex items-start gap-3">
            <input type="checkbox" checked={values.featured} onChange={(e) => set("featured", e.target.checked)} className="mt-1 h-4 w-4 accent-ink-500" />
            <span className="text-sm">
              <span className="font-semibold text-ink-700">Show on homepage</span>
              <span className="block text-xs text-ink-400">Up to 9 are shown there; ones with video come first.</span>
            </span>
          </label>
          <Field label="Order" hint="Lower numbers show first. Leave at 0 to sort by date.">
            <input type="number" value={values.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} className="admin-input" />
          </Field>
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-gold-50 px-3 py-2 text-sm text-gold-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : values.id ? "Save changes" : "Publish testimonial"}
          </button>
          {values.id && (
            <button type="button" onClick={onDelete} disabled={busy} className="text-sm font-semibold text-gold-700 hover:underline disabled:opacity-60">
              {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
