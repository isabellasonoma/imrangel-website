import type { Photo } from '../lib/images';
import { documents } from './site';

/**
 * Portfolio work, as data.
 *
 * The business case studies that used to sit below these have been removed
 * entirely, along with the pdf.js page-flip viewer that rendered their covers.
 * That viewer downloaded five full presentation PDFs on every page load and
 * crashed on load besides — it held a `dairy` entry pointing at an element id
 * that no longer existed in the markup.
 */

export interface Project {
  id: string;
  title: string;
  summary: string;
  /** Tools and methods, rendered as a list under the summary. */
  stack: readonly string[];
  cover: Photo;
}

/** A figure with an optional caption shown beneath it. */
export interface Figure extends Photo {
  caption?: string;
}

/** One step of a walkthrough: an image, a short name and a plain explanation. */
export interface ProcessStep extends Photo {
  title: string;
  text: string;
}

/**
 * A larger piece of work with its own write-up: paragraphs, headline numbers
 * and figures.
 */
export interface CaseStudy {
  id: string;
  title: string;
  /** What it is and when, e.g. "Personal research · June 2026". */
  context: string;
  /** One string per paragraph. */
  summary: readonly string[];
  /** Headline facts, rendered as a short list. */
  highlights: readonly string[];
  stack: readonly string[];
  /** Shown beside the text. Optional when the study shows a flow instead. */
  lead?: Figure;
  /** Shown in a grid beneath. */
  figures?: readonly Figure[];
  /** Screens in the order a user meets them, shown as numbered steps beneath. */
  flow?: readonly Figure[];
}

export interface Thesis {
  title: string;
  summary: string;
  stack: readonly string[];
  cover: Photo;
  downloadHref: string;
  figures: readonly Photo[];
}

export const thesis: Thesis = {
  title: "Optimizing Ethiopia's Cereal Crop Storage Infrastructure",
  summary:
    'My research integrated geospatial analysis, network science, and optimization ' +
    'models to propose efficient storage infrastructure locations, aiming to reduce ' +
    'postharvest cereal losses in Ethiopia. I worked extensively with Python to clean ' +
    'and model spatial data, and implemented mixed-integer programming to solve ' +
    'facility location problems under real-world constraints. I then extended this ' +
    'model with multi-objective considerations.',
  stack: ['Python', 'GeoPandas', 'Rasterio', 'NetworkX', 'Gurobi'],
  cover: {
    file: 'thesis-cover.jpg',
    alt: 'Woven baskets and storage containers stacked on market shelves, in black and white.',
  },
  downloadHref: documents.thesis,
  figures: [
    {
      file: 'thesis-figure-1.png',
      alt:
        'Map of Ethiopia showing the cleaned input data: farmland cells in green, ' +
        'the road network in grey, and existing storage sites marked in red.',
    },
    {
      file: 'thesis-figure-2.png',
      alt:
        'Map of Ethiopian farmland as a node graph, each 10 by 10 kilometre cell ' +
        'coloured by its dominant cereal crop — wheat, maize, barley, sorghum, ' +
        'millet, rice, or other.',
    },
    {
      file: 'thesis-figure-3.png',
      alt:
        'Baseline model output: farmland cells colour-coded by which of the 25 ' +
        'selected storage facilities serves them, on a 25 by 25 kilometre grid.',
    },
    {
      file: 'thesis-figure-4.png',
      alt:
        'Transport cost map radiating from one storage node, with the 150 closest ' +
        'farms in red, the next 300 in orange, and the next 600 in yellow across ' +
        'the blue road network.',
    },
  ],
};

export const projects: readonly Project[] = [
  {
    id: 'cordell-bank',
    title: 'Cordell Bank Marine Reserve',
    summary:
      'I volunteered as a data analyst in the Coastal Oceanography Group at the ' +
      'UC Davis Bodega Bay Marine Lab. I processed, cleaned, and visualized archival ' +
      'data for physical properties of the Cordell Bank Marine Reserve.',
    stack: ['Python', 'Time-series analysis', 'Data visualization'],
    cover: {
      file: 'project-cordell-bank.jpg',
      alt: 'Koi carp gliding just beneath the surface of a pond.',
    },
  },
  {
    id: 'hong-kong-ipo',
    title: 'Hong Kong IPO Research',
    summary:
      'I worked as a research assistant for the HKUST finance department and managed ' +
      'the Python analysis for the undergraduate research group. I used Eikon, ' +
      'Bloomberg, and the yfinance and Finnhub APIs to gather IPO data and analyze ' +
      'performance across the first three months after listing.',
    stack: ['Python', 'yfinance', 'Finnhub API', 'Bloomberg', 'Eikon'],
    cover: {
      file: 'project-hk-ipo.jpg',
      alt: 'Dense pastel-coloured high-rise apartment towers under a clear sky in Hong Kong.',
    },
  },
  {
    id: 'zillow-housing',
    title: 'Zillow Housing',
    summary:
      'Used several types of regressors to build a model predicting the log difference ' +
      'between a home’s actual selling price and its Zestimate, based on the ' +
      'characteristics that drive the accuracy of that estimate.',
    stack: ['Python', 'scikit-learn', 'Regression', 'Feature engineering'],
    cover: {
      file: 'project-zillow.jpg',
      alt: 'A white gabled suburban house behind a one-way street sign.',
    },
  },
  {
    id: 'vaccine-predictor',
    title: 'Vaccine Predictor',
    summary:
      'I built a machine learning model with a random forest regressor to predict who ' +
      'would receive the H1N1 and seasonal flu vaccines, using one-hot encoding and ' +
      'variable importance analysis. In the DrivenData competition it scored in the ' +
      'top 15% of entrants for accuracy.',
    stack: ['Python', 'Random forest', 'scikit-learn', 'DrivenData'],
    cover: {
      file: 'project-vaccine.jpg',
      alt: 'Large painted globe sculptures beside outdoor tables under campus trees.',
    },
  },
];

/** Products and design: personal and freelance work. */
export const karstr: CaseStudy = {
  id: 'karstr',
  title: 'Karstr',
  context: 'Chrome extension and web app · May 2026 – present',
  summary: [
    'Karstr is a Chrome extension and private web app for keeping things worth keeping: ' +
      'products, recipes, films, books, articles, places, YouTube videos with ' +
      'transcripts, knitting patterns. About 25 site-specific scrapers fill a clip card ' +
      'with structured fields — a recipe’s ingredients parsed into quantity, unit and ' +
      'item; a film’s director and cast — and the vault turns them into a moodboard, ' +
      'a meal and event calendar, a reader with highlights, and a notebook.',
    'I designed its identity, Kelp Forest, from public-domain natural-history plates. ' +
      'To get the figures off those plates I adapted the segmentation pipeline from my ' +
      'garment-scanning project: Grounded-SAM, prompted with each record’s own title, ' +
      'alongside SAM’s automatic masks, then eight derived forms — stickers, stamps, ' +
      'silhouettes, textures — that the app uses as buttons, badges and collage material.',
  ],
  highlights: [
    'Published on the Chrome Web Store; version 2.4.1 after 219 commits',
    'Self-hosted FastAPI and SQLite server with full-text search behind Google sign-in',
    'Phone capture through an installable web app, a bookmarklet and share sheets',
    'An MCP server with 13 read-only tools so AI assistants can search the vault',
    '964 figures cut from 117 plates, unattended',
  ],
  stack: ['JavaScript', 'Chrome MV3', 'Python', 'FastAPI', 'SQLite', 'SAM', 'GroundingDINO'],
  lead: {
    file: 'work-karstr-browse.jpg',
    alt:
      'The Karstr vault’s Browse page in the Kelp Forest identity: a collection tree ' +
      'down the left with counts per category, and a grid of saved records — two ' +
      'gravel bikes, Etsy curtains with prices, natural-history plates and film ' +
      'scans of the Sonoma Coast.',
    caption: 'The vault, in the Kelp Forest identity.',
  },
  figures: [
    {
      file: 'work-karstr-clip-card.jpg',
      alt:
        'The Karstr clip card open over an REI product page for a NEMO sleeping pad, with ' +
        'price, brand, category, image and 12 specifications — R-value, packed size, ' +
        'weight — filled in from the page.',
      caption: 'The clip card on a product page: 12 specifications captured in one click.',
    },
    {
      file: 'work-karstr-md-preview.jpg',
      alt:
        'A blog post captured as Markdown: the preview panel, under a malachite band, ' +
        'shows the article’s figure and text with its site and 2,139-word count, beside ' +
        'the clip card with site, category and description.',
      caption: 'An article captured as Markdown, previewed before it is kept.',
    },
    {
      file: 'work-karstr-annotator.jpg',
      alt:
        'A saved article with passages highlighted in pink and an Annotations panel ' +
        'open at the lower left listing 13 highlights and notes for the page.',
      caption: 'Back on a saved page: highlights painted in place, notes in the panel.',
    },
    {
      file: 'work-karstr-notes-board.jpg',
      alt:
        'A Karstr note in Board view: a collage of cut-out rocks, a starfish, seashells ' +
        'and quartz on a cream page, beside a Sources column listing the plates they came from.',
      caption: 'A notebook board, collaged from figures cut out of the vault’s plates.',
    },
    {
      file: 'work-karstr-notes-grid.jpg',
      alt:
        'A Karstr note titled “Caving Knots” in Grid view: cards for the water knot, ' +
        'double fisherman’s bend, prusik, clove hitch and figure-8 variations, each ' +
        'naming its source site, beside a Sources column searched for “knot”.',
      caption: 'A note in Grid view: a study sheet of knots gathered from four sites.',
    },
    {
      file: 'work-karstr-sam-board.jpg',
      alt:
        'A dark green board titled “Eight Ways Off a Plate”: 117 records, 964 ' +
        'entities kept, 164 named by title, and a pair of sandals cut out of a photograph.',
      caption: 'The segmentation run over the vault’s own images.',
    },
  ],
};

export const wardrobe: CaseStudy = {
  id: 'wardrobe-robot',
  title: 'Wardrobe Robot',
  context: 'Personal research · June 2026',
  summary: [
    'The first step toward a robot that can handle clothes is a digital wardrobe: ' +
      'every garment as a clean, textured 3D model. I scan my own clothes on a dress ' +
      'form with an iPhone’s LiDAR, and a pipeline cuts each garment away from the ' +
      'form, catalogues it, and shows it in a Three.js viewer.',
    'The cut is the hard part. A scan is one surface — shirt, dress form, neck post ' +
      'and stand fused together. Colour thresholds and hand-placed SAM points each ' +
      'worked on one garment at a time, and the click-based version still left the ' +
      'form showing inside two necklines. The pipeline now does it unattended, in the ' +
      'three steps below.',
    'The same Grounded-SAM step also cuts garments out of product photos, and later ' +
      'became the asset pipeline behind Karstr.',
  ],
  highlights: [
    'Five garments scanned, up to 346,000 faces and an 8K texture atlas each',
    'Fully automatic: no clicks, about five minutes per garment on a CPU',
    'No dress form left on any of three test garments',
    'The texture is never re-baked: every cut keeps the scan’s own fabric',
  ],
  stack: ['Python', 'PyTorch', 'SAM', 'GroundingDINO', 'Graph cut', 'trimesh', 'Three.js'],
  lead: {
    file: 'work-wardrobe-hero.jpg',
    alt:
      'Two renders of the same scan side by side. Left, a striped blue shirt on a ' +
      'beige dress form, with the form’s neck post above it and the stand’s legs ' +
      'below. Right, the shirt alone, its stripes intact and the form gone.',
    caption: 'Left, the scan as captured: shirt, form and stand in one mesh. Right, what the pipeline keeps.',
  },
};

/** The isolation pipeline, step by step, shown under the case study. */
export const wardrobeSteps: readonly ProcessStep[] = [
  {
    file: 'work-wardrobe-step-find.jpg',
    title: 'Find',
    text:
      'The scan is rendered from 12 angles: eight around it and four from above. In ' +
      'each, GroundingDINO finds the garment from one word, “shirt”, and SAM traces ' +
      'its outline, shown in amber.',
    alt:
      'A grid of twelve renders of the scanned shirt on its dress form: eight from ' +
      'angles around it and four from above. In each, the shirt is in full colour ' +
      'with an amber line traced along its outline, and the faded form and stand are ' +
      'around it.',
  },
  {
    file: 'work-wardrobe-step-see.png',
    title: 'See',
    text:
      'An outline only describes what is in front. So each face of the mesh counts ' +
      'only the views that can actually see it: deep blue for open panels most ' +
      'cameras see, pale for folds, sleeve sides and the inside of the collar.',
    alt:
      'The scan coloured by how many of the twelve views see each face: the shirt’s ' +
      'flat front panels and the form in deep blue-grey, folds, sleeve edges and the ' +
      'collar’s inner surface in pale sand and teal.',
  },
  {
    file: 'work-wardrobe-step-decide.png',
    title: 'Decide',
    text:
      'Each face votes with the views that see it, then the whole surface is labelled ' +
      'at once, so the cut follows the garment’s edge. Amber marks where that ' +
      'overruled the raw vote.',
    alt:
      'The scan with the shirt in green and the dress form, neck post and stand in a ' +
      'pale clay colour, a few amber specks along the shirt’s edges.',
  },
  {
    file: 'work-wardrobe-step-smooth.jpg',
    title: 'Smooth',
    text:
      'Deciding face by face leaves a staircase along the cut. Smoothing straightens ' +
      'that line and nothing else: red is the edge before, green after. Shown on the ' +
      'polka-dot jacket’s hem, where the cut was most jagged.',
    alt:
      'A close-up of the polka-dot jacket’s cream hem against the faded white dress ' +
      'form. A red line zig-zags tooth by tooth along the edge; a smooth green line ' +
      'runs along the fabric’s edge over it.',
  },
];

/** Scans shown in the 3D viewer under the Wardrobe Robot case study. */
export interface ScanStage {
  label: string;
  /** Site-relative path to a GLB under `public/`. */
  model: string;
}

export interface ScanSet {
  poster: Photo;
  caption: string;
  garments: readonly {
    id: string;
    label: string;
    note: string;
    stages: readonly ScanStage[];
  }[];
}

const scan = (name: string) => `/models/wardrobe/${name}.glb`;

export const wardrobeScans: ScanSet = {
  poster: {
    file: 'work-wardrobe-scan.jpg',
    alt: 'A LiDAR scan of a striped blue shirt on a beige dress form, with the form’s neck post and stand legs showing.',
  },
  caption:
    'Drag to turn, scroll or pinch to zoom. Switch between the scan and the isolated ' +
    'garment. Meshes are lightened to about a quarter of their faces for the web.',
  garments: [
    {
      id: 'blue',
      label: 'Striped shirt',
      note:
        'The test garment for every isolation method. The stripes survive the cut ' +
        'because UVs are untouched.',
      stages: [
        { label: 'Scan', model: scan('blueshirt-scan') },
        { label: 'Isolated', model: scan('blueshirt-isolated') },
      ],
    },
    {
      id: 'polka',
      label: 'Polka-dot jacket',
      note:
        'A patterned jacket colour cannot separate. Its bow was missed by half the ' +
        'views and kept by the vote.',
      stages: [
        { label: 'Scan', model: scan('polkajacket-scan') },
        { label: 'Isolated', model: scan('polkajacket-isolated') },
      ],
    },
    {
      id: 'green',
      label: 'Green shirt',
      note:
        'Turn it into the neckline: the dress form behind the open front is gone, ' +
        'cut away along with the neck post.',
      stages: [
        { label: 'Scan', model: scan('greenshirt-scan') },
        { label: 'Isolated', model: scan('greenshirt-isolated') },
      ],
    },
  ],
};

export const designProjects: readonly Project[] = [
];

/** Products and design: the board attendance app, with screenshots of invented data. */
export const sctTracker: CaseStudy = {
  id: 'sct-tracker',
  title: 'Board Attendance Tracker',
  context: 'Google Apps Script web app · Sonoma County Tourism · 2026',
  summary: [
    'Attendance for Sonoma County Tourism’s board and seven committees, rebuilt as one ' +
      'Apps Script web app over one Google Sheet. The same model runs on the server and ' +
      'in the page, so every dashboard updates the moment a box is ticked.',
  ],
  highlights: [
    'Rates count only meetings held while someone sat on that committee',
    'Records close after a grace period and reopen with a reason',
    'Screenshots use invented people and businesses',
  ],
  stack: ['Google Apps Script', 'Google Sheets API', 'JavaScript', 'Node'],
  flow: [
    {
      file: 'work-sct-home.jpg',
      alt:
        'The home screen: a dark hero announcing the next meeting, Governance, with its ' +
        'date, time and address and an Open meeting button, above a list of upcoming meetings.',
      caption: 'Home shows the next meeting.',
    },
    {
      file: 'work-sct-meeting.jpg',
      alt:
        'A Board of Directors meeting: date, time and address on the left, and on the ' +
        'right an attendance list of directors with checkboxes, most ticked, under a note ' +
        'that the record is closed and can be reopened to make a correction.',
      caption: 'Take attendance with one tick per person.',
    },
    {
      file: 'work-sct-people.jpg',
      alt:
        'The People dashboard: a search box and two filters above a grid of white tiles, ' +
        'one per member, each with a name, an invented business and a role, and one ' +
        'attendance bar per committee in teal, gold or burgundy.',
      caption: 'People: every member, one bar per committee.',
    },
    {
      file: 'work-sct-person.jpg',
      alt:
        'One member’s page: a dark hero with role, name, business, email and five ' +
        'committee chips, then a bar per committee with a square per meeting — gold ' +
        'for present, outlined for absent — and the count and rate at the end of each row.',
      caption: 'A member’s record, meeting by meeting.',
    },
  ],
};

/** Products and design: the sewing-pattern marker, with screenshots of real patterns. */
export const patternYardage: CaseStudy = {
  id: 'pattern-yardage',
  title: 'Pattern Yardage',
  context: 'Python web app · personal project · 2026',
  summary: [
    'A sewing pattern says how much fabric to buy, and the figure is usually generous. ' +
      'Pattern Yardage reads the pattern’s own PDF — a projector file, an A0 sheet or ' +
      'dozens of tiled print-at-home pages — and finds every piece, how many to cut and ' +
      'each size’s outline. It then lays every copy on one strip of fabric, the layout ' +
      'cutters call a marker, and searches for the shortest one.',
    'Grain is treated as a rule, not a preference: pieces only turn end for end unless ' +
      'one is wider than the fabric. Every layout is checked against the exact outlines ' +
      'for overlap, and the app says what it assumed — a seam allowance it could not ' +
      'read, a piece with no grainline, a file it refuses because the pages are pictures.',
  ],
  highlights: [
    'Joins tiled print-at-home pages by matching lines repeated across them',
    'Suggests a role for every line — cutting, fold, grain, tile border — with a reason, before anything is kept',
    'On one trouser pattern, shorter than the designer’s own lay plan in seven of nine sizes, by up to 0.28 yd',
  ],
  stack: ['Python', 'PyMuPDF', 'FastAPI', 'Simulated annealing', 'FFT placement'],
  lead: {
    file: 'work-yardage-marker.jpg',
    alt:
      'The Pattern Yardage app with a trouser pattern in size XL on 59-inch fabric: ' +
      'two fronts, two backs and two frill strips nested on a strip of fabric, above ' +
      'the result — 1½ yards to buy, 0.29 less than the pattern’s 1.74, 74% of the ' +
      'fabric used. Size, fabric width, seam allowance and search controls run down the left.',
    caption: 'A trouser marker in size XL: 1½ yards where the pattern asks for 1.74.',
  },
  figures: [
    {
      file: 'work-yardage-roles.jpg',
      alt:
        'The import preview for an apron’s print-at-home file: pages 2 to 8 joined into ' +
        'one 40 by 15 inch sheet, the cutting line in orange, the fold in purple, tile ' +
        'borders and alignment circles in blue and illustrations in pink, with page ' +
        'thumbnails on the left and the piece it gives on the right.',
      caption: 'Seven tiled pages joined into one sheet, each line given a role to check.',
    },
    {
      file: 'work-yardage-sizes.jpg',
      alt:
        'The cutting list — waist elastic, back, bottom frill and front with their printed ' +
        'cut counts — and a table of every size from XS to 5XL on 59-inch fabric comparing ' +
        'the pattern’s yardage with the optimised layout, the saving, the fabric used and ' +
        'the lower bound.',
      caption: 'Every size against the designer’s lay plan: shorter in seven, longer in the two largest.',
    },
  ],
};
