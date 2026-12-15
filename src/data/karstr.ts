import type { Figure, Tool } from './projects';

/**
 * The Karstr page: what it is for, each feature with its screenshots, and the
 * models and tools behind it.
 *
 * The screenshots were taken from a scratch copy of the vault, so they show
 * real records. Places is left out: its list carries a home address.
 */

/** One area of the app: what it does, the details, and the screens that show it. */
export interface KarstrFeature {
  /** Anchor on the page; the portfolio's feature list links here. */
  id: string;
  title: string;
  /** One or two sentences: what the reader can do, and why it helps. */
  summary: string;
  /** The specifics, one per line. */
  points: readonly string[];
  /** Names of the tools this feature rests on, as listed under Models & tools. */
  uses: readonly string[];
  figures: readonly Figure[];
}

export interface ToolGroup {
  title: string;
  /** What the group has in common, in a sentence. */
  note: string;
  tools: readonly Tool[];
}

export const karstrIntro = {
  context: 'Chrome extension and web app · May 2026 – present',
  tagline: 'Keep what a page says, not just its link.',
  purpose: [
    'A bookmark keeps a link. Karstr keeps what the page says: a recipe’s ingredients, ' +
      'a book’s author and page count, an article’s text, a product’s specifications. ' +
      'It saves them as fields in a private vault, where they can be searched, read, ' +
      'planned with and written about.',
    'It has two halves. A Chrome extension clips from any page, and a phone can do the ' +
      'same through the installable web app. The vault is a web app on my own server, ' +
      'signed in with Google.',
  ],
  /** Clip → keep → use, in the order a record travels. */
  journey: [
    { step: 'Clip', text: 'One card on the page fills itself in from what the page says.' },
    { step: 'Keep', text: 'The vault files it as a record with its own page, linked to related records.' },
    { step: 'Use', text: 'Read it, cook it, put it on the calendar, quote it in a note or cut a picture out of it.' },
  ],
  facts: [
    'Published on the Chrome Web Store; version 2.4.1',
    'About 25 site-specific scrapers, plus readers for recipes, books and articles on any site',
    '964 figures cut from 117 plates, unattended',
    'An MCP server with 13 read-only tools, so AI assistants can search the vault',
  ],
  lead: {
    file: 'work-karstr-browse.jpg',
    alt:
      'The Karstr vault’s Browse page in the Kelp Forest identity: a collection tree ' +
      'down the left with counts per category, and a grid of saved records — two ' +
      'gravel bikes, Etsy curtains with prices, natural-history plates and film ' +
      'scans of the Sonoma Coast.',
    caption: 'Browse: every record as a card, filtered by a tree of categories.',
  } satisfies Figure,
};

export const karstrFeatures: readonly KarstrFeature[] = [
  {
    id: 'clip',
    title: 'Clip anything',
    summary:
      'One card opens on the page and fills itself in. Check the fields, change what is ' +
      'wrong, and save.',
    points: [
      'Scrapers for about 25 sites, among them Goodreads, Letterboxd, IMDb, Ravelry, REI, ' +
        'YouTube with its transcript, museum archives and Google Maps places, directions and flights.',
      'Any other page still gives its label-and-value details, and recipes and books are ' +
        'read from the data the page publishes.',
      'If the page is already saved, or carries an ISBN, DOI or video id the vault knows, ' +
        'the card says so and updates that record instead of making a copy.',
      'The category is pre-selected from what I usually save from that site.',
      'An article can be saved as Markdown, previewed and edited first. A part of the page, ' +
        'a screenshot of a region, a download, the page’s audio or a 3D model can come with it.',
      'From a phone: the installable web app, a bookmarklet, an iOS Shortcut or the Android ' +
        'share sheet. Clips wait in an outbox until there is a connection.',
    ],
    uses: ['Chrome MV3', 'Defuddle', 'FastAPI + SQLite'],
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
    ],
  },
  {
    id: 'records',
    title: 'A page for every record',
    summary:
      'Each record opens as its own page, laid out for its kind: a print’s maker and ' +
      'medium, a film’s runtime, a guide’s list of places.',
    points: [
      'Fields about the collection rather than the thing (record ids, rights, call numbers) ' +
        'fold away under Source details.',
      'A list inside a page, such as ten things to do in a city or the knots in a guide, is ' +
        'kept as numbered items with their pictures.',
      'Every category has its own status pipeline: a book goes Saved, Reading, Read; a ' +
        'recipe Saved, Want to Cook, Cooked, Regular.',
      'Full-text search across every record, and a moodboard grid filtered by category.',
      'Places are pinned on a map, and 3D models (.glb, .stl, .obj) turn on the record’s page.',
    ],
    uses: ['FastAPI + SQLite', 'Leaflet', 'three.js'],
    figures: [
      {
        file: 'work-karstr-museum-record.jpg',
        alt:
          'The record for Christie’s Auction Room, an 1808 print: the plate beside a table of ' +
          'designer, printmaker, publisher, description, date, type, object name, origin, ' +
          'medium and dimensions, with Source details folded below.',
        caption: 'A museum print, filed with its maker, date and medium.',
      },
      {
        file: 'work-karstr-page-items.jpg',
        alt:
          'The record for an article, “10 Things to Love About Columbus, Ohio”: the photo, ' +
          'authors, year and site, an excerpt, then a numbered list of items — Columbus Zoo ' +
          'and Aquarium, German Village, Scioto Audubon Metro Park — each with its picture.',
        caption: 'The list inside an article, kept as items.',
      },
    ],
  },
  {
    id: 'connected',
    title: 'Records that link themselves',
    summary:
      'The vault proposes links between records, and every link says why it was made. ' +
      'These are rules I wrote, not a model, so the reason is always the evidence.',
    points: [
      'Titles that share their meaningful words are about one concept, such as a knot that ' +
        'appears in three different guides.',
      'Two pages with three or more items in common are related.',
      'A note that cites a record, or names it in full, links to it.',
      'Strong matches are kept on their own; weaker ones are suggested, to keep or remove. ' +
        'A removed link stays removed.',
    ],
    uses: ['FastAPI + SQLite'],
    figures: [
      {
        file: 'work-karstr-connected.jpg',
        alt:
          'The Connected section of a knot guide’s record: under the concept “Figure Eight”, ' +
          'an item in another article marked auto and two guides marked suggested, each with ' +
          'the shared words that link them; below, a note titled Caving Knots that cites the page.',
        caption: 'Connected: each link with its reason, marked auto, suggested or yours.',
      },
    ],
  },
  {
    id: 'read',
    title: 'Read, highlight and look up',
    summary:
      'Saved pages, books and PDFs open in a reader. Highlights and notes are kept against ' +
      'the passage, and any word can be looked up without leaving the page.',
    points: [
      'The reader opens saved Markdown, web pages, EPUB books chapter by chapter, and PDFs.',
      'Colours mean the same thing everywhere: pink is the author’s words, blue is mine, ' +
        'brass is a saved word.',
      'The same highlights are painted back onto the live page when I return to it.',
      'Select a word anywhere for its definition from Webster’s 1913 dictionary (102,217 ' +
        'entries), split into numbered senses, with every page I met it on.',
      'Video transcripts are searchable, and a match opens the video at that second.',
    ],
    uses: ['PDF.js', 'Webster’s 1913', 'Chrome MV3'],
    figures: [
      {
        file: 'work-karstr-reader.jpg',
        alt:
          'A saved page, Climbing Ulassai, open in the reader: the passage on peak season ' +
          'underlined, and the same passage as a highlight card in the notes column on the right.',
        caption: 'A saved page in the reader, with a highlight beside its passage.',
      },
      {
        file: 'work-karstr-annotator.jpg',
        alt:
          'A saved article with passages highlighted in pink and an Annotations panel ' +
          'open at the lower left listing 13 highlights and notes for the page.',
        caption: 'Back on the live page: highlights painted in place, notes in the panel.',
      },
      {
        file: 'work-karstr-vocab.jpg',
        alt:
          'The Vocabulary page: a list of saved words on the left, and the word “bend” open ' +
          'on the right with my definition, then the dictionary’s numbered senses and its synonyms.',
        caption: 'Vocabulary: my definition above, the dictionary’s senses below.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Cook and plan',
    summary:
      'Recipes become ingredients and steps that can be read at a glance, and the calendar ' +
      'takes meals, films, books and plans in one place.',
    points: [
      'Each ingredient line is split into quantity, unit, item and preparation: “½ tbsp ' +
        'Sichuan peppercorns, powdered” becomes ½, tbsp, Sichuan peppercorns, powdered.',
      'Prep times, servings, cuisine and steps are read from the recipe page.',
      'On the calendar, drag down an empty hour and type a name; nothing else is required.',
      'Breakfast, lunch and dinner come from saved recipes. A film or video dragged onto the ' +
        'day blocks out its own length.',
      'A saved flight goes onto the calendar in my time zone, worked out from both airports’ local times.',
    ],
    uses: ['FastAPI + SQLite'],
    figures: [
      {
        file: 'work-karstr-recipe.jpg',
        alt:
          'A Mapo Tofu recipe: its photo, source, prep, cook and total time and servings, ' +
          'then 16 ingredients with amounts and units in one column and eight numbered prep steps in the other.',
        caption: 'A recipe as ingredients and numbered steps.',
      },
      {
        file: 'work-karstr-calendar.jpg',
        alt:
          'The calendar’s week view for December 14 to 20: today holds a to-do, breakfast, ' +
          'lunch, the climbing gym, dinner and a film; later days hold dinners, a novel and a math video.',
        caption: 'A week with meals, the gym, a film and a book. Sample entries.',
      },
    ],
  },
  {
    id: 'notebook',
    title: 'Write and compose',
    summary:
      'A notebook draws on everything in the vault. One note has three views: prose with ' +
      'citations, a board for collage, and a grid of cards.',
    points: [
      'Flow: drag a record into the text and it is quoted in its own colour, with an endnote ' +
        'back to the source.',
      'Board: a canvas of records, pictures, highlights and cut-outs, each with size, turn, ' +
        'colour, blend and crop.',
      'Grid: the same pieces as a wall of cards, each showing the fields its format names.',
      'Click any source for its map: its pictures, fields, highlights, cut-outs and where ' +
        'each is already used.',
      'A drawing tool, laid out like Figma, for shapes and lettering.',
    ],
    uses: ['FastAPI + SQLite'],
    figures: [
      {
        file: 'work-karstr-notes-flow.jpg',
        alt:
          'A note titled Ulassai in Flow view: lines about the climbing area with linked ' +
          'sources quoted in green and purple, a packing list, and numbered endnotes; the ' +
          'Sources column on the right lists plates and pages to drag in.',
        caption: 'Flow: a note with its sources quoted and cited.',
      },
      {
        file: 'work-karstr-notes-poster.jpg',
        alt:
          'A tall board: a charity-auction poster for a caving club’s 2026 Western Regional, ' +
          'with cut-out bats, shells and rock around a round emblem, all composed in the notebook.',
        caption: 'Board: a poster composed from cut-outs.',
      },
      {
        file: 'work-karstr-notes-grid.jpg',
        alt:
          'A Karstr note titled “Caving Knots” in Grid view: cards for the water knot, ' +
          'double fisherman’s bend, prusik, clove hitch and figure-8 variations, each ' +
          'naming its source site, beside a Sources column searched for “knot”.',
        caption: 'Grid: a study sheet of knots gathered from four sites.',
      },
    ],
  },
  {
    id: 'cutouts',
    title: 'Cut-outs from any picture',
    summary:
      'Segmentation models cut figures out of saved pictures, so a print of minerals or a ' +
      'photograph of shells becomes collage material.',
    points: [
      'The vault’s pictures were cut in one unattended run: GroundingDINO found what each ' +
        'record’s title names, SAM traced it, and SAM’s automatic masks caught the rest.',
      'New pictures are cut overnight by SAM.',
      'Each figure comes in versions — solid, ink, sticker, silhouette and stamp — made when wanted.',
      'To cut by hand, click a figure and SAM draws its outline. Mark what is not part of it, ' +
        'or ask for its next guess.',
      'The first look at a picture takes one to two minutes on a processor and is kept; ' +
        'after that each click answers in well under a second.',
      'A pen and freehand tool for anything the model misses.',
    ],
    uses: ['SAM', 'GroundingDINO', 'PyTorch'],
    figures: [
      {
        file: 'work-karstr-trace.jpg',
        alt:
          'The Cut out sheet over Christie’s Auction Room: tools down the left set to auto, ' +
          'and on the print one framed painting on the right wall lit up, outlined by SAM ' +
          'after a single click; the status reads “Outline found (420 ms)”.',
        caption: 'One click on a painting: SAM finds its outline in 420 ms.',
      },
      {
        file: 'work-karstr-sam-board.jpg',
        alt:
          'A dark green board titled “Eight Ways Off a Plate”: 117 records, 964 ' +
          'entities kept, 164 named by title, and a pair of sandals cut out of a photograph.',
        caption: 'The automatic run over the vault’s own images.',
      },
    ],
  },
];

export const karstrTools: readonly ToolGroup[] = [
  {
    title: 'Models',
    note: 'Both run on my own machine, on the graphics card when there is room and the processor otherwise. Nothing is sent to an AI service.',
    tools: [
      {
        name: 'SAM',
        role:
          'Segment Anything (ViT-H). Traces a figure’s outline from a click, a rough loop or ' +
          'a box, and proposes masks for everything in a picture.',
      },
      {
        name: 'GroundingDINO',
        role:
          'Finds a thing in a picture from words. Given a record’s title, it boxes what the ' +
          'title names, and SAM traces inside the box.',
      },
      { name: 'PyTorch', role: 'Runs both models.' },
    ],
  },
  {
    title: 'Rules, not models',
    note: 'Parts that look like machine learning but are rules I wrote, so each answer can explain itself.',
    tools: [
      {
        name: 'Ingredient parser',
        role: 'Splits a line into quantity, unit, item and preparation, and matches it to a registry of ingredients.',
      },
      {
        name: 'Category from site history',
        role: 'Pre-selects a category once two or more clips from a site agree at least 60% of the time.',
      },
      {
        name: 'Link rules',
        role: 'Propose links from shared title words, shared items, citations and mentions, each with its evidence.',
      },
      {
        name: 'Details reader',
        role: 'Finds the label-and-value details on any page, and tells them apart from prose.',
      },
    ],
  },
  {
    title: 'Libraries and data',
    note: 'Bundled with the app rather than loaded from elsewhere.',
    tools: [
      { name: 'Defuddle', role: 'Extracts an article and converts it to Markdown, with its site, date and word count.' },
      { name: 'PDF.js', role: 'The PDF reader, with highlights and dictionary look-up added.' },
      { name: 'three.js', role: 'Shows 3D models on a record’s page.' },
      { name: 'Leaflet', role: 'The map of saved places.' },
      { name: 'Webster’s 1913', role: 'A public-domain dictionary of 102,217 entries, for look-ups.' },
      { name: 'Crossref', role: 'Fills in a scholarly article’s journal and authors from its DOI.' },
    ],
  },
  {
    title: 'Platform',
    note: 'How the pieces are built and connected.',
    tools: [
      { name: 'Chrome MV3', role: 'The extension: plain JavaScript and no build step. The same scrapers run on a phone.' },
      { name: 'FastAPI + SQLite', role: 'The server and database, with full-text search, on my own machine.' },
      { name: 'Google Sign-In', role: 'Signs in to the vault; keys for the extension and the phone are issued from it.' },
      { name: 'Installable web app', role: 'The vault on a phone’s home screen, with an offline outbox for clips.' },
      { name: 'MCP', role: 'Thirteen read-only tools that let an AI assistant search the vault and plan a week.' },
    ],
  },
];
