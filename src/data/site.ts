/**
 * Single source of truth for site-wide identity, navigation and metadata.
 *
 * The old site repeated the name, the nav list and the analytics snippet in
 * all four pages, so adding a page meant four edits and any typo silently
 * desynchronised one page from the rest.
 */

export interface NavLink {
  label: string;
  path: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export const site = {
  name: 'Isabella Maria Rangel',
  shortName: 'Isabella Rangel',
  tagline: 'Student, data analyst, and film photographer.',
  description:
    'Portfolio and photo journal of Isabella Maria Rangel — a USC senior studying ' +
    'International Business and Mathematics, working in geospatial analysis, ' +
    'optimization, and machine learning.',
  /** Google Analytics measurement ID. Set to `undefined` to disable tracking. */
  analyticsId: 'G-PWWCW9QCKJ',
  /** Used for the Open Graph locale and the <html lang> attribute. */
  locale: 'en',
} as const;

export const navigation: readonly NavLink[] = [
  { label: 'Home', path: '/' },
  { label: 'Portfolio', path: '/portfolio' },
  { label: 'Photo journal', path: '/journal' },
  { label: 'About', path: '/about' },
];

export const socials: readonly SocialLink[] = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/isabella-rangel/' },
  { label: 'GitHub', href: 'https://github.com/isabellasonoma' },
];

/**
 * Documents served from `public/documents/`.
 *
 * These files are not in the repository yet — drop them at these paths and the
 * links start working. See the README.
 */
export const documents = {
  resume: '/documents/Rangel_Resume.pdf',
  thesis: '/documents/Rangel_Thesis.pdf',
} as const;
