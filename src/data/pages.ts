import type { Photo } from '../lib/images';
import {
  thesis,
  projects,
  autonomousSail,
  mountainSled,
  caveNav,
  wardrobe,
  patternYardage,
  karstr,
  type CaseStudy,
  type Project,
} from './projects';

/**
 * The portfolio as separate pages: a grid of tiles at /projects/, each opening
 * its own page at /projects/<id>/. The order here is the order of the tiles
 * and of the previous/next links. The write-ups themselves stay in projects.ts.
 */
interface Entry {
  id: string;
  title: string;
  /** Small label over the title on the tile. */
  kind?: string;
  summary: string;
  cover: Photo;
  /** Which part a cropped tile keeps, as CSS object-position. Default: center. */
  position?: string;
}

export type PortfolioPage = Entry &
  ({ type: 'thesis' } | { type: 'study'; study: CaseStudy } | { type: 'project'; project: Project });

const study = (item: CaseStudy, cover: Photo, position?: string): PortfolioPage => ({
  type: 'study',
  study: item,
  id: item.id,
  title: item.title,
  kind: item.context.split(' · ')[0],
  summary: item.summary[0],
  cover,
  position,
});

export const mainPages: readonly PortfolioPage[] = [
  {
    type: 'thesis',
    id: 'thesis',
    title: thesis.title,
    kind: 'Thesis',
    summary: thesis.summary,
    cover: thesis.cover,
  },
  study(autonomousSail, autonomousSail.figures![0], 'left'),
  study(mountainSled, mountainSled.lead!),
  study(caveNav, caveNav.figures![1]),
  study(wardrobe, {
    file: 'work-wardrobe-jacket.jpg',
    alt: 'A navy polka-dot jacket with a cream floral hem, cut out of its 3D scan.',
  }),
  study(patternYardage, patternYardage.lead!, '70% center'),
  study(karstr, karstr.figures![1]),
];

export const morePages: readonly PortfolioPage[] = projects.map((project) => ({
  type: 'project',
  project,
  id: project.id,
  title: project.title,
  summary: project.summary,
  cover: project.cover,
}));

export const allPages = [...mainPages, ...morePages];
