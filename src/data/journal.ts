import type { Photo } from '../lib/images';

/**
 * The photo journal, as data.
 *
 * Previously these were ~50 hand-written `<img>` tags spread across one long
 * page. Adding a gallery meant copying a block of markup; the alt text drifted
 * as a result, with four different Scandinavian photographs all labelled
 * "Scan 2" and every Mexico City frame labelled "Jenner". Describing each
 * photograph once, next to the file it belongs to, is what keeps that honest.
 */

export interface Gallery {
  /** URL fragment, so a gallery can be linked to directly. */
  id: string;
  title: string;
  photos: readonly Photo[];
}

export const galleries: readonly Gallery[] = [
  {
    id: 'hong-kong',
    title: 'Hong Kong',
    photos: [
      { file: 'hk1.jpg', alt: 'A worker stands on the bed of a crane truck, apartment towers rising behind him.' },
      { file: 'chk4.jpg', alt: 'Stacked neon shop signs in Chinese characters glowing above a street at night.' },
      { file: 'hk2.jpg', alt: 'A young man leans on a rooftop parapet with dense high-rise housing behind him.' },
      { file: 'chk5.jpg', alt: 'Roast ducks hanging in the window of a barbecue shop under blue-green fluorescent light.' },
      { file: 'hk3.jpg', alt: 'A man carrying a plastic bag climbs a stairwell toward a hotel sign.' },
      { file: 'chk6.jpg', alt: 'Customers crowd a brightly lit market food stall hung with illuminated menu boards.' },
      { file: 'hk6.jpg', alt: 'A man raises his hand in a rain-soaked crowd gathered at the foot of a bamboo tower.' },
      { file: 'chk7.jpg', alt: 'A woman in a face mask holds a grab pole on a train, looking toward the camera.' },
      { file: 'hk5.jpg', alt: 'A group of young men pose together in the rain below a towering bamboo structure.' },
      { file: 'chk8.jpg', alt: 'A man in profile lit by the orange glow of neon rings at night.' },
    ],
  },
  {
    id: 'scandinavia',
    title: 'Scandinavia',
    photos: [
      { file: 'scan5.jpg', alt: 'A person in a patterned Nordic sweater looks out over a fjord toward snow-covered peaks.' },
      { file: 'scan4.jpg', alt: 'A snow-topped mountain framed by the dark doorway of a wooden cabin.' },
      { file: 'scan3.jpg', alt: 'A person in orange fishing bibs holds up a freshly caught fish at night.' },
      { file: 'scan2.jpg', alt: 'Broken slabs of lake ice piled at the shoreline beneath low hills.' },
    ],
  },
  {
    id: 'sonoma-coast',
    title: 'Sonoma Coast',
    photos: [
      { file: 'jenner1.jpg', alt: 'The sun setting over the Pacific, sea stacks scattered along a dark headland.' },
      { file: 'jenner5.jpg', alt: 'A jagged rock spire rising against a clear blue sky.' },
      { file: 'jenner2.jpg', alt: 'Surf breaking around a rocky headland at dusk.' },
      { file: 'jenner3.jpg', alt: 'Weathered rock formations on a grassy coastal bluff in the last light.' },
      { file: 'bc7.jpg', alt: 'A figure silhouetted against a tall stained-glass window.' },
      { file: 'thx5.jpg', alt: 'A person in a red puffer jacket and boots wading through a rocky tide pool.' },
      { file: 'jenner11.jpg', alt: 'A white clapboard church with a tall steeple against a deep blue evening sky.' },
      { file: 'jenner7.jpg', alt: 'A dark restaurant interior looking out through windows to boats in a harbour.' },
    ],
  },
  {
    id: 'bavaria',
    title: 'Bavaria',
    photos: [
      { file: 'wb9.jpg', alt: 'A vintage green car with a mounted spare tyre parked in the snow among bare trees.' },
      { file: 'wb2.jpg', alt: 'Visitors gathered around a painting in a dimly lit gallery doorway.' },
      { file: 'wb7.jpg', alt: 'Neuschwanstein Castle emerging from snow-covered forest in heavy fog.' },
      { file: 'wb3.jpg', alt: 'Half-timbered buildings at night, a doorway spilling green light onto the street.' },
      { file: 'wb6.jpg', alt: 'A stone lion statue capped with snow in front of a house with green shutters.' },
      { file: 'wb4.jpg', alt: 'A Christmas market stall packed with red glass baubles and striped ornaments.' },
      { file: 'wb5.jpg', alt: 'Two harnessed carriage horses waiting in the snow outside a lit building.' },
      { file: 'wb1.jpg', alt: 'A cyclist in an orange rain cape blurs past a tram on a wet night street.' },
      { file: 'wb8.jpg', alt: 'A large floral arrangement on a pedestal in a panelled hotel interior.' },
      { file: 'wb10.jpg', alt: 'A floodlit Gothic church spire against a black night sky.' },
    ],
  },
  {
    id: 'the-northwest',
    title: 'The Northwest',
    photos: [
      { file: 'bc5.jpg', alt: 'Two people walk past a sculptural timber pavilion at a forested trailhead.' },
      { file: 'bc1.jpg', alt: 'A hiker with a full backpack stands among fireweed below a hanging glacier.' },
      { file: 'bc2.jpg', alt: 'A long timber lodge across the water, kayaks lined up along the shore.' },
      { file: 'soco3.jpg', alt: 'Fishing boats moored at a marina dock backed by dense conifer forest.' },
    ],
  },
  {
    id: 'ciudad-de-mexico',
    title: 'Ciudad de México',
    photos: [
      { file: 'df1.jpg', alt: 'A carved stone monument lit by two lamps in a dim museum hall.' },
      { file: 'df2.jpg', alt: 'A woman browsing a market aisle hung with brightly embroidered textiles.' },
      { file: 'df3.jpg', alt: 'Painted trajinera boats moored along a canal at Xochimilco.' },
      { file: 'df4.jpg', alt: 'A dog walker managing a pack of dogs on leashes beside a park fence.' },
      { file: 'df5.jpg', alt: 'A red delivery truck and a pink colonial building seen through a car window.' },
      { file: 'df6.jpg', alt: 'A white dog standing at the prow of a painted boat on a green canal.' },
    ],
  },
  {
    id: 'isle-of-skye',
    title: 'Isle of Skye',
    photos: [
      { file: 'scot10.jpg', alt: 'Pink dawn light over a tidal inlet below a dark hillside village.' },
      { file: 'scot3.jpg', alt: 'A frost-covered road running past a black timber building toward the sea.' },
      { file: 'scot1.jpg', alt: 'A snow-dusted flat-topped mountain mirrored in still water.' },
      { file: 'scot4.jpg', alt: 'A single-track road curving through frosted moorland at first light.' },
      { file: 'scot6.jpg', alt: 'A bare wind-bent tree standing alone below a rocky outcrop.' },
      { file: 'scot5.jpg', alt: 'Frozen tussock grass and patches of snow along a path edge.' },
      { file: 'scot2.jpg', alt: 'A whitewashed cottage beside a loch with a snow-covered roof and jetty.' },
      { file: 'scot7.jpg', alt: 'A person in a green knitted jumper looking up toward a rocky ridge.' },
      { file: 'scot8.jpg', alt: 'Bare branches silhouetted against a pink sunset above a cottage roofline.' },
      { file: 'scot9.jpg', alt: 'A red-hulled boat named Kari beached below a frosted village in morning mist.' },
    ],
  },
];
