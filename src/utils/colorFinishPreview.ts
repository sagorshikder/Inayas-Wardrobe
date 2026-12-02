import catWardrobe from '../assets/images/cat_wardrobe_1795141550017.webp';
import catBedroom from '../assets/images/cat_bedroom_1795141549958.webp';
import catLivingRoom from '../assets/images/cat_living_room_1795141550410.webp';
import catDining from '../assets/images/cat_dining_1795141551827.webp';
import catStorage from '../assets/images/cat_storage_1795141550714.webp';
import catDressingTable from '../assets/images/cat_dressing_table_1795141568779.webp';
import catStudyTable from '../assets/images/cat_study_table_1795141568750.webp';
import catTvCabinet from '../assets/images/cat_tv_cabinet_1795141571064.webp';
import catCoffeeTable from '../assets/images/cat_coffee_table_1795141571357.webp';
import catShoeRack from '../assets/images/cat_shoe_rack_1795141570729.webp';
import catBookshelf from '../assets/images/cat_bookshelf_1795141570974.webp';
import prodSlidingWardrobe from '../assets/images/prod_sliding_wardrobe_1795173611483.webp';
import prodHingedWardrobe from '../assets/images/prod_hinged_wardrobe_1795173612542.webp';
import prodRoyalBed from '../assets/images/prod_royal_bed_1795173611793.webp';
import type { ProductColorOption } from '../data/catalog';

type Point = readonly [number, number];
type Polygon = readonly Point[];

interface MaskRegion {
  mode: 'solid' | 'wood';
  poly: Polygon;
}

interface AssetMaskProfile {
  assetKey: string;
  assetUrl: string;
  nativeFinish: 'walnut' | 'oak';
  includes: readonly MaskRegion[];
  excludes?: readonly Polygon[];
  brassGuardZones?: readonly Polygon[];
}

function rectPoly(u0: number, v0: number, u1: number, v1: number): Polygon {
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
}

const ASSET_PROFILES: readonly AssetMaskProfile[] = [
  {
    assetKey: 'prod_sliding_wardrobe_1795173611483',
    assetUrl: prodSlidingWardrobe,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.354, 0.188],
          [0.878, 0.044],
          [0.953, 0.072],
          [0.952, 0.914],
          [0.892, 0.950],
          [0.354, 0.802],
        ],
      },
    ],
    excludes: [
      // Left mirror glass pane
      [
        [0.464, 0.214],
        [0.545, 0.197],
        [0.545, 0.770],
        [0.464, 0.752],
      ],
      // Right mirror glass pane
      [
        [0.583, 0.189],
        [0.682, 0.168],
        [0.682, 0.802],
        [0.583, 0.778],
      ],
    ],
    brassGuardZones: [
      rectPoly(0.382, 0.520, 0.400, 0.725),
      rectPoly(0.546, 0.542, 0.573, 0.745),
      rectPoly(0.860, 0.510, 0.876, 0.892),
    ],
  },
  {
    assetKey: 'prod_hinged_wardrobe_1795173612542',
    assetUrl: prodHingedWardrobe,
    nativeFinish: 'oak',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.343, 0.153],
          [0.779, 0.094],
          [0.821, 0.110],
          [0.819, 0.892],
          [0.777, 0.925],
          [0.352, 0.858],
        ],
      },
    ],
    excludes: [
      // Central dressing mirror glass
      [
        [0.495, 0.180],
        [0.596, 0.175],
        [0.594, 0.820],
        [0.494, 0.813],
      ],
      // Foreground bed duvet overlap at bottom-left
      [
        [0.335, 0.810],
        [0.386, 0.870],
        [0.335, 0.880],
      ],
    ],
    brassGuardZones: [
      rectPoly(0.452, 0.452, 0.468, 0.548),
      rectPoly(0.478, 0.452, 0.494, 0.548),
      rectPoly(0.618, 0.452, 0.636, 0.550),
    ],
  },
  {
    assetKey: 'cat_wardrobe_1795141550017',
    assetUrl: catWardrobe,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.209, 0.139],
          [0.696, 0.097],
          [0.788, 0.113],
          [0.788, 0.836],
          [0.768, 0.840],
          [0.768, 0.886],
          [0.688, 0.916],
          [0.233, 0.868],
          [0.233, 0.835],
          [0.212, 0.833],
        ],
      },
    ],
    brassGuardZones: [
      rectPoly(0.441, 0.422, 0.464, 0.562),
      rectPoly(0.469, 0.422, 0.491, 0.562),
      rectPoly(0.623, 0.422, 0.646, 0.564),
    ],
  },
  {
    assetKey: 'prod_royal_bed_1795173611793',
    assetUrl: prodRoyalBed,
    nativeFinish: 'walnut',
    includes: [
      // Bed bottom timber rail & front/back legs
      {
        mode: 'wood',
        poly: [
          [0.123, 0.660],
          [0.662, 0.722],
          [0.808, 0.585],
          [0.808, 0.675],
          [0.660, 0.866],
          [0.640, 0.866],
          [0.628, 0.795],
          [0.158, 0.750],
          [0.148, 0.793],
          [0.125, 0.793],
        ],
      },
      // Headboard outer wooden rim
      { mode: 'solid', poly: rectPoly(0.384, 0.266, 0.811, 0.278) },
      { mode: 'solid', poly: rectPoly(0.384, 0.266, 0.396, 0.478) },
      { mode: 'solid', poly: rectPoly(0.797, 0.266, 0.811, 0.520) },
      // Nightstands
      { mode: 'wood', poly: rectPoly(0.200, 0.492, 0.345, 0.548) },
      { mode: 'wood', poly: rectPoly(0.805, 0.510, 0.955, 0.740) },
    ],
    excludes: [rectPoly(0.818, 0.488, 0.945, 0.518)],
  },
  {
    assetKey: 'cat_bedroom_1795141549958',
    assetUrl: catBedroom,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'wood',
        poly: [
          [0.072, 0.680],
          [0.715, 0.722],
          [0.925, 0.545],
          [0.925, 0.700],
          [0.728, 0.868],
          [0.685, 0.868],
          [0.680, 0.785],
          [0.115, 0.748],
          [0.112, 0.810],
          [0.074, 0.810],
        ],
      },
      { mode: 'wood', poly: rectPoly(0.160, 0.460, 0.335, 0.525) },
    ],
  },
  {
    assetKey: 'cat_living_room_1795141550410',
    assetUrl: catLivingRoom,
    nativeFinish: 'walnut',
    includes: [
      // Left armrest + front-left leg
      {
        mode: 'solid',
        poly: [
          [0.072, 0.483],
          [0.165, 0.474],
          [0.165, 0.496],
          [0.091, 0.503],
          [0.091, 0.724],
          [0.072, 0.724],
        ],
      },
      // Horizontal wood base rail
      {
        mode: 'solid',
        poly: [
          [0.088, 0.645],
          [0.716, 0.692],
          [0.716, 0.742],
          [0.088, 0.682],
        ],
      },
      // Center back support leg
      { mode: 'solid', poly: rectPoly(0.296, 0.680, 0.314, 0.706) },
      // Right armrest + front-right leg
      {
        mode: 'solid',
        poly: [
          [0.712, 0.517],
          [0.916, 0.493],
          [0.916, 0.520],
          [0.733, 0.542],
          [0.733, 0.824],
          [0.710, 0.824],
        ],
      },
      // Side bottom rail connecting front-right and back-right leg
      {
        mode: 'solid',
        poly: [
          [0.730, 0.702],
          [0.928, 0.664],
          [0.928, 0.698],
          [0.730, 0.742],
        ],
      },
      // Back-right angled backrest rail + leg
      {
        mode: 'solid',
        poly: [
          [0.896, 0.435],
          [0.915, 0.435],
          [0.928, 0.768],
          [0.910, 0.768],
          [0.896, 0.520],
        ],
      },
    ],
  },
  {
    assetKey: 'cat_dining_1795141551827',
    assetUrl: catDining,
    nativeFinish: 'walnut',
    includes: [
      // Dining tabletop + apron
      {
        mode: 'solid',
        poly: [
          [0.068, 0.418],
          [0.382, 0.374],
          [0.866, 0.415],
          [0.866, 0.438],
          [0.642, 0.492],
          [0.642, 0.508],
          [0.068, 0.448],
        ],
      },
      // Table legs
      { mode: 'solid', poly: rectPoly(0.090, 0.445, 0.118, 0.778) },
      { mode: 'solid', poly: rectPoly(0.608, 0.488, 0.642, 0.866) },
      { mode: 'solid', poly: rectPoly(0.362, 0.460, 0.390, 0.558) },
      { mode: 'solid', poly: rectPoly(0.815, 0.440, 0.842, 0.568) },
      // Foreground-left chair timber frame & legs
      { mode: 'solid', poly: [[0.203, 0.552], [0.228, 0.552], [0.211, 0.842], [0.190, 0.842]] },
      { mode: 'solid', poly: [[0.310, 0.635], [0.345, 0.635], [0.335, 0.888], [0.315, 0.888]] },
      { mode: 'solid', poly: [[0.508, 0.612], [0.535, 0.612], [0.535, 0.835], [0.512, 0.835]] },
      { mode: 'solid', poly: rectPoly(0.389, 0.720, 0.412, 0.794) },
      {
        mode: 'solid',
        poly: [
          [0.212, 0.612],
          [0.338, 0.648],
          [0.535, 0.625],
          [0.535, 0.648],
          [0.338, 0.674],
          [0.212, 0.635],
        ],
      },
      // Far-left chair legs
      { mode: 'solid', poly: [[0.064, 0.460], [0.088, 0.460], [0.082, 0.706], [0.060, 0.706]] },
      { mode: 'solid', poly: [[0.150, 0.495], [0.175, 0.495], [0.175, 0.746], [0.153, 0.746]] },
      { mode: 'solid', poly: rectPoly(0.085, 0.480, 0.175, 0.505) },
      // Foreground-right chair timber frame & legs
      { mode: 'solid', poly: [[0.648, 0.622], [0.678, 0.622], [0.668, 0.822], [0.648, 0.822]] },
      { mode: 'solid', poly: [[0.848, 0.642], [0.875, 0.642], [0.885, 0.850], [0.865, 0.850]] },
      { mode: 'solid', poly: [[0.916, 0.555], [0.946, 0.555], [0.953, 0.792], [0.933, 0.792]] },
      { mode: 'solid', poly: rectPoly(0.724, 0.692, 0.746, 0.766) },
      {
        mode: 'solid',
        poly: [
          [0.648, 0.618],
          [0.865, 0.638],
          [0.942, 0.568],
          [0.942, 0.598],
          [0.865, 0.668],
          [0.648, 0.644],
        ],
      },
      // Background center chair legs
      { mode: 'solid', poly: rectPoly(0.478, 0.532, 0.502, 0.718) },
      { mode: 'solid', poly: rectPoly(0.596, 0.548, 0.618, 0.740) },
      { mode: 'solid', poly: rectPoly(0.478, 0.525, 0.618, 0.550) },
    ],
    excludes: [
      rectPoly(0.322, 0.422, 0.495, 0.448),
      rectPoly(0.402, 0.348, 0.506, 0.418),
      rectPoly(0.578, 0.404, 0.775, 0.448),
    ],
  },
  {
    assetKey: 'cat_storage_1795141550714',
    assetUrl: catStorage,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.125, 0.174],
          [0.312, 0.158],
          [0.875, 0.184],
          [0.872, 0.755],
          [0.310, 0.802],
          [0.128, 0.774],
        ],
      },
      // Under-cabinet base rail connecting legs
      {
        mode: 'solid',
        poly: [
          [0.155, 0.772],
          [0.310, 0.800],
          [0.840, 0.755],
          [0.840, 0.788],
          [0.310, 0.836],
          [0.155, 0.802],
        ],
      },
      // 4 tapered legs
      { mode: 'solid', poly: [[0.292, 0.798], [0.340, 0.798], [0.330, 0.925], [0.305, 0.925]] },
      { mode: 'solid', poly: [[0.150, 0.775], [0.195, 0.775], [0.185, 0.875], [0.160, 0.875]] },
      { mode: 'solid', poly: [[0.658, 0.770], [0.688, 0.770], [0.683, 0.822], [0.663, 0.822]] },
      { mode: 'solid', poly: [[0.802, 0.758], [0.848, 0.758], [0.842, 0.868], [0.812, 0.868]] },
    ],
    brassGuardZones: [
      rectPoly(0.412, 0.268, 0.545, 0.285),
      rectPoly(0.698, 0.275, 0.805, 0.292),
      rectPoly(0.415, 0.440, 0.545, 0.456),
      rectPoly(0.700, 0.434, 0.805, 0.450),
      rectPoly(0.415, 0.610, 0.545, 0.630),
      rectPoly(0.700, 0.592, 0.805, 0.612),
    ],
  },
  {
    assetKey: 'cat_tv_cabinet_1795141571064',
    assetUrl: catTvCabinet,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.125, 0.393],
          [0.625, 0.365],
          [0.888, 0.376],
          [0.883, 0.686],
          [0.242, 0.806],
          [0.130, 0.768],
        ],
      },
      // Recessed under-console plinth rail
      {
        mode: 'solid',
        poly: [
          [0.250, 0.790],
          [0.840, 0.678],
          [0.840, 0.704],
          [0.250, 0.818],
        ],
      },
    ],
    excludes: [
      rectPoly(0.295, 0.315, 0.382, 0.400),
      rectPoly(0.598, 0.325, 0.812, 0.382),
    ],
    brassGuardZones: [
      rectPoly(0.282, 0.532, 0.302, 0.662),
      rectPoly(0.858, 0.475, 0.875, 0.565),
    ],
  },
  {
    assetKey: 'cat_dressing_table_1795141568779',
    assetUrl: catDressingTable,
    nativeFinish: 'walnut',
    includes: [
      // Vanity tabletop + drawers
      {
        mode: 'solid',
        poly: [
          [0.222, 0.418],
          [0.555, 0.402],
          [0.788, 0.428],
          [0.788, 0.542],
          [0.692, 0.562],
          [0.222, 0.528],
        ],
      },
      // Vanity legs & side stretchers
      { mode: 'solid', poly: [[0.222, 0.525], [0.254, 0.525], [0.244, 0.855], [0.224, 0.855]] },
      { mode: 'solid', poly: [[0.326, 0.535], [0.354, 0.535], [0.348, 0.796], [0.328, 0.796]] },
      { mode: 'solid', poly: [[0.686, 0.555], [0.718, 0.555], [0.714, 0.920], [0.692, 0.920]] },
      { mode: 'solid', poly: [[0.762, 0.540], [0.788, 0.540], [0.784, 0.875], [0.764, 0.875]] },
      { mode: 'solid', poly: rectPoly(0.600, 0.730, 0.775, 0.768) },
      { mode: 'solid', poly: rectPoly(0.235, 0.708, 0.340, 0.744) },
      // Stool wooden apron & legs
      {
        mode: 'solid',
        poly: [
          [0.265, 0.654],
          [0.532, 0.682],
          [0.626, 0.642],
          [0.626, 0.680],
          [0.532, 0.725],
          [0.265, 0.695],
        ],
      },
      { mode: 'solid', poly: rectPoly(0.266, 0.685, 0.292, 0.896) },
      { mode: 'solid', poly: rectPoly(0.368, 0.698, 0.394, 0.848) },
      { mode: 'solid', poly: rectPoly(0.515, 0.715, 0.542, 0.955) },
      { mode: 'solid', poly: rectPoly(0.602, 0.675, 0.626, 0.885) },
      { mode: 'solid', poly: rectPoly(0.285, 0.788, 0.525, 0.858) },
      { mode: 'solid', poly: rectPoly(0.535, 0.790, 0.615, 0.838) },
      // Arched mirror wooden rim
      { mode: 'wood', poly: rectPoly(0.410, 0.065, 0.688, 0.422) },
    ],
    excludes: [
      rectPoly(0.280, 0.592, 0.612, 0.680),
      rectPoly(0.432, 0.092, 0.665, 0.405),
      rectPoly(0.320, 0.350, 0.432, 0.422),
      rectPoly(0.580, 0.382, 0.744, 0.444),
    ],
    brassGuardZones: [
      rectPoly(0.330, 0.470, 0.358, 0.498),
      rectPoly(0.544, 0.482, 0.574, 0.512),
    ],
  },
  {
    assetKey: 'cat_coffee_table_1795141571357',
    assetUrl: catCoffeeTable,
    nativeFinish: 'walnut',
    includes: [
      {
        mode: 'solid',
        poly: [
          [0.088, 0.518],
          [0.720, 0.474],
          [0.950, 0.506],
          [0.946, 0.528],
          [0.258, 0.598],
          [0.092, 0.545],
        ],
      },
      // Apron under top
      {
        mode: 'solid',
        poly: [
          [0.125, 0.545],
          [0.916, 0.522],
          [0.916, 0.576],
          [0.258, 0.642],
          [0.125, 0.592],
        ],
      },
      // 4 tapered legs
      { mode: 'solid', poly: [[0.130, 0.585], [0.168, 0.585], [0.158, 0.808], [0.140, 0.808]] },
      { mode: 'solid', poly: [[0.258, 0.635], [0.312, 0.635], [0.296, 0.908], [0.268, 0.908]] },
      { mode: 'solid', poly: [[0.672, 0.595], [0.708, 0.595], [0.700, 0.742], [0.682, 0.742]] },
      { mode: 'solid', poly: [[0.880, 0.562], [0.920, 0.562], [0.910, 0.805], [0.892, 0.805]] },
    ],
    excludes: [rectPoly(0.450, 0.375, 0.560, 0.528)],
  },
  {
    assetKey: 'cat_study_table_1795141568750',
    assetUrl: catStudyTable,
    nativeFinish: 'walnut',
    includes: [
      // Desktop slab
      {
        mode: 'solid',
        poly: [
          [0.070, 0.398],
          [0.688, 0.356],
          [0.960, 0.388],
          [0.955, 0.412],
          [0.285, 0.482],
          [0.070, 0.426],
        ],
      },
      // Left A-frame back leg & front nearly-vertical leg
      { mode: 'solid', poly: [[0.132, 0.430], [0.156, 0.434], [0.126, 0.834], [0.100, 0.834]] },
      { mode: 'solid', poly: [[0.240, 0.466], [0.266, 0.468], [0.314, 0.930], [0.284, 0.930]] },
      // Left crossbar + rear horizontal stretcher bar
      { mode: 'solid', poly: [[0.112, 0.718], [0.288, 0.772], [0.288, 0.804], [0.112, 0.748]] },
      { mode: 'solid', poly: [[0.142, 0.692], [0.518, 0.635], [0.518, 0.678], [0.142, 0.722]] },
      // Under-desk left & front aprons
      { mode: 'solid', poly: [[0.145, 0.436], [0.518, 0.444], [0.518, 0.495], [0.245, 0.510]] },
      // Right drawer pedestal box + right legs
      {
        mode: 'solid',
        poly: [
          [0.512, 0.448],
          [0.892, 0.412],
          [0.892, 0.682],
          [0.710, 0.725],
          [0.512, 0.678],
        ],
      },
      { mode: 'solid', poly: [[0.862, 0.668], [0.894, 0.668], [0.912, 0.808], [0.882, 0.808]] },
      { mode: 'solid', poly: rectPoly(0.675, 0.706, 0.708, 0.752) },
    ],
    excludes: [
      rectPoly(0.280, 0.345, 0.455, 0.432),
      rectPoly(0.172, 0.382, 0.275, 0.418),
    ],
    brassGuardZones: [rectPoly(0.770, 0.440, 0.840, 0.650)],
  },
  {
    assetKey: 'cat_shoe_rack_1795141570729',
    assetUrl: catShoeRack,
    nativeFinish: 'walnut',
    includes: [
      // Cabinet box, top bevel & louvered doors
      {
        mode: 'solid',
        poly: [
          [0.198, 0.220],
          [0.290, 0.214],
          [0.382, 0.220],
          [0.382, 0.242],
          [0.793, 0.250],
          [0.790, 0.796],
          [0.381, 0.784],
          [0.282, 0.774],
          [0.200, 0.736],
        ],
      },
      // Recessed under-cabinet bottom rail connecting all legs
      {
        mode: 'solid',
        poly: [
          [0.242, 0.734],
          [0.305, 0.760],
          [0.762, 0.774],
          [0.762, 0.802],
          [0.305, 0.790],
          [0.242, 0.760],
        ],
      },
      // 4 tapered legs
      { mode: 'solid', poly: [[0.236, 0.735], [0.268, 0.735], [0.263, 0.848], [0.242, 0.848]] },
      { mode: 'solid', poly: [[0.288, 0.762], [0.320, 0.762], [0.313, 0.888], [0.292, 0.888]] },
      { mode: 'solid', poly: [[0.725, 0.778], [0.760, 0.778], [0.755, 0.868], [0.732, 0.868]] },
      { mode: 'solid', poly: [[0.588, 0.765], [0.614, 0.765], [0.612, 0.824], [0.592, 0.824]] },
    ],
    excludes: [rectPoly(0.382, 0.265, 0.512, 0.732)],
    brassGuardZones: [
      rectPoly(0.340, 0.465, 0.365, 0.538),
      rectPoly(0.518, 0.465, 0.538, 0.535),
      rectPoly(0.652, 0.465, 0.675, 0.538),
    ],
  },
  {
    assetKey: 'cat_bookshelf_1795141570974',
    assetUrl: catBookshelf,
    nativeFinish: 'walnut',
    includes: [{ mode: 'wood', poly: rectPoly(0.235, 0.040, 0.792, 0.988) }],
    excludes: [
      rectPoly(0.355, 0.275, 0.435, 0.400),
      rectPoly(0.348, 0.610, 0.415, 0.665),
    ],
  },
];

function findAssetProfile(imageSrc: string): AssetMaskProfile | null {
  for (const p of ASSET_PROFILES) {
    if (imageSrc === p.assetUrl || imageSrc.includes(p.assetKey)) {
      return p;
    }
  }
  return null;
}

function pointInPolygon(u: number, v: number, poly: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [107, 74, 50];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return [h * 60, s, l];
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  if (s <= 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hue2rgb(h + 1 / 3) * 255),
    Math.round(hue2rgb(h) * 255),
    Math.round(hue2rgb(h - 1 / 3) * 255),
  ];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function boxBlur2D(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const dst = new Float32Array(w * h);
  const win = radius * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = Math.max(0, Math.min(w - 1, dx));
      sum += src[row + cx];
    }
    tmp[row] = sum / win;
    for (let x = 1; x < w; x++) {
      const addX = Math.min(w - 1, x + radius);
      const subX = Math.max(0, x - radius - 1);
      sum += src[row + addX] - src[row + subX];
      tmp[row + x] = sum / win;
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = -radius; dy <= radius; dy++) {
      const cy = Math.max(0, Math.min(h - 1, dy));
      sum += tmp[cy * w + x];
    }
    dst[x] = sum / win;
    for (let y = 1; y < h; y++) {
      const addY = Math.min(h - 1, y + radius);
      const subY = Math.max(0, y - radius - 1);
      sum += tmp[addY * w + x] - tmp[subY * w + x];
      dst[y * w + x] = sum / win;
    }
  }

  return dst;
}

function isBrightBrassPixel(r: number, g: number, b: number): boolean {
  const [hue, , lum] = rgbToHsl(r, g, b);
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sHsv = maxC === 0 ? 0 : (maxC - minC) / maxC;
  return hue >= 36 && hue <= 58 && sHsv >= 0.30 && lum >= 0.48;
}

function computeConservativeWoodWeight(r: number, g: number, b: number, strictSaturation: boolean): number {
  if (r < g - 2 || g < b - 3) return 0;
  const [hue, , lum] = rgbToHsl(r, g, b);
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const sHsv = maxC === 0 ? 0 : (maxC - minC) / maxC;

  const minSat = strictSaturation ? 0.30 : 0.26;
  if (hue < 8 || hue > 34.5 || sHsv < minSat || lum < 0.03 || lum > 0.66) return 0;

  const hw = smoothstep(8, 14, hue) * (1 - smoothstep(29.5, 34.5, hue));
  const sw = smoothstep(minSat, minSat + 0.12, sHsv);
  const lw = smoothstep(0.03, 0.08, lum) * (1 - smoothstep(0.56, 0.66, lum));
  return hw * sw * lw;
}

function buildMaskForImage(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  profile: AssetMaskProfile | null,
): Float32Array {
  const n = w * h;
  const raw = new Float32Array(n);

  if (profile) {
    const hasWoodRegion = profile.includes.some((r) => r.mode === 'wood');
    for (let y = 0; y < h; y++) {
      const v = h > 1 ? y / (h - 1) : 0;
      for (let x = 0; x < w; x++) {
        const u = w > 1 ? x / (w - 1) : 0;
        if (profile.excludes?.some((ex) => pointInPolygon(u, v, ex))) {
          continue;
        }
        let regionMode: 'solid' | 'wood' | null = null;
        for (const inc of profile.includes) {
          if (pointInPolygon(u, v, inc.poly)) {
            regionMode = inc.mode;
            if (regionMode === 'solid') break;
          }
        }
        if (!regionMode) continue;
        const idx = y * w + x;
        const p = idx * 4;
        if (profile.brassGuardZones?.some((hz) => pointInPolygon(u, v, hz))) {
          if (isBrightBrassPixel(data[p], data[p + 1], data[p + 2])) {
            continue;
          }
        }
        if (regionMode === 'solid') {
          raw[idx] = 1;
        } else {
          raw[idx] = computeConservativeWoodWeight(data[p], data[p + 1], data[p + 2], false);
        }
      }
    }

    if (!hasWoodRegion) {
      return boxBlur2D(raw, w, h, 1);
    }

    const lArr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = i * 4;
      const [, , lum] = rgbToHsl(data[p], data[p + 1], data[p + 2]);
      lArr[i] = lum;
    }
    const out = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const centerL = lArr[idx];
        let sumW = 0;
        let sumM = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.max(0, Math.min(w - 1, x + dx));
            const nIdx = ny * w + nx;
            const dL = lArr[nIdx] - centerL;
            const wt = Math.exp(-(dL * dL) / 0.015) / (1 + dx * dx + dy * dy);
            sumW += wt;
            sumM += raw[nIdx] * wt;
          }
        }
        out[idx] = sumW > 0 ? sumM / sumW : raw[idx];
      }
    }
    return out;
  }

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    raw[i] = computeConservativeWoodWeight(data[p], data[p + 1], data[p + 2], true);
  }
  const density = boxBlur2D(raw, w, h, 2);
  const gated = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    gated[i] = raw[i] * smoothstep(0.25, 0.52, density[i]);
  }
  return boxBlur2D(gated, w, h, 1);
}

const previewCache = new Map<string, string>();
const maskCache = new Map<string, { w: number; h: number; mask: Float32Array }>();

function getOrBuildMask(
  imageSrc: string,
  img: HTMLImageElement,
  profile: AssetMaskProfile | null,
): { w: number; h: number; mask: Float32Array } | null {
  const existing = maskCache.get(imageSrc);
  if (existing) return existing;

  const maskMaxDim = 480;
  const mScale = Math.min(1, maskMaxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const mw = Math.max(1, Math.round((img.naturalWidth || 800) * mScale));
  const mh = Math.max(1, Math.round((img.naturalHeight || 600) * mScale));

  const mCanvas = document.createElement('canvas');
  mCanvas.width = mw;
  mCanvas.height = mh;
  const mCtx = mCanvas.getContext('2d');
  if (!mCtx) return null;

  mCtx.drawImage(img, 0, 0, mw, mh);
  const mData = mCtx.getImageData(0, 0, mw, mh).data;
  const mask = buildMaskForImage(mData, mw, mh, profile);
  const entry = { w: mw, h: mh, mask };
  maskCache.set(imageSrc, entry);
  return entry;
}

function sampleMaskBilinear(mask: Float32Array, mw: number, mh: number, u: number, v: number): number {
  const gx = Math.max(0, Math.min(mw - 1, u * (mw - 1)));
  const gy = Math.max(0, Math.min(mh - 1, v * (mh - 1)));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(mw - 1, x0 + 1);
  const y1 = Math.min(mh - 1, y0 + 1);
  const fx = gx - x0;
  const fy = gy - y0;

  const v00 = mask[y0 * mw + x0];
  const v10 = mask[y0 * mw + x1];
  const v01 = mask[y1 * mw + x0];
  const v11 = mask[y1 * mw + x1];

  return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
}

/**
 * Selectively recolors ONLY the wooden furniture of an image to match the chosen finish/color,
 * leaving walls, mirrors, bedsheets, rugs, props, and brass hardware untouched.
 */
export function renderSelectiveColorPreview(
  imageSrc: string,
  color: ProductColorOption,
): Promise<string | null> {
  const nameLower = color.name.toLowerCase();
  const profile = findAssetProfile(imageSrc);
  const nativeFinish = profile?.nativeFinish ?? 'walnut';

  if (
    (nativeFinish === 'walnut' && nameLower.includes('walnut')) ||
    (nativeFinish === 'oak' && nameLower.includes('oak'))
  ) {
    return Promise.resolve(null);
  }

  const cacheKey = `${imageSrc}::${color.name}::${color.hex}`;
  const cached = previewCache.get(cacheKey);
  if (cached) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maskInfo = getOrBuildMask(imageSrc, img, profile);
        if (!maskInfo) {
          resolve(null);
          return;
        }

        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 800) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 600) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        const imgData = ctx.getImageData(0, 0, w, h);
        const data = imgData.data;

        const [tr, tg, tb] = hexToRgb(color.hex);
        const [targetHue, targetSat, targetLum] = rgbToHsl(tr, tg, tb);

        const isWhiteFinish =
          nameLower.includes('white') || nameLower.includes('ivory') || targetLum > 0.78;
        const isDarkFinish =
          nameLower.includes('charcoal') ||
          nameLower.includes('black') ||
          nameLower.includes('espresso') ||
          targetLum < 0.28;
        const isOakFinish = nameLower.includes('oak') || nameLower.includes('teak');
        const isWalnutFinish = nameLower.includes('walnut');

        for (let y = 0; y < h; y++) {
          const v = h > 1 ? y / (h - 1) : 0;
          for (let x = 0; x < w; x++) {
            const u = w > 1 ? x / (w - 1) : 0;
            const weight = sampleMaskBilinear(maskInfo.mask, maskInfo.w, maskInfo.h, u, v);
            if (weight <= 0.015) continue;

            const i = (y * w + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const [, , origLum] = rgbToHsl(r, g, b);

            let outR: number;
            let outG: number;
            let outB: number;

            if (isWhiteFinish) {
              const mappedLum = Math.max(0.42, Math.min(0.95, 0.50 + origLum * 0.56));
              [outR, outG, outB] = hslToRgb(36, 0.04, mappedLum);
            } else if (isDarkFinish) {
              const mappedLum = Math.max(0.08, Math.min(0.38, 0.08 + origLum * 0.40));
              [outR, outG, outB] = hslToRgb(targetHue, Math.min(0.10, targetSat), mappedLum);
            } else if (isOakFinish) {
              const mappedLum = Math.max(0.24, Math.min(0.78, 0.16 + origLum * 1.05));
              [outR, outG, outB] = hslToRgb(31, 0.42, mappedLum);
            } else if (isWalnutFinish) {
              const mappedLum = Math.max(0.11, Math.min(0.46, 0.04 + origLum * 0.56));
              [outR, outG, outB] = hslToRgb(24, 0.46, mappedLum);
            } else {
              const mappedLum = Math.max(
                0.12,
                Math.min(0.86, origLum * (0.65 + targetLum * 0.7) + (targetLum - 0.45) * 0.25),
              );
              [outR, outG, outB] = hslToRgb(targetHue, Math.min(0.66, targetSat), mappedLum);
            }

            data[i] = Math.round(r + (outR - r) * weight);
            data[i + 1] = Math.round(g + (outG - g) * weight);
            data[i + 2] = Math.round(b + (outB - b) * weight);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const resultUrl = canvas.toDataURL('image/webp', 0.9);
        previewCache.set(cacheKey, resultUrl);
        resolve(resultUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageSrc;
  });
}
