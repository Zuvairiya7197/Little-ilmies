import { deleteBlobByPathname } from "@/lib/storage";
import { testimonialThumbKey } from "@/lib/testimonials/assets";

interface TestimonialFiles {
  imagePaths: string[];
  videoPath: string | null;
  videoPosterPath: string | null;
}

/** Every stored file a testimonial uses, small copies included. */
export function testimonialFileKeys(files: TestimonialFiles): string[] {
  return [
    ...files.imagePaths.flatMap((key) => [key, testimonialThumbKey(key)]),
    files.videoPath,
    files.videoPosterPath,
  ].filter((key): key is string => Boolean(key));
}

/** Deletes the files `before` used that `after` no longer does. Best effort:
 * a leftover shows up as unused in Storage usage. */
export async function deleteDroppedTestimonialFiles(before: TestimonialFiles, after: TestimonialFiles | null) {
  const keep = new Set(after ? testimonialFileKeys(after) : []);
  await Promise.all(
    testimonialFileKeys(before)
      .filter((key) => !keep.has(key))
      .map((key) => deleteBlobByPathname(key).catch((error) => console.error(`Could not delete ${key}`, error)))
  );
}
