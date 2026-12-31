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
  tagline: 'Complex systems, autonomy, and film photography.',
  /** The home page's one-sentence introduction. */
  headline: 'Some of my interests: math, autonomy, computer vision, networks, physical simulations',
  description:
    'Portfolio and photo journal of Isabella Maria Rangel',
  /** Google Analytics measurement ID. Set to `undefined` to disable tracking. */
  analyticsId: 'G-PWWCW9QCKJ',
  /** Used for the Open Graph locale and the <html lang> attribute. */
  locale: 'en',
} as const;

/** The About page's paragraphs, one string each. */
export const about: readonly string[] = [
  `I’m interested in modeling complex systems. I like to understand how entities interact with each other in a network structure.`,

  `This led me to autonomy, where a system has to make decisions with imperfect information. I’m also drawn to computer vision and to 3D and geospatial problems, where the shape of a place or an object is part of the problem.`,

  `I graduated from the World Bachelor in Business program, where I studied international business at USC, HKUST and Bocconi. I also earned a degree in Mathematics from USC. Mathematics gave me the tools for modeling, and business keeps me asking what a better process is worth in practice.`,

  `I spend most of my free time outdoors: climbing, caving, and cycling. On a rainy day, I’ll be sewing or reading!`,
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
