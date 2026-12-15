/**
 * Build a site-root-relative URL that respects the configured `base`.
 *
 * The site deploys to a sub-path on GitHub Pages, so a bare `/about` would
 * resolve to the wrong place. Everything that writes an href goes through here
 * rather than hardcoding the prefix, so changing `base` in astro.config.mjs is
 * genuinely a one-line change.
 */
export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}` || '/';
}

/** True when `current` is the page (or a child of the section) at `path`. */
export function isCurrent(current: string, path: string): boolean {
  const normalise = (value: string) =>
    value.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/$/, '') || '/';
  return normalise(current) === normalise(url(path));
}
