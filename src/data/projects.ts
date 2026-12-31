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
  /** Short name, shown above the caption when the figures are steps. */
  title?: string;
  caption?: string;
  /** Which part a cropped thumbnail keeps, as CSS object-position. Default: top left. */
  position?: string;
}

/** A model, library or service, and the job it does in the project. */
export interface Tool {
  name: string;
  /** One plain sentence: what it does here, not what it is in general. Leave
   *  out to show the name alone, as a bubble. */
  role?: string;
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
  /** Headline facts. Shown only on the tide-pool page, as shell pores. */
  highlights: readonly string[];
  /** Models and tools, each with the job it does here. */
  tools: readonly Tool[];
  /** Shown beside the text. */
  lead?: Figure;
  /** Shown in a grid beneath. */
  figures?: readonly Figure[];
  /** Heading over the figures, e.g. "How it works". */
  figuresTitle?: string;
  /** Number the figures as the steps of a flow. */
  numbered?: boolean;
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
      file: 'thesis-figure-4.png',
      alt:
        'Transport cost map radiating from one storage node, with the 150 closest ' +
        'farms in red, the next 300 in orange, and the next 600 in yellow across ' +
        'the blue road network.',
    },
    {
      file: 'thesis-figure-3.png',
      alt:
        'Baseline model output: farmland cells colour-coded by which of the 25 ' +
        'selected storage facilities serves them, on a 25 by 25 kilometre grid.',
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

/** Projects: personal and freelance work. */
export const karstr: CaseStudy = {
  id: 'karstr',
  title: 'Karstr',
  context: 'Chrome extension and web app · May 2026 – present',
  summary: [
    'Karstr is my Chrome extension and private vault for saving what pages say. Any ' +
      'picture in it can become collage material: click a figure and SAM traces its ' +
      'outline in under a second, on my own machine.',
    'The vault’s natural-history plates were cut the same way, unattended: GroundingDINO ' +
      'found what each record’s title names, SAM traced it, and the figures became the ' +
      'app’s visual identity and the pieces of its collage boards.',
  ],
  highlights: [
    'One click, one outline: under a second per click on a CPU',
    '964 figures cut from 117 plates, unattended',
    'Runs locally: no picture is sent to an AI service',
  ],
  tools: [{ name: 'SAM' }, { name: 'GroundingDINO' }, { name: 'PyTorch' }],
  lead: {
    file: 'work-karstr-anemones.jpg',
    alt:
      'The Cut out sheet over Saville-Kent’s 1893 plate of Great Barrier Reef anemones, ' +
      'packed edge to edge with corals, anemones and urchins: one click on a round green ' +
      'anemone, and a gold outline runs round it alone while the rest of the plate dims; ' +
      'the status reads “Outline found (290 ms)”.',
    caption: 'One click picks one anemone out of a packed plate, in 290 ms.',
  },
  figures: [
    {
      file: 'work-karstr-poster.jpg',
      alt:
        'A tall poster on deep teal: the round brown-and-cream emblem of the NSS Western ' +
        'Regional 2026, Tecopa, CA, above the words Charity Auction, framed by cut-out ' +
        'dark cave rock, crystal clusters along the top, a hanging fruit bat, mineral ' +
        'specimens and shells, and flocks of small bats circling the emblem.',
      title: 'Auction poster',
      position: 'center',
      caption: 'A charity-auction poster, composed from cut-outs.',
    },
    {
      file: 'work-karstr-board-collage.jpg',
      alt:
        'A collage on a cream page: a cut-out sea stack of dark blue-grey rock in front of ' +
        'a cross-hatched texture framed in torn dark rock, with a starfish, a pink sea ' +
        'anemone, a cluster of smoky quartz, coiled shells and three small ammonites around it.',
      title: 'Notebook board',
      caption: 'A page in the notebook, collaged from the plates’ cut-outs.',
    },
    {
      file: 'work-karstr-evren.jpg',
      alt:
        'A square gig poster on bright aqua: “Goofy E, DJ debut”, surrounded by ' +
        'cut-outs from the plates: a sun made of ' +
        'tree rings and pink rays, reef fish, a bird-skull creature in green fronds and ' +
        'blue flowers over a piano, a flying car with a horn, a butterfly on a harp, a ' +
        'crab, a squid, and a border of corals and anemones.',
      title: 'Gig poster',
      position: 'center',
      caption: 'A DJ debut poster for Goofy E, from the same cut-outs.',
    },
  ],
  figuresTitle: 'Made from the cut-outs',
};

export const wardrobe: CaseStudy = {
  id: 'wardrobe-stickers',
  title: '3D Wardrobe Stickers',
  context: 'Personal research · June 2026',
  summary: [
    'A digital wardrobe, as a first step toward a robot that handles clothes. I scan ' +
      'my clothes on a dress form with an iPhone’s LiDAR, and a pipeline cuts each ' +
      'garment away from the form into a 3D sticker you can turn in the browser.',
    'The cut is the hard part: a scan is one surface, garment and form fused ' +
      'together. The steps below show how it is made, unattended.',
  ],
  highlights: [
    'Five garments scanned, up to 346,000 faces and an 8K texture atlas each',
    'Fully automatic: no clicks, about five minutes per garment on a CPU',
    'No dress form left on any of three test garments',
    'The texture is never re-baked: every cut keeps the scan’s own fabric',
  ],
  tools: [
    { name: 'GroundingDINO' },
    { name: 'SAM' },
    { name: 'Graph cut' },
    { name: 'trimesh' },
    { name: 'PyTorch' },
    { name: 'Three.js' },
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
      'cameras see, pale for folds, sleeve sides and the inside of the collar. Each ' +
      'face then votes with those views, and the whole surface is labelled at once, ' +
      'so the cut follows the garment’s edge.',
    alt:
      'The scan coloured by how many of the twelve views see each face: the shirt’s ' +
      'flat front panels and the form in deep blue-grey, folds, sleeve edges and the ' +
      'collar’s inner surface in pale sand and teal.',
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

/** Projects: the board attendance app, with screenshots of invented data. */
export const sctTracker: CaseStudy = {
  id: 'sct-tracker',
  title: 'Board Attendance Tracker',
  context: 'Google Apps Script web app · Sonoma County Tourism · 2026',
  summary: [
    'Attendance for Sonoma County Tourism’s board and seven committees: one Apps Script ' +
      'web app over one Google Sheet. Dashboards update the moment a box is ticked, and ' +
      'a rate counts only the meetings held while someone sat on that committee. ' +
      'The screenshots use invented people and businesses.',
  ],
  highlights: [],
  tools: [
    { name: 'Google Apps Script' },
    { name: 'Google Sheets API' },
    { name: 'JavaScript' },
    { name: 'Node' },
  ],
  lead: {
    file: 'work-sct-home.jpg',
    alt:
      'The home screen: a dark banner announcing the next meeting, Governance, with its ' +
      'date, time and address and an Open meeting button, above a list of upcoming meetings.',
    caption: 'Home leads with the next meeting.',
  },
  figures: [
    {
      file: 'work-sct-meeting.jpg',
      alt:
        'A Board of Directors meeting: date, time and address on the left, and on the ' +
        'right an attendance list of directors with checkboxes, most ticked, under a note ' +
        'that the record is closed and can be reopened to make a correction.',
      title: 'Take attendance',
      caption: 'One tick per person; a closed record reopens only for a correction.',
    },
    {
      file: 'work-sct-people.jpg',
      alt:
        'The People dashboard: a search box and two filters above a grid of white tiles, ' +
        'one per member, each with a name, an invented business and a role, and one ' +
        'attendance bar per committee in teal, gold or burgundy.',
      title: 'See everyone',
      caption: 'Every member at a glance, one bar per committee.',
    },
    {
      file: 'work-sct-person.jpg',
      alt:
        'One member’s page: a dark banner with role, name, business, email and five ' +
        'committee chips, then a bar per committee with a square per meeting, gold ' +
        'for present and outlined for absent, and the count and rate at the end of each row.',
      title: 'Follow one member',
      caption: 'A member’s record, meeting by meeting: gold for present.',
    },
  ],
  figuresTitle: 'How it works',
  numbered: true,
};

/** Projects: the sewing-pattern marker, with screenshots of real patterns. */
export const patternYardage: CaseStudy = {
  id: 'pattern-yardage',
  title: 'Pattern Yardage',
  context: 'Python web app · personal project · 2026',
  summary: [
    'A sewing pattern’s fabric estimate is usually generous. Pattern Yardage reads the ' +
      'pattern’s own PDF, finds every piece and how many to cut, then searches for the ' +
      'shortest layout on each fabric.',
    'Each fabric is a photo with its price, so the result is what to buy and what it ' +
      'costs, and the layout goes to a projector at true scale.',
  ],
  highlights: [
    'On one trouser pattern, shorter than the designer’s own lay plan in seven of nine sizes, by up to 0.28 yd',
  ],
  tools: [
    { name: 'PyMuPDF' },
    { name: 'FFT placement' },
    { name: 'Simulated annealing' },
    { name: 'FastAPI' },
  ],
  lead: {
    file: 'work-yardage-layout.jpg',
    alt:
      'The Pattern Yardage app laying out a trouser pattern in size XS on a 58-inch white ' +
      'fabric: two fronts, two backs and two bottom frills nested between the selvages, ' +
      'with a yard ruler down the side marking the cut at 1½ yards. A panel on the left ' +
      'picks the size, fabric and seam allowance; the bar below gives the result: 1½ ' +
      'yards to buy, 1.41 yards exact, $27, using 64% of the fabric.',
    caption: 'Trousers on one fabric: 1½ yards to buy, $27.',
  },
  figures: [
    {
      file: 'work-yardage-roles.jpg',
      alt:
        'Two pages of a trouser pattern as the app reads them: each piece drawn as a ' +
        'stack of orange cutting lines, one per size, filled in tan, with a green ' +
        'grainline down its middle. Page one holds a trouser leg, a long waistband strip ' +
        'and the size key; page two holds the other leg and a frill strip.',
      title: 'Read the pattern',
      caption: 'Every size’s cutting line, read from the pattern’s own PDF.',
    },
    {
      file: 'work-yardage-scale.jpg',
      alt:
        'A photo of a red and cream check fabric with a dashed box drawn over it and an ' +
        'on-screen inch ruler laid along the box’s bottom edge, its pink handles set to ' +
        '5 inches.',
      title: 'Set the fabric',
      position: 'center 72%',
      caption: 'A fabric photo set to true scale with an on-screen ruler.',
    },
    {
      file: 'work-yardage-cut.jpg',
      alt:
        'A layout on a 57-inch plaid, marked cut at 1⅝ yards, with a pink tick beside each ' +
        'piece already cut: two back yokes and two front yokes fade to white, while the ' +
        'front ruffles, back ruffle and remaining front yokes still show the plaid.',
      title: 'Cut',
      caption: 'Pieces ticked off as they are cut.',
    },
  ],
  figuresTitle: 'How a layout is made',
  numbered: true,
};

/** Projects: the engineless sled, with pictures from its replay page. */
export const mountainSled: CaseStudy = {
  id: 'mountain-sled',
  title: 'A Sled Finds Its Way Down Mount Rainier',
  context: 'Robotics simulation · personal project · 2026',
  summary: [
    'An 80 kg cargo sled with no engine steers and brakes itself from Camp Muir to ' +
      'Paradise, in simulation. The terrain is USGS elevation, the snow comes from a real ' +
      'winter at the Paradise SNOTEL station, and MuJoCo handles the physics.',
    'Knowing where the sled is matters more than how it steers. I ran each sled 273 ' +
      'times. With GPS cut for 20 seconds in every 100, LQR and PD steering never arrived ' +
      'on raw GPS; with a Kalman filter and extra sensors, each arrived 93 times.',
  ],
  highlights: [
    '2,730 simulated descents over 91 snow days',
    '0 arrivals on raw GPS with dropouts, 93 with a Kalman filter and extra sensors',
    '146 of the LQR sled’s 167 stalls were on snow too sticky for any sled',
  ],
  tools: [
    { name: 'Python' },
    { name: 'MuJoCo' },
    { name: 'Extended Kalman filter' },
    { name: 'LQR and PD control' },
    { name: 'Path planning' },
    { name: 'Three.js' },
  ],
  // The still behind the live view (SledConditions.astro).
  lead: {
    file: 'work-sled-conditions.jpg',
    alt:
      'A 3D relief of the snowy south side of Mount Rainier on a clear January afternoon. ' +
      'Labels mark the start, a stone hut at Camp Muir, and the finish, an arch and a lodge ' +
      'at Paradise.',
    caption:
      'Choose a day of the 2025–26 winter and an hour. The sun, weather and snow surface ' +
      'follow, and the snow sets how fast a sled can go.',
  },
  figures: [
    {
      file: 'work-sled-friction.jpg',
      alt:
        'The same relief coloured by snow friction: pale near the top, blue for faster ' +
        'snow across the middle and red for slower snow on the lower slopes.',
      title: 'Snow friction',
      position: 'center',
      caption:
        'Blue snow is fast, red is slow. Of the LQR sled’s 167 stalls with GPS working, ' +
        '146 were on snow too sticky for any sled on that route.',
    },
    {
      file: 'work-sled-results.jpg',
      alt:
        'Bar chart of 273 runs per sled. With GPS working, the four controlled sleds ' +
        'arrived 91 to 97 times and the uncontrolled one never. With GPS dropouts, both ' +
        'filtered sleds arrived 93 times, LQR with basic sensors 43 times, and both sleds ' +
        'on raw GPS never.',
      title: 'A season of runs',
      position: 'center',
      caption: 'How 273 runs of each sled ended, with GPS working and with dropouts.',
    },
    {
      file: 'work-sled-telemetry.jpg',
      alt:
        'Two strip charts with six yellow bands where GPS was lost. The friction each sled ' +
        'expects wanders up and down through the run. Distance off the route stays near ' +
        'zero for the two filtered sleds, while the raw-GPS line drops away in the first band.',
      title: 'When GPS drops out',
      position: 'center',
      caption:
        'Yellow marks lost GPS. The raw-GPS sleds are off the route in the first gap; the ' +
        'filtered ones hold it through all six.',
    },
  ],
  figuresTitle: 'What decides a run',
};

/** Projects: the simulated racing sailboats, with pictures from the live dashboard. */
export const autonomousSail: CaseStudy = {
  id: 'autonomous-sail',
  title: 'Autonomous Sailboats',
  context: 'Robotics simulation · personal project · 2026',
  summary: [
    'Simulated 2.4mR keelboats race round three coloured buoys by themselves, alone or up ' +
      'to six at once. Each finds the buoys with its bow camera, tacks upwind, trims its ' +
      'sails and keeps clear of the others by simplified racing rules. Physics, control and ' +
      'vision are one C++ library, used by the tests, the training and Gazebo.',
    'I compared a conventional helm with one learned by reinforcement learning, on 100 ' +
      'courses each. The learned helm is faster, 173 seconds on average against 194, but ' +
      'touched a buoy in 24 races against 1: it was never trained to avoid them.',
  ],
  highlights: [
    'Up to six boats racing at once, in real time',
    'Learned helm: 173 s a course against 194 s, with more buoys touched',
    'One C++ physics library behind the tests, the training and Gazebo',
  ],
  tools: [
    { name: 'C++' },
    { name: 'ROS 2' },
    { name: 'Gazebo' },
    { name: 'Reinforcement learning (PPO)' },
    { name: 'Computer vision' },
    { name: 'Kalman filter' },
    { name: 'Docker' },
  ],
  lead: {
    file: 'work-sail-race.jpg',
    alt:
      'Two simulated keelboats on a rippled blue-green sea: Osprey, with a blue hull and ' +
      'sail number 1, passes close to a yellow buoy, and Tern, with a wooden-brown hull and ' +
      'number 2, sails behind her.',
    caption: 'Osprey, steered by the learned helm, and Tern, by the conventional one, at the yellow buoy.',
  },
  figures: [
    {
      file: 'work-sail-bow.jpg',
      alt:
        'The view from the bow of a heeling boat: the horizon tilts steeply, with a rival ' +
        'boat on the left and small yellow and red buoys in the distance.',
      title: 'Find the buoys',
      position: 'center',
      caption:
        'The view from the bow. A buoy’s colour, bearing and size in the camera picture tell the ' +
        'boat where to find it.',
    },
    {
      file: 'work-sail-round.jpg',
      alt:
        'From above, two boats named Osprey and Tern curve around a yellow buoy, each ' +
        'leaving a pale wake on green water.',
      title: 'Round them',
      position: 'center',
      caption: 'Both boats rounding the yellow buoy, seen from above.',
    },
    {
      file: 'work-sail-green.jpg',
      alt:
        'Osprey heels as she turns past the green buoy, a curved wake behind her, with Tern ' +
        'following on the far side of the buoy and the yellow buoy in the distance.',
      title: 'Race to the finish',
      position: 'center',
      caption: 'The last buoy. Osprey finished this race in 2:39, Tern in 3:00.',
    },
  ],
  figuresTitle: 'How a boat races',
};

/** The sailboats' dashboard, during a race and after it. */
export const sailDashboards: readonly ProcessStep[] = [
  {
    file: 'work-sail-live.jpg',
    alt:
      'The live dashboard: a blue-hulled boat nears the green buoy in a 3D view with the ' +
      'leaderboard over it. Beside it are the boat’s speed, heading and controls, the wind and ' +
      'waves, and a chart with the tracks of all four boats.',
    title: 'Race against the autonomous boats',
    text:
      'One boat can be sailed with the arrow keys. The dashboard says which buoy is next, how far ' +
      'it is and which side to leave it on.',
  },
  {
    file: 'work-sail-controls.jpg',
    alt:
      'Close-up of the controls beside a red buoy: the boat drawn from above, bow up, with her rudder turned, her ' +
      'sails hauled in and an arrow for the wind. Below are arrow keys for the rudder and the sheet, ' +
      'with the angle of each.',
    title: 'Rudder and sheet',
    text:
      'Left and right turn the rudder; up and down haul the sails in or let them out. The drawing ' +
      'shows what the boat is doing and where the wind comes from.',
  },
  {
    file: 'work-sail-results.jpg',
    alt:
      'The results page, headed “Your boat wins in 2:37”: a table of four boats with times, speeds, ' +
      'distances and penalties, above a map of their tracks and a chart of their speeds.',
    title: 'Results after every race',
    text: 'Finishing times, speeds, distance sailed, buoys touched, collisions and penalty turns.',
  },
  {
    file: 'work-sail-replay.jpg',
    alt:
      'The replay at 2:03: four boats on a map of the course, charts of boat speed and wind marked ' +
      'at the same moment, a table of the time each boat took on each leg, and a chart of how far ' +
      'behind the first boat each was at every buoy.',
    title: 'See where the time went',
    text:
      'A replay ties the map to boat speed and wind. Below it, the time on each leg and the gap to ' +
      'the first boat at every buoy.',
  },
];

/** Projects: the cave-location app. The app screen replays readings its scan recorded in the cave. */
export const caveNav: CaseStudy = {
  id: 'cave-nav',
  title: 'Finding the Way in a Cave',
  context: 'Computer vision · personal project · 2026',
  summary: [
    'Caves have no GPS and no signal. This phone app scans a passage once, then recognizes it ' +
      'through the camera. It shows where you are and guides you to any landmark, all offline.',
    'In its first cave it matched the firepit in all 15 views when I came back to it. Plain ' +
      'rock is harder. Using the order of the views cut wrong locations from 46% to 37%, which ' +
      'is still too many to rely on.',
  ],
  highlights: [
    '483 places scanned in one cave visit',
    'The firepit matched in all 15 views on return',
    'Works with no GPS and no signal',
  ],
  tools: [
    { name: 'DINOv2' },
    { name: 'ONNX Runtime Web' },
    { name: 'Hidden Markov model' },
    { name: 'JavaScript' },
    { name: 'Python' },
  ],
  lead: {
    file: 'work-cave-live.jpg',
    alt:
      'A soot-blackened hollow in a cave wall, labelled Firepit. In front of it, the phone app ' +
      'reads At Firepit, On the way to Entrance climb, 37 m, with the way drawn on a map.',
    caption: 'The firepit, and the app replaying my return to it: 37 m to the entrance climb.',
  },
  figures: [
    {
      file: 'work-cave-map.jpg',
      alt:
        'The app’s map of the cave: green lines for the main route, orange for side passages, ' +
        'and white dots naming landmarks such as Smiley face and Backpacks.',
      title: 'Map the passage',
      position: 'center',
      caption: 'One walk with the camera draws the map. Green is the route, orange a side passage.',
    },
    {
      file: 'work-cave-match.jpg',
      alt:
        'Two nearly identical pictures of the firepit side by side, one from the camera and one ' +
        'from the earlier scan.',
      title: 'Match the view',
      position: 'center',
      caption: 'Back at the firepit, the camera’s view scored 0.95 out of 1 against the scan.',
    },
    {
      file: 'work-cave-lookalike.jpg',
      alt:
        'Two similar pictures side by side, each with pale rock on the left and a slope on the ' +
        'right, taken about 43 m apart.',
      title: 'Follow the walk',
      position: 'center',
      caption:
        'Different places can look alike: these two score 0.90. The app favors the one that ' +
        'fits the walk so far.',
    },
  ],
  figuresTitle: 'How it finds its way',
};
