// All coordinates in metres. X = left→right (matches the drawing), Y = top→bottom
// (north→south) depth, Z = up (added in main.js). Derived from the dimension
// strings on the source floor plan (mm converted to m).

export const WALL_HEIGHT = 2.9;
export const WALL_THICK = 0.12;
export const PARAPET_HEIGHT = 1.05;
export const PARAPET_THICK = 0.08;
export const SLAB_THICK = 0.2;

export const BUILDING = { x0: 0, y0: 0, x1: 19.97, y1: 8.2 };

// type -> floor colour / wall colour used by main.js
export const TYPE_STYLE = {
  bedroom: { floor: 0xd9c7a3, wall: 0xf2ede1 },
  service: { floor: 0xbfd6d6, wall: 0xeef2f2 },
  core: { floor: 0xb8b8b8, wall: 0xdedede },
  kitchen: { floor: 0xe3d3b8, wall: 0xf2ede1 },
  living: { floor: 0xdcd2c0, wall: 0xf2ede1 },
  balcony: { floor: 0x9fb6a8, wall: 0xffffff },
};

// wallMode: 'full' = draw own 4 walls (enclosed room)
//           'open' = no walls, relies on perimeter for exterior sides
//           'balcony' = glass parapet on all sides except `openSide`
export const ROOMS = [
  // ---- Row A (north block, y 0 -> 3.855) ----
  { id: 'balcony_br1', name: 'Balcony', type: 'balcony', wallMode: 'balcony', openSide: 'E',
    x0: 0, y0: 0, x1: 0.9, y1: 3.855 },
  { id: 'bedroom1', name: 'Bedroom 1', area: '14.64m²', type: 'bedroom', wallMode: 'full',
    x0: 0.9, y0: 0, x1: 4.265, y1: 3.855, furniture: 'bed' },
  // Toilet 1 (powder room, ~1.52 x 1.70m) occupies the north end of this
  // volume, adjacent to the lift; the store fills the remainder south.
  { id: 'toilet1_store', name: 'Toilet 1 / Store', type: 'service', wallMode: 'full',
    x0: 4.265, y0: 0, x1: 5.79, y1: 3.855, furniture: 'toilet_powder' },
  { id: 'lift_stairs', name: 'Lift / Stairs', type: 'core', wallMode: 'full',
    x0: 5.79, y0: 0, x1: 7.53, y1: 3.855, furniture: 'core' },
  { id: 'kitchen_study', name: 'Kitchen / Study', type: 'kitchen', wallMode: 'open',
    x0: 7.53, y0: 0, x1: 11.255, y1: 3.855, furniture: 'kitchen' },
  { id: 'dining_living', name: 'Dining / Living', type: 'living', wallMode: 'open',
    x0: 11.255, y0: 0, x1: 16.496, y1: 7.0, furniture: 'living' },
  // Toilet 4 (master en-suite, ~3.47 x 1.88m) occupies the north end of
  // this volume (top-right corner); the dressing/closet fills the south
  // end, adjacent to the Master Bedroom.
  { id: 'toilet4_dressing', name: 'Toilet 4 / Dressing', type: 'service', wallMode: 'full',
    x0: 16.496, y0: 0, x1: 19.97, y1: 3.855, furniture: 'toilet_master' },

  // ---- Row B (south block, y 3.855 -> 8.2) ----
  // Toilet 2 (Bedroom 2 en-suite): shower at the north end, toilet
  // centered, vanity at the south end next to the balcony wall/entry.
  { id: 'toilet2', name: 'Toilet 2', type: 'service', wallMode: 'full',
    x0: 0, y0: 3.855, x1: 0.9, y1: 6.3, furniture: 'toilet_ensuite_linear' },
  { id: 'balcony_br2', name: 'Balcony', type: 'balcony', wallMode: 'balcony', openSide: 'E',
    x0: 0, y0: 6.3, x1: 0.9, y1: 8.2 },
  { id: 'bedroom2', name: 'Bedroom 2', area: '14.64m²', type: 'bedroom', wallMode: 'full',
    x0: 0.9, y0: 3.855, x1: 4.265, y1: 8.2, furniture: 'bed' },
  // Toilet 3 (~1.74 x 2.12m) sits directly below the walk-in closet
  // portion of this volume (closet north, toilet south).
  { id: 'walkin_toilet3', name: 'Walk-in Closet / Toilet 3', type: 'service', wallMode: 'full',
    x0: 4.265, y0: 3.855, x1: 7.53, y1: 7.0, furniture: 'toilet_ensuite_corner' },
  { id: 'bedroom3', name: 'Bedroom 3', area: '5.09m²', type: 'bedroom', wallMode: 'full',
    x0: 7.53, y0: 3.98, x1: 9.36, y1: 7.0, furniture: 'bed' },
  { id: 'corridor', name: 'Corridor', type: 'living', wallMode: 'open',
    x0: 9.36, y0: 3.855, x1: 11.255, y1: 6.3 },
  { id: 'laundry', name: 'Laundry', type: 'service', wallMode: 'full',
    x0: 9.36, y0: 6.3, x1: 11.255, y1: 8.2, furniture: 'laundry' },
  { id: 'balcony_living', name: 'Balcony', type: 'balcony', wallMode: 'balcony', openSide: 'N',
    x0: 11.255, y0: 7.0, x1: 16.496, y1: 8.2 },
  { id: 'master_bedroom', name: 'Master Bedroom', type: 'bedroom', wallMode: 'full',
    x0: 16.496, y0: 3.855, x1: 19.97, y1: 7.0, furniture: 'bed' },
  { id: 'balcony_master', name: 'Balcony', type: 'balcony', wallMode: 'balcony', openSide: 'N',
    x0: 16.496, y0: 7.0, x1: 19.97, y1: 8.2 },
];

// Explicit exterior perimeter wall segments (already excludes the ranges
// fronted by a balcony parapet, so we don't double up solid + glass).
export const PERIMETER_SEGMENTS = [
  // North wall (y = 0)
  { x0: 0.9, y0: 0, x1: 19.97, y1: 0 },
  // South wall (y = 8.2)
  { x0: 0.9, y0: 8.2, x1: 11.255, y1: 8.2 },
  // West wall (x = 0)
  { x0: 0, y0: 3.855, x1: 0, y1: 6.3 },
  // East wall (x = 19.97)
  { x0: 19.97, y0: 0, x1: 19.97, y1: 7.0 },
];

export const LIFT_CORE = { x0: 6.0, y0: 0.3, x1: 7.1, y1: 1.9 };
export const STAIR_CORE = { x0: 5.9, y0: 2.0, x1: 7.4, y1: 3.75, steps: 12 };
