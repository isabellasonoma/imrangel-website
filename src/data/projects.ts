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

/** A model, library or service, and the job it does in the project. */
export interface Tool {
  name: string;
  /** One plain sentence: what it does here, not what it is in general. */
  role: string;
}

/** One thing the product does, named and explained in a sentence. */
export interface Feature {
  name: string;
  text: string;
  /** Optional link to where the feature is shown in detail. */
  href?: string;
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
  /** What it does, one named feature per entry. */
  features?: readonly Feature[];
  /** Headline facts, rendered as a short list. */
  highlights: readonly string[];
  /** Models and tools, each with the job it does here. */
  tools: readonly Tool[];
  /** A page with the whole story, linked under the summary. */
  more?: { href: string; label: string };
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
  features: [
    {
      name: 'Clip',
      text: 'One card on any page saves it as structured fields, from a computer or a phone.',
      href: '/karstr#clip',
    },
    {
      name: 'Keep',
      text: 'Every record gets its own page, and records link themselves with the reason shown.',
      href: '/karstr#records',
    },
    {
      name: 'Read',
      text: 'Saved pages, books and PDFs open in a reader with highlights, notes and a dictionary.',
      href: '/karstr#read',
    },
    {
      name: 'Plan',
      text: 'Recipes are parsed into ingredients and steps, and meals, films and books go on a calendar.',
      href: '/karstr#plan',
    },
    {
      name: 'Write',
      text: 'A notebook with three views: prose with citations, a collage board and a grid of cards.',
      href: '/karstr#notebook',
    },
    {
      name: 'Cut out',
      text: 'Segmentation models cut figures out of saved pictures to use in collages.',
      href: '/karstr#cutouts',
    },
  ],
  highlights: [
    'Published on the Chrome Web Store; version 2.4.1',
    'Self-hosted FastAPI and SQLite server with full-text search behind Google sign-in',
    'An MCP server with 13 read-only tools so AI assistants can search the vault',
    '964 figures cut from 117 plates, unattended',
  ],
  tools: [
    { name: 'SAM', role: 'Traces the outline of a figure from a click, or from a box it is given.' },
    { name: 'GroundingDINO', role: 'Finds what a record’s title names, so SAM knows where to look.' },
    { name: 'Defuddle', role: 'Turns an article into clean Markdown when it is clipped.' },
    { name: 'FastAPI + SQLite', role: 'The private server: records, search and every write.' },
    { name: 'Chrome MV3', role: 'The extension: site scrapers and the clip card.' },
  ],
  more: { href: '/karstr', label: 'Every feature, with screenshots' },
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
      file: 'work-karstr-notes-board.jpg',
      alt:
        'A Karstr note in Board view: a collage of cut-out rocks, a starfish, seashells ' +
        'and quartz on a cream page, beside a Sources column listing the plates they came from.',
      caption: 'A notebook board, collaged from figures cut out of the vault’s plates.',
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
  id: 'wardrobe-stickers',
  title: '3D Wardrobe Stickers',
  context: 'Personal research · June 2026',
  summary: [
    'The first step toward a robot that can handle clothes is a digital wardrobe: ' +
      'every garment as a clean, textured 3D model. I scan my own clothes on a dress ' +
      'form with an iPhone’s LiDAR, and a pipeline cuts each garment away from the ' +
      'form, catalogues it, and shows it in the browser as a 3D sticker you can pick up and turn.',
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
  features: [
    { name: 'Scan', text: 'A garment on a dress form, captured with an iPhone’s LiDAR as one textured mesh.' },
    { name: 'Isolate', text: 'The garment is cut away from the form and stand automatically, in the steps below.' },
    { name: 'View', text: 'Each cut garment can be turned and zoomed in the browser.' },
  ],
  tools: [
    { name: 'GroundingDINO', role: 'Finds the garment in each rendered view from one word, such as “shirt”.' },
    { name: 'SAM', role: 'Traces the garment’s outline inside the box GroundingDINO found.' },
    { name: 'Graph cut', role: 'Labels the whole surface at once, so the cut follows the garment’s edge.' },
    { name: 'trimesh', role: 'Cuts the mesh without touching its UVs, so the fabric texture survives.' },
    { name: 'PyTorch', role: 'Runs both models, on a CPU.' },
    { name: 'Three.js', role: 'Shows the cut jacket in 3D, and renders the turntable video that stands in for it until it is clicked.' },
  ],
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

/** One cut garment, shown turning beside a case study, and in 3D once clicked. */
export interface Sticker {
  /** Site-relative paths under `public/`. */
  model: string;
  video: string;
  poster: string;
  /** Describes the video, which carries the meaning until it is clicked. */
  alt: string;
  /** Names the live model for screen readers once it has replaced the video. */
  label: string;
}

/** Built by `scripts/make_turntable.py` from the isolated polka-dot jacket. */
export const wardrobeSticker: Sticker = {
  model: '/models/wardrobe/polkajacket-isolated.glb',
  video: '/models/wardrobe/polkajacket-isolated-turntable.webm',
  poster: '/models/wardrobe/polkajacket-isolated-turntable.jpg',
  alt:
    'A navy polka-dot jacket with a cream floral hem and a bow at the collar, cut out ' +
    'of its scan with no dress form inside, turning slowly: front, side, back and round again.',
  label: 'The polka-dot jacket in 3D. Drag to turn it, scroll or pinch to zoom.',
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
  features: [
    { name: 'Next meeting', text: 'Home opens on the next meeting, with its time and place.' },
    { name: 'Attendance', text: 'One tick per person. A record closes after a grace period and reopens only with a reason.' },
    { name: 'Fair rates', text: 'A rate counts only the meetings held while someone sat on that committee.' },
    { name: 'Member record', text: 'Every member’s attendance, meeting by meeting, for each committee they sit on.' },
  ],
  highlights: ['Screenshots use invented people and businesses'],
  tools: [
    { name: 'Google Apps Script', role: 'Hosts the web app and its server side, inside the organisation’s Google account.' },
    { name: 'Google Sheets API', role: 'One workbook is the database: people, committees, meetings and marks.' },
    { name: 'JavaScript', role: 'One attendance model runs on the server and in the page, so dashboards update instantly.' },
    { name: 'Node', role: 'Tests that shared model, and builds the demo with invented data.' },
  ],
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
      'each size’s outline. It then lays every copy on its fabric, the layout cutters ' +
      'call a marker, and searches for the shortest one. Each fabric is a photo, scaled ' +
      'from a ruler in the picture and saved with its price, so the result is what to ' +
      'buy and what it costs, and the layout goes to a projector at true scale.',
    'Grain is treated as a rule, not a preference: pieces only turn end for end unless ' +
      'one is wider than the fabric. Every layout is checked against the exact outlines ' +
      'for overlap, and the app says what it assumed — a seam allowance it could not ' +
      'read, a piece with no grainline, a file it refuses because the pages are pictures.',
  ],
  features: [
    { name: 'Import', text: 'Reads a projector file, an A0 sheet or tiled print-at-home pages, joined by the lines they repeat.' },
    { name: 'Check', text: 'Suggests a role for every line (cutting, fold, grain, tile border) with a reason, before anything is kept.' },
    { name: 'Cutting list', text: 'Every piece, how many to cut, and each size’s outline.' },
    { name: 'Fabrics', text: 'A photo of each fabric, scaled from a ruler in the picture, with the pieces cut from it.' },
    { name: 'Marker', text: 'Lays every copy on its fabric and searches for the shortest layout.' },
    { name: 'What to buy', text: 'Yardage and cost per fabric, rounded up to what the shop sells.' },
    { name: 'Project', text: 'The layout as a true-scale PDF, ready for a projector over the cutting table.' },
  ],
  highlights: [
    'On one trouser pattern, shorter than the designer’s own lay plan in seven of nine sizes, by up to 0.28 yd',
  ],
  tools: [
    { name: 'PyMuPDF', role: 'Reads the PDF’s vector lines, so outlines are exact rather than traced from pixels.' },
    { name: 'FFT placement', role: 'Finds where each piece fits without overlap, as low and as far left as it can go.' },
    { name: 'Simulated annealing', role: 'Searches the order and turns of the pieces for the shortest marker.' },
    { name: 'FastAPI', role: 'Serves the web app and the cached layouts.' },
  ],
  lead: {
    file: 'work-yardage-layout.jpg',
    alt:
      'The Pattern Yardage app laying out a top in size XS on two fabrics side by side: ' +
      'back yokes, front yokes, sleeves and ties nested on a 58-inch cream fabric, and the ' +
      'front ruffles, back ruffle and collars on a brown checkerboard. A panel on the left ' +
      'picks the fabric and seam allowance; the bar below gives the result — 3⅛ yards to ' +
      'buy, 2 of the cream and 1½ of the checkerboard, $63 in all.',
    caption: 'One top on two fabrics: 3⅛ yards to buy, $63, each fabric on its own width.',
  },
  figures: [
    {
      file: 'work-yardage-fabrics.jpg',
      alt:
        'The Fabrics card for a top cut from five fabrics — a cream, a gingham, a plaid, a ' +
        'pink block print and one with no picture yet — each with its swatch, width, price ' +
        'per yard and whether a ruler in its photo sets the scale, and the pieces cut from it ' +
        'outlined among the rest.',
      caption: 'Each fabric’s photo, width and price, and the pieces cut from it.',
    },
    {
      file: 'work-yardage-roles.jpg',
      alt:
        'The import preview for an apron’s print-at-home file: the tiled pages joined into ' +
        'one sheet, the cutting line in orange over the faint tile grid, page thumbnails ' +
        'with their suggested kind on the left, a legend counting each role along the top, ' +
        'and the piece it gives, with the reasons, on the right.',
      caption: 'Tiled pages joined into one sheet, each line given a role to check.',
    },
    {
      file: 'work-yardage-board.jpg',
      alt:
        'The Patterns page: every stored pattern as a card showing its fabrics cut to ' +
        'length, one under the next, with the pieces laid on them, all at the same scale — ' +
        'a top on cream and checkerboard, the same top on four fabrics, trousers, and aprons.',
      caption: 'Every pattern’s fabrics cut to length, all at one scale.',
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
