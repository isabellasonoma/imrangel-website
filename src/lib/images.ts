import type { ImageMetadata } from 'astro';

/**
 * Resolve an image in `src/assets/images` by filename.
 *
 * Every file is collected at build time, so a typo in a filename fails the
 * build with a named error instead of shipping a broken `<img>`. That matters
 * here: the previous site referenced `Images/soco3.jpg` while the file on disk
 * was `soco3.JPEG`, which worked on Windows and 404'd on any case-sensitive
 * host. That class of bug cannot survive this lookup.
 */
const modules = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/images/*.{jpg,jpeg,png,webp,avif}',
  { eager: true },
);

const byFilename = new Map<string, ImageMetadata>(
  Object.entries(modules).map(([path, mod]) => [
    path.split('/').pop()!,
    mod.default,
  ]),
);

export function image(filename: string): ImageMetadata {
  const found = byFilename.get(filename);
  if (!found) {
    const available = [...byFilename.keys()].sort().join(', ');
    throw new Error(
      `Image "${filename}" not found in src/assets/images.\nAvailable: ${available}`,
    );
  }
  return found;
}

/** A photograph paired with the alt text that describes it. */
export interface Photo {
  /** Filename inside `src/assets/images`. */
  file: string;
  /** What the photograph shows, for readers who cannot see it. */
  alt: string;
}

/** Resolve a `Photo` into the shape Astro's `<Image>` expects. */
export function resolve(photo: Photo): { src: ImageMetadata; alt: string } {
  return { src: image(photo.file), alt: photo.alt };
}
