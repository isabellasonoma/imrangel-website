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
  /** The home page's one-sentence introduction. */
  headline: 'I am a student who loves the outdoors and is passionate about data.',
  description:
    'Portfolio and photo journal of Isabella Maria Rangel — a USC senior studying ' +
    'International Business and Mathematics, working in geospatial analysis, ' +
    'optimization, and machine learning.',
  /** Google Analytics measurement ID. Set to `undefined` to disable tracking. */
  analyticsId: 'G-PWWCW9QCKJ',
  /** Used for the Open Graph locale and the <html lang> attribute. */
  locale: 'en',
} as const;

/** The About page's paragraphs, one string each. */
export const about: readonly string[] = [
  `Isabella Rangel models complex systems: how they change over time, what drives them, and how to improve them. The work starts with a model of something complicated, tests it against real data, and finds out which parts matter.`,

  `Those questions lead to autonomy, where a machine has to work out where it is and decide what to do next with imperfect information. They also lead to computer vision and to 3D and geospatial problems, where the shape of a place or an object is part of the question.`,

  `Isabella graduated from USC with a degree in International Business and Mathematics. Mathematics provides the tools for modeling, and business keeps the focus on what a better process is worth in practice.`,

  `Free time is spent outdoors, climbing, sailing, cycling and kayaking, usually with a film camera.`,
];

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
