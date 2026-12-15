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

/**
 * A larger piece of work with its own write-up: paragraphs, headline numbers
 * and figures. Client work is described without client names, and its
 * figures are aggregate results or synthetic illustrations.
 */
export interface CaseStudy {
  id: string;
  title: string;
  /** Who it was for, and when, e.g. "ORCAS Project Controls · 2026". */
  context: string;
  /** One string per paragraph. */
  summary: readonly string[];
  /** Headline facts, rendered as a short list. */
  highlights: readonly string[];
  stack: readonly string[];
  /** Shown beside the text. */
  lead: Figure;
  /** Shown in a grid beneath. */
  figures?: readonly Figure[];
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

/**
 * Project-controls work at ORCAS. Clients and their schedules are
 * confidential: nothing here names a client or shows a client schedule.
 */
export const controlsWork: readonly CaseStudy[] = [
  {
    id: 'schedule-engine',
    title: 'Schedule Engine and Update Toolkit',
    context: 'ORCAS Project Controls · June – August 2026',
    summary: [
      'Construction schedules live in Primavera P6, and every two weeks each one is ' +
        'updated by hand from what project managers report. I built the software that ' +
        'does it in code: a Python library that reads, edits and writes P6 schedule ' +
        'files safely, a pipeline that turns PM sheets and the general contractor’s ' +
        'worksheet into the next update, and a local web app that shows what an update ' +
        'will do before anyone opens P6.',
      'At its centre is a critical-path engine I wrote from scratch that reproduces ' +
        'P6’s own dates. Drop in a schedule, type the dates a PM reported, and every ' +
        'downstream activity — the contract finish included — moves in about 60 ' +
        'milliseconds. A delay-analysis mode tests whether each impact really drives ' +
        'the finish by removing it and rescheduling.',
    ],
    highlights: [
      'At least 99% date agreement with P6, enforced in the test suite',
      'About 1,500 activities rescheduled in roughly 60 ms',
      'One returned PM sheet moved 650 activities — 557 of which nobody had typed a date against',
      'Round-trip-safe saves: every table a run did not touch is verified byte for byte',
      'Replaced seven incompatible hand-written file readers; ~26,000 lines and 200+ tests',
    ],
    stack: ['Python', 'FastAPI', 'JavaScript', 'Critical path method', 'openpyxl', 'pytest'],
    lead: {
      file: 'work-cpm-push.png',
      alt:
        'Gantt chart of nine activities. Procure valves slips twelve days, and every ' +
        'activity after it — delivery, two install levels, pressure test, insulation ' +
        'and turnover — moves twelve days later.',
      caption:
        'What the workbench answers, drawn on a synthetic network: one reported slip ' +
        'and every date it reaches.',
    },
  },
  {
    id: 'slip-risk',
    title: 'Slip Risk and Delay Propagation',
    context: 'ORCAS Project Controls · August – September 2026',
    summary: [
      'With six update cycles of a semiconductor fab program on file — about 70,000 ' +
        'activities each, across 102 companies — I asked what the history could ' +
        'predict. Using my scheduling engine as the oracle, I built Monte Carlo ' +
        'forecasting, a study of how delay travels from one activity to the next, and ' +
        'Gate Watch, a one-cycle-ahead forecast of which contract milestones will move.',
      'The delay study is a fixed-effects regression with two-way clustered errors: ' +
        'about half of a predecessor’s slip reaches its successor, much less across ' +
        'company lines or on finish-to-finish links. I kept the negative results ' +
        'too — there is no slip momentum, and ranking the gates does no better than ' +
        'chance — because a forecast a scheduler can trust has to say what it cannot do.',
      'A side experiment modelled one 1,444-activity schedule as a hypergraph with ' +
        'five planes of edges. It surfaced three miscoded activities nobody had been ' +
        'looking for.',
    ],
    highlights: [
      '212,633 forecast revisions and 92,265 logic links analysed',
      '10,000 full Monte Carlo scheduling iterations in five minutes',
      'Gate Watch beats both naive baselines out of sample',
      'Engine agreement with P6 of 99.4% and 98.3% on two projects',
    ],
    stack: [
      'Python',
      'pandas',
      'Fixed-effects regression',
      'Monte Carlo',
      'Logistic & ridge models',
      'HyperNetX',
    ],
    lead: {
      file: 'work-delay-transmission.png',
      alt:
        'Bar chart of the share of a predecessor’s slip that reaches its successor: ' +
        '0.76 within one company, 0.51 across companies, 0.60 on finish-to-start links, ' +
        '0.20 on finish-to-finish links, 0.53 over all links, and 0.00 in the placebo test.',
      caption: 'Aggregate results only; no client schedule is shown.',
    },
    figures: [
      {
        file: 'work-gate-watch.png',
        alt:
          'Bar chart of mean absolute error on contract gates: Gate Watch 10.7 days, ' +
          '“nothing moves” 11.6 days, “same as last cycle” 15.1 days.',
        caption: 'Gate Watch against the two forecasts a scheduler would otherwise use.',
      },
    ],
  },
  {
    id: 'echobuild',
    title: 'echobuild',
    context: 'ORCAS Project Controls · September 2026 · in progress',
    summary: [
      'Large capital projects — data centers, fabs, power plants, pharma — leave public ' +
        'traces long before they are announced: a power-grid interconnection request, ' +
        'an air permit, a tax-incentive filing, a contractor hiring field staff in a ' +
        'small town. Each source on its own is weak and lives in a different format. ' +
        'echobuild is an exploratory effort to bring them together in one place, ' +
        'resolved to the same counties and dates, so they can be read side by side.',
      'The centre of it so far is an atlas: seven sources on one self-drawn map of the ' +
        'US, filtered by project stage and by a timeline brush, with counties shaded by ' +
        'how many independent sources agree. It is a tool for looking, not yet a model — ' +
        'the scoring is still a set of stated priors with nothing fitted. What prompted ' +
        'it: one contractor posted 32 field openings in a Texas town of 6,000, 55 days ' +
        'before a large data-center campus was announced there.',
    ],
    highlights: [
      '50 public endpoints probed for what each actually returns; 34 usable',
      '68,210 mapped rows from seven sources: grid queues, planned generators, ' +
        'incentives, air permits, drug plants, hiring sites and news',
      'Every source is resolved to a county and dated twice — when it happened and ' +
        'when it was seen',
      'A Postgres/PostGIS ledger loads 786 raw files into 117,682 record versions in 47 s',
    ],
    stack: ['Python', 'PostgreSQL', 'PostGIS', 'Census geography', 'JavaScript', 'Data integration'],
    lead: {
      file: 'work-echobuild-atlas.jpg',
      alt:
        'The echobuild atlas: a map of the United States dense with coloured markers ' +
        'for hiring sites, grid-queue projects, planned generators, incentives and air ' +
        'permits over blue-shaded counties, with a layer panel on the left and a ' +
        'timeline of dated records from 2000 to the 2030s along the bottom.',
      caption:
        'The atlas: every source on one map, drawn locally from Census boundaries, ' +
        'with a timeline brush below.',
    },
    figures: [
      {
        file: 'work-echobuild-ranks.png',
        alt:
          'Slope chart. Ranked by raw job count, Phoenix is first and New York fifth; ' +
          'ranked by field roles per resident they fall to 122nd and 352nd, while ' +
          'Childress, Texas rises from 21st to 15th and Conesville, Ohio, population ' +
          '329, rises from unranked to 11th.',
        caption:
          'An early lesson from the hiring layer: counting postings finds head offices; ' +
          'field roles per resident finds construction sites.',
      },
    ],
  },
  {
    id: 'fin-print',
    title: 'Fin Print',
    context: 'ORCAS Project Controls · September 2026',
    summary: [
      'A recruiter’s question — “who has biotech project experience in North ' +
        'Carolina?” — cannot be answered by keyword search over free-text résumés. ' +
        'Fin Print mirrors our applicant system locally, reads every résumé (two-column ' +
        'PDFs, scans, Word files), builds a knowledge graph of employers, roles, ' +
        'projects, sectors and sites, and ranks applicants with the résumé line behind ' +
        'every point.',
      'Applicant data never leaves the laptop. Extraction runs on a local language ' +
        'model on an 8 GB GPU, in three schema-constrained passes, with a verifier ' +
        'that flags any value not found in the source text. Every lookup to a public ' +
        'register passes a privacy check that fails closed.',
    ],
    highlights: [
      '96% of jobs recovered against a hand-labelled gold set, against 2% for the built-in parser',
      'A 5.3-million-facility EPA register indexed locally rather than queried',
      'Scoring engine ported to Apps Script and checked against Python by diffing results',
      '~29,000 lines and about 240 tests',
    ],
    stack: ['Python', 'SQLite', 'Ollama', 'OCR', 'Knowledge graphs', 'Apps Script'],
    lead: {
      file: 'work-finprint-review.jpg',
      alt:
        'The Fin Print review page: a résumé on the left with employers, titles, ' +
        'dates and projects outlined in colour, and on the right a summary of project ' +
        'value, years by industry and seat, and a map of project sites.',
      caption:
        'The review page, shown with an invented applicant. Every extracted value is ' +
        'highlighted on the résumé it came from.',
    },
    figures: [
      {
        file: 'work-finprint-gold.png',
        alt:
          'Bar chart of jobs recovered against the gold set: hybrid rules plus local ' +
          'language model 96%, rule-only tagger 20%, the recruiting platform’s parser 2%.',
        caption: 'Three ways to read a résumé, scored on the same answer key.',
      },
    ],
  },
];

/** Smaller pieces of the same work, shown as cards. */
export const controlsProjects: readonly Project[] = [
  {
    id: 'industry-icons',
    title: 'Industry Icon System',
    summary:
      'One set of industry icons shared by Fin Print and echobuild. Each figure is cut ' +
      'from a public-domain natural-history plate and composed with Pillow into light ' +
      'and dark badges, line-work stamps and single-colour SVG glyphs, chosen over ' +
      'four review rounds.',
    stack: ['Python', 'Pillow', 'SVG', 'Design systems'],
    cover: {
      file: 'work-industry-icons.jpg',
      alt:
        'An options board titled “Industry icons, round 4”, with rows of candidate ' +
        'data-center and semiconductor badges, the picked option outlined in red.',
    },
  },
  {
    id: 'dev-dashboard',
    title: 'Workspace Dashboard',
    summary:
      'One local page for every repository I work in: branches, uncommitted work, ' +
      'commits and issue logs, plus what AI coding assistance and local models cost in ' +
      'tokens, GPU and minutes. It ships cross-repo issue tracking and git hooks that ' +
      'refuse any commit containing an applicant’s identity, checked by keyed hashes ' +
      'so the identities themselves are never logged.',
    stack: ['Python', 'Git', 'JavaScript', 'Privacy engineering'],
    cover: {
      file: 'project-dev-dashboard.jpg',
      alt: 'Sunlit arcade of carved stone columns and arches around a cloister garden.',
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
      'every garment as a clean, textured 3D model. I scanned my own clothes on a ' +
      'dress form with an iPhone’s LiDAR (Scaniverse) and with Luma AI’s video ' +
      'capture, and built the pipeline that cleans each scan, cuts the garment away ' +
      'from the form, catalogues it in SQLite, and shows it in a Three.js viewer.',
    'Cutting the garment away was the hard part, and I logged every attempt against ' +
      'one test garment, a striped blue shirt. Subtracting a scan of the bare form tore ' +
      'holes wherever fabric sat close to it. What worked was classifying each of the ' +
      'scan’s 304,429 mesh faces by the colour of its texture: 80% came back as shirt, ' +
      'and the form, its neck and its stand fell away. Faces are filtered but their UV ' +
      'coordinates are never touched, so the cut-out keeps its stripes with no re-baking.',
    'Colour only works when the garment stands apart from the form. For patterned ' +
      'pieces I segment in 2D and lift the result back to 3D: render the scan from the ' +
      'front and back, click a few points on the garment and the form, let SAM draw the ' +
      'mask, and keep every face whose centre falls inside it. The current version ' +
      'drops the clicks: GroundingDINO finds the garment in 12 renders, each face is ' +
      'judged only by the views that can see it, and a graph cut over the mesh turns ' +
      'their votes into one clean edge.',
    'A second track starts from product photos instead of a scanner. There a ' +
      'brown dress on a model with warm skin defeated colour thresholds entirely, and ' +
      'SAM prompted by points kept grabbing arms. Asking GroundingDINO for “dress” ' +
      'first, then handing SAM its box, fixed all six test images — and the same ' +
      'Grounded-SAM step later became Karstr’s asset pipeline.',
  ],
  highlights: [
    'Five garments scanned, up to 346,000 faces and an 8K texture atlas each',
    'Every isolation attempt logged with images: three approaches on scans, nine on product photos',
    'The shirt, cut by colour: 242,796 of 304,429 faces kept, stripes intact',
    'Grounded-SAM: clean masks on 6 of 6 test photos, then run on six more clipped garments',
    'Garments placed on an SMPL body, after shimming chumpy so its model files load on modern Python',
  ],
  stack: ['Python', 'PyTorch', 'SAM', 'GroundingDINO', 'trimesh', 'SMPL', 'SQLite', 'Three.js'],
  lead: {
    file: 'work-wardrobe-blueshirt.jpg',
    alt:
      'Four panels of a striped blue shirt. First, the LiDAR scan of the shirt on a ' +
      'beige dress form with its stand; second, the scan classified by colour, the ' +
      'shirt in green and the form’s neck, torso and stand legs in red; third, the ' +
      'cut-out shirt as plain grey geometry; fourth, the same cut-out with its ' +
      'diagonal blue stripes restored.',
    caption: 'The striped shirt from scan to cut-out: classify each face, drop the form, keep the texture.',
  },
  figures: [
    {
      file: 'work-wardrobe-dead-ends.jpg',
      alt:
        'A blue mesh of the shirt after subtracting a scan of the bare form: the ' +
        'neck post and stand legs remain, and a gap tears across the chest.',
      caption:
        'What came first: subtracting the bare form. It cannot tell fabric near the ' +
        'form from the form.',
    },
    {
      file: 'work-wardrobe-sam.jpg',
      alt:
        'Three panels of a scanned navy polka-dot jacket on a dress form. First, the ' +
        'front render with green dots clicked on the jacket and red dots on the form; ' +
        'second, the white SAM mask of the jacket on black; third, the scan tinted ' +
        'green where faces are kept and red on the form’s neck and torso.',
      caption: 'For a patterned jacket: a few clicks, a SAM mask, and a keep-or-drop test per face.',
    },
    {
      file: 'work-wardrobe-luma.jpg',
      alt:
        'The polka-dot jacket isolated from two captures side by side: the LiDAR scan ' +
        'cleanly green across the jacket, and the Luma AI mesh green with several red ' +
        'bands missed across the sleeves and back.',
      caption: 'Same garment, two capture methods. The LiDAR scan gave the cleaner cut.',
    },
    {
      file: 'work-wardrobe-photo-methods.png',
      alt:
        'Four silhouettes of the same product photo, garment in green and body in clay. ' +
        'Colour thresholding marks almost nothing as dress; SAM from one point spills ' +
        'onto the arms and legs; SAM with more points is close but loses the hem by the ' +
        'hands; Grounded-SAM, inside an amber detection box, gets the dress alone.',
      caption:
        'The photo track, four of the nine logged attempts. Drawn as silhouettes, because the ' +
        'source images are a retailer’s photographs of a model.',
    },
  ],
};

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
    'Isolated cuts are automatic: 12 rendered views, each masked by Grounded-SAM, a ' +
    'vote per mesh face, and a graph cut that keeps the edge clean. Drag to turn, ' +
    'scroll or pinch to zoom. Meshes are decimated to about a quarter of their faces ' +
    'for the web.',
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
    {
      id: 'huipil',
      label: 'Huipil, flat',
      note: 'An embroidered huipil laid flat on the floor: the first scan, before the dress form, and the one Phase 1 was judged on.',
      stages: [{ label: 'Flat-laid scan', model: scan('huipil-flat') }],
    },
  ],
};

export const designProjects: readonly Project[] = [
  {
    id: 'sct-tracker',
    title: 'Board Attendance Tracker',
    summary:
      'Attendance for Sonoma County Tourism’s board and committees, as one Google Apps ' +
      'Script web app over one Sheet. The same model file runs on the server and in the ' +
      'page, so dashboards update before the server confirms, and every read and write ' +
      'is a single batched call. Rates count only meetings held while someone was a ' +
      'member, so mid-year joiners are scored fairly.',
    stack: ['Apps Script', 'Google Sheets API', 'JavaScript', 'Node'],
    cover: {
      file: 'project-sct.jpg',
      alt: 'Harbor seals hauled out on a sandbar at a river mouth, one swimming in the foreground.',
    },
  },
];
