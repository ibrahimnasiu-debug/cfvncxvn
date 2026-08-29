# 3D Floor Plan

An interactive 3D reconstruction of the apartment floor plan, built with
[Three.js](https://threejs.org/) + [Vite](https://vitejs.dev/).

Reconstructs the full unit: Bedroom 1/2/3, Master Bedroom (with walk-in
closet), Toilets 1–4, Store, Lift + Stairs core, Kitchen/Study, open
Dining/Living, Laundry, and all four balconies with 1.2m glass railings —
positioned and sized from the dimension strings on the source drawing.

## Run it

```bash
npm install
npm run dev
```

Open the printed local URL. Controls:

- Drag to orbit, scroll to zoom, right-drag to pan
- **Isometric / Top / Front** — jump to preset camera views
- **Hide Roof** — remove the roof slab to see inside
- **Hide Labels** — toggle room name tags

## Build

```bash
npm run build   # outputs static site to dist/
npm run preview # serve the production build locally
```

## Structure

- `src/data.js` — room geometry (in metres), wall/parapet rules, and
  furniture assignments, derived from the plan's dimension chains
- `src/main.js` — scene setup: walls, floor slabs, glass balcony
  railings, lift/stairs volumes, furniture blocks, labels, camera views
- `index.html` — page shell and UI panel styling

Room boundaries and areas are a faithful massing model of the drawing
(matching room adjacency, the two 14.64m² bedrooms, the 5.09m² bedroom,
and balcony locations) rather than a pixel-exact CAD trace — small
sub-room details (e.g. exact walk-in closet subdivisions) are simplified.

### Bathroom fixtures

Each of the four toilets is modeled with fixtures matching its role on
the plan, rather than a generic placeholder:

- **Toilet 1** (powder room, north zone of the Toilet 1/Store volume,
  next to the lift): wall-hung toilet + single vanity with mirror.
- **Toilet 2** (Bedroom 2 en-suite): walk-in shower, toilet, and vanity
  laid out end-to-end along the narrow room, shower nearest the bedroom
  and vanity nearest the entry.
- **Toilet 3** (south zone of the Walk-in Closet/Toilet 3 volume, below
  the closet): shower, wall-hung toilet, and vanity with mirror.
- **Toilet 4** (Master en-suite, north zone of the Toilet 4/Dressing
  volume): bathtub, walk-in shower, a louvered toilet compartment, and a
  double-sink vanity.
