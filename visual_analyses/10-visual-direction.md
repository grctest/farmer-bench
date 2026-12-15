# Visual direction - retiring the SVG farm for a Farmstead Board

## 1. Why the SVG has to go

The illustrated map was an honest attempt and it is still the wrong tool:

- **It lies about scale.** A 40-acre field fills the frame; twenty fields become confetti with unreadable labels. The layout is acre-proportional, but the *meaning* a player wants ("which field is in trouble?") is not spatial, it is status.
- **Every entity needs new art.** Fields are rects, herds are pens, buildings are boxes, bees are hives. Each one is bespoke drawing code that must grow with the simulation's domains.
- **It caps out below the reference quality.** A procedurally assembled flat illustration will never match a hand-tuned splash, and the gap is visible.
- **It fights the identity.** The product is a management simulator in an ASCII/MUD tradition. A cartoon farm undercuts that; the player's fantasy is *running a farm well*, not *looking at a farm picture*.
- **It is a second rendering system.** Text, tables and cards already exist and are accessible. SVG needs its own layout, text sizing, focus handling and rasterization checks.

## 2. What "high quality visuals" means without illustration

If we refuse 3D, canvas and illustrated SVG, what is left is **typography, colour, spacing, texture and state** - the visual language of great strategy and management interfaces: Dwarf Fortress, Football Manager, Cities: Skylines' info panels, Civ's city list, a well-set terminal. High quality here means:

- One consistent card grammar for every entity.
- A procedural, data-driven micro-visual per entity (crop rows, gauges, bars).
- Ruthless hierarchy: one focal surface, quiet metadata, no competing panels.
- Texture that reads as "farm" from CSS alone: furrows, crop stripes, season tint.
- Motion and colour used only where they carry meaning.

## 3. Options considered

| Option | Why not |
|---|---|
| Isometric 2.5D scene | Rejected by brief; huge cost; needs art assets. |
| Improved SVG illustration | Quality ceiling, scale failure, second rendering system. |
| Canvas / WebGL map | Inaccessible text, no selection semantics, maintenance, no real gain over DOM. |
| Pure ASCII map | Authentic but low information density; gauges and status are poor in a character grid. Better as *texture* than as the board. |
| CSS-drawn farm diorama | Fragile positioning and still illustration; text inside shapes remains hard. |
| **Entity board with CSS field plots** | Scales to any entity count, one grammar, fully accessible, fits the terminal identity, no art ceiling. Chosen. |

## 4. The Farmstead Board

The farm is a **board of entity cards**, not a picture:

```
┌ Farmstead · spring ─────────────── 3 fields · 72 ac · 2 herds · 1 building ┐
│ ┌ F-001 ──────┐ ┌ F-002 ──────┐ ┌ F-003 ──────┐                         │
│ │▓▓ rows corn │ │ furrow rows │ │▓▓ rows wheat│                         │
│ │ 40 ac · V6  │ │ 12 ac fallow│ │ 20 ac flower│                         │
│ └─────────────┘ └─────────────┘ └─────────────┘                         │
│ ┌ H-001 ──────┐ ┌ H-002 ──────┐ ┌ B-001 ──────┐ ┌ Apiary ─────┐        │
│ │ HEN 60 head │ │ COW 24 head │ │ Barn cap 100│ │ 3 hives     │        │
│ └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘        │
└───────────────────────────────────────────────────────────────────────────┘
```

Each card carries a **micro-visual** built from the entity's own data:

- **Field**: a plot strip whose rows are crop-coloured CSS stripes (furrows when fallow), a stage bar, acreage, crop name and risk chips. The strip's height is fixed, its colour comes from the crop, and its row pattern is a single CSS utility - so a hundred fields cost the same as one.
- **Herd**: species glyph, head count, health band bar with the word and percentage.
- **Building**: capacity and condition bar.
- **Apiary**: hive count, in-bloom and needs-attention counts.

## 5. Many fields - no toggle

The board is a responsive grid (`auto-fill, minmax(180px, 1fr)`) sorted by id. One field is a large card, twenty fields are five rows of cards; there is no mode switch and no carousel. Selection persists, and the dock follows the selected entity's intent. If a farm ever has too many entities for a pleasant grid, the board falls back to a compact row list - still the same grammar, just denser.

## 6. Interaction model

- Every card is a real `<button>` with `aria-pressed`.
- Selecting a field switches the dock to *This field*; a herd to *This herd*.
- The detail card sits directly under the board and shows status, sensors and a bounded set of quick actions.
- Clicking the apiary opens the apiary desk, as before.
- Keyboard: tab through cards, Enter/Space selects; focus rings are visible.
- Empty states: an empty board says how to start a field.

## 7. Data honesty

Every rendered mark is either a published value or an obviously decorative texture. The plot stripes encode only crop colour (the legend names them), the stage bar is derived from the stage string, and anything the observation does not publish is omitted rather than estimated.

## 8. Grades

| Aspect | Before (SVG) | After (board) |
|---|---|---|
| Map legibility | D- | A- (every entity is a labelled card) |
| Multi-entity scaling | F | A- |
| Accessibility | B- | A- |
| Consistency of entity grammar | C | A- |
| Visual identity | C- | B+ (terminal farmstead texture) |
| "Place" feeling | C+ | B- (lost the picture, gained texture and statistics) |

The honest trade: we lose the one picture of a farm, and gain a board that scales, reads, and looks intentional at every entity count.

---

## Implementation status

Implemented in `components/game/farm-board.tsx`:

- One card per field, herd, building and the apiary in a responsive grid (`sm:2 / lg:3 / xl:4` columns), each a real `<button>` with `aria-pressed`.
- Field cards: CSS crop-row plot (`fb-crop-rows` over a soil tint, furrows when fallow), acreage badge, crop name, growth-stage bar (`game/growth-stage.ts`, tested), risk chips and sensor count.
- Herd cards: species glyph, head count, health bar with the band word and percentage, published extras (product units, calving day, welfare band) and worded alerts.
- Building cards: capacity and a condition bar. Apiary card: hives, in bloom, needs attention.
- A phase ribbon across the board and a crest colour earned from milestones.

Removed: `farm-scene.tsx`, `game/map-layout.ts` and its test. The `layoutFields` spatial splitter is no longer part of the product.

Verified: `astro check` 0 errors, `bun test` 1339 pass, `bunx biome check src/_astro` clean, `bun run build` complete.
