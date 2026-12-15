# Layer inventory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/14-layer-inventory-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the observation publishes every declared layer and quality channel with a unit and an advanced/seed-only status (`observation.ts:4280-4303`, `layers.ts:40-102`), the Field desk's Layers section renders them grouped with per-field means and ranges plus the six channel weights (`grid-telemetry.tsx:960-1062`), and the live checksum is honestly labelled as covering all named layers and channels (`:1041-1047`); but the toggle only underlines the list row because the Farm board is a card board with no cell map (`farm-board.tsx:481-585`), no row shows a last change or an unavailable state (`protocol.ts:3588-3601`), the snapshot layer inventory and restore report are not in the client (`grid-telemetry.tsx:1063-1066`, `history-desk.tsx:442-509`), and the season report reduces all of it to one informational row (`season-recap.ts:725-738`).

## What the prompt asks for

- **See the inventory:** every declared layer and quality channel is listed before the player acts.
- **Allocate all:** allocation creates a buffer for every name in the layer list, not only moisture.
- **Advance all:** the day's phases update every running-day channel and weight per cell.
- **Hash all:** changing a non-moisture layer changes the cell checksum, proving it is covered.
- **Persist all:** a snapshot writes and restores every layer and channel byte for byte.
- **Explain the estimate:** the LOD estimate's extra layers are reconciled with the real inventory as a deliberate divergence.
- **Find dead layers:** a layer declared but never advanced or read is marked, not quietly shown.
- **Leave evidence:** a season report with pass, fail or unavailable for allocation, advancement, hashing and persistence.
- Surfaces: the Farm map's Layers drawer, the field card's layer values, a snapshot's "layers included" detail and the Season report's Layer evidence card; Manual gets the grid status read with the layer list; the AI cockpit's job view shows layer names, values and the checksum.
- Controls: the toggle is a list over declared names, never a typed layer id; the checksum row has a Copy action; the snapshot form defaults to the latest checkpoint.
- Feedback: a preview names the layers an action will touch; the receipt keeps "9/9 layers restored - checksum matches" in place instead of a toast.
- Failure states: an unavailable layer gives its reason; a restore missing a layer is blocked; an unchanged checksum after a visible edit is a finding; the estimate divergence is explained, not called an error.
- Accessibility: plain layer names with units, colour paired with the number, keyboard list navigation, optional cross-fade, "layer" explained on first use, copyable checksum, 360 px one-column rows, axe-clean drawer.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Layer and channel inventory with status | partial | partial | no | `layerGroups` groups the 24 published names (`grid-telemetry.tsx:235-281`); each row shows mean or min/mean/max with a unit, "seed only" when not advanced, and a channel weight (`:987-1029`); source registry `observation.ts:4280-4303` |
| Every declared name allocated | partial | partial | no | The manifest is the engine's `LAYER_NAMES` + `QUALITY_CHANNELS` (`layers.ts:27-62`); the UI shows the count against the estimate (`grid-telemetry.tsx:1048-1050`) but cannot prove allocation |
| Every running-day channel advanced | partial | partial | no | Status is only `advanced` or `seed only` (`protocol.ts:3596-3600`); the Day close card lists channel means, weights and thermal fallback (`grid-telemetry.tsx:720-841`) |
| Checksum covers all layers | partial | partial | no | A paragraph: "Live checksum <hash> covers all 18 named layers + 6 quality channels, plus both tick weights, the six running-day accumulators and the closed cells" (`grid-telemetry.tsx:1041-1047`); no Copy, no before/after |
| Snapshot persists every layer | no | partial | no | The card says snapshots need a run store (`grid-telemetry.tsx:1063-1066`); only `get_grid_status` lists snapshot layers, delta checksums and dirty chunk ids (`registry/grid.ts:231-241`) |
| LOD estimate reconciled | yes | partial | no | "counts 29 arrays for 24 named layers and channels - the rest are ... a deliberate divergence, not an error" (`grid-telemetry.tsx:1048-1050`, `season-recap.ts:736`) |
| Dead layer marked | partial | partial | no | "seed only" is the only non-live label (`grid-telemetry.tsx:1020-1024`); no never-read or last-changed state exists (`protocol.ts:3588-3601`) |
| Layer evidence card | no | no | no | Season recap has one informational row - name count and checksum (`season-recap.ts:725-738`) - no pass/fail per guarantee |
| Layers drawer with toggles | partial | no | no | It is an inline section of the Grid telemetry card, not a drawer (`grid-telemetry.tsx:960-1062`); the toggle only sets a highlight state (`:998-1012`) |
| Toggle changes the map | no | no | no | No cell map exists; Farm board is cards (`farm-board.tsx:481-585`) and the button's title says "Display only - this does not change the farm" (`grid-telemetry.tsx:1001`) |
| Channel list with weights | yes | partial | no | Weights appear per channel row and in the close receipt (`grid-telemetry.tsx:1025-1027`, `:735-742`); source `observation.ts:4297-4301` |
| Snapshot "layers included" detail | no | partial | no | Snapshot drawer shows day, phase, tick and state hash only (`history-desk.tsx:442-509`); the tool's snapshot layer rows have no card |
| Restore preview and receipt | no | no | no | No restore control in the client; branching is practice-only (`history-desk.tsx:502-506`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **The toggle is a highlight, not a view.** `shownLayer` only changes the row's underline and weight (`grid-telemetry.tsx:998-1012`); there is no per-cell map to cross-fade, and the Farm board renders field cards (`farm-board.tsx:481-585`). The prompt's central "open the map and see this layer" action has no target.
- **Rows have no last change.** `SpatialLayerView` carries name, channel, unit, channelId and status only (`protocol.ts:3588-3601`); the drawer adds no day or tick, so a player cannot tell when a layer last moved.
- **"Unavailable" is not a state.** The status union is `advanced | seed only` (`protocol.ts:3596-3600`); an unallocated or unreadable layer would be indistinguishable from a live one, and the prompt's "unavailable - not in this season" label cannot be rendered.
- **The inventory double-lists the quality channels.** Six `q*` layers appear in `LAYER_NAMES` (`layers.ts:40-62`) and the six channel ids are published again as separate names (`observation.ts:4289-4296`), so the drawer shows `qWater` under "Other" and `water` under "Quality channels" (`grid-telemetry.tsx:257-279`). The count of 24 names therefore exceeds the 18 physical layers, which the estimate note half explains.
- **The checksum is prose, not a row.** It is one sentence in a paragraph (`grid-telemetry.tsx:1041-1047`), with no Copy, no grouped characters and no way to compare before and after an action.
- **No layer map means no visible hash proof.** The engine's live checksum hashes every raster and accumulator (`grid-tick.ts:314-344`), so a non-moisture change would move it - but the player cannot see the before value, change a layer, and see the after value in one place.
- **Snapshots are a note.** "Snapshot layers and checkpoints need a run store attached" (`grid-telemetry.tsx:1063-1066`) is honest, but `get_grid_status` already returns `snapshotLayers` when a store exists (`registry/grid.ts:231-241`, `grid-snapshots.ts:132-158`); no card renders that payload.
- **The season report is a summary, not evidence.** One row reports the name count and checksum (`season-recap.ts:725-738`); there are no allocation, advancement, hashing or persistence rows with pass, fail or unavailable.
- **No search, paging or focus view.** The list is a two-column grid of every group at once (`grid-telemetry.tsx:981-1034`); with 24 names plus weights it is dense on a phone and has no filter.
- **No glossary entry for checksum or snapshot.** The glossary covers Layer, Quality channel, Day close, Zone strip and Headland (`glossary.ts:963-1002`) but not the two words this feature leans on.

## Proposed UX

- **A real Layers drawer:** a "Layers (24)" button in the Field desk opens a labelled dialog; Escape and Close return focus to the button. Inside: a search box, family chips (Soil and water, Growth and stress, Quality channels), and one row per layer.
- **One honest row:** icon, plain name, mean with unit and range, a status chip (`live`, `seed only`, `unavailable`, `never read`), the channel weight where it applies, and "changed Day N" when published. A `q*` layer and its channel share one row so the six names stop appearing twice.
- **A map preview that earns its place:** a small strip preview per field tinted by the selected layer, drawn from a bounded per-zone or downsampled projection, with a legend of the unit and range; when the engine cannot publish cell values, the preview says so in words instead of pretending the toggle changed the map.
- **Checksum row:** grouped hash, Copy, "covers all layers and channels" as a label, and a before/after pair captured when an action is previewed and settled - so a nutrient spray that leaves moisture unchanged is visible in one line.
- **Snapshot detail in History:** each committed snapshot expands to the layer inventory persisted with it, a check per layer, and the delta chunk count per layer from `get_grid_status` (`registry/grid.ts:231-241`).
- **Restore preview and receipt:** the preview lists layers to be overwritten and any missing layer before Restore is enabled; the receipt reads "9/9 layers restored - checksum 7d2e… matches" in the drawer with a link to the evidence card.
- **Layer evidence card in the season report:** rows for allocation, advancement, hashing, persistence, estimate and live callers, each pass, fail or unavailable with one evidence line.
- **Primary flow:** open the Layers drawer -> read the inventory -> pick a layer -> preview the strip -> take an action whose preview names the touched layers -> compare the checksum -> snapshot -> restore preview -> restore receipt -> evidence card.

## Data and server needs

- `SpatialLayerView` (`protocol.ts:3588-3601`) needs `lastChangedDay`, a `read` flag or status `unavailable`, and a status that distinguishes "never advanced" from "never read"; `layerRanges` already gives per-field min/mean/max (`observation.ts:4042-4068`, `:4150-4153`).
- A bounded per-cell or per-zone layer read for the preview: the engine owns full rasters (`grid-tick.ts:368-385`), so the route must return a small, labelled sample - never the full raster.
- `SpatialView` already carries `layers`, `qualityChannels`, `estimateLayers`, `namedLayers`, `liveChecksum` and `checksumCovers` (`protocol.ts:3765-3795`); add a reason when the live checksum is withheld because a raster is incomplete (`observation.ts:4136-4140`).
- A snapshot-layer projection for `RunIntegrityView` or the grid status route: snapshot id, per-layer delta checksum, chunk count and dirty chunk ids (`grid-snapshots.ts:132-158`, `registry/grid.ts:168-186`).
- A restore-report view: layers restored out of total, missing layers, checksum before/after and a match verdict; `restoreGridSnapshotsForReplay` already produces restored fields and verified checksums (`grid-snapshots.ts:223-267`) but is CLI-only (`replay.ts:344-380`).
- Per-action touched-layer metadata for the preview; today a zone commit's deltas are engine-internal (`grid-tick.ts:408-434`) and not projected.

## Accessibility

- Layer names are plain words with units; the value scale pairs colour with the number and a text range, never colour alone.
- Keyboard: move the list, toggle a layer, read its value, close with Escape; the dialog traps focus and returns it to the Layers button.
- The status word is part of each row's accessible name, not only a chip colour; the checksum Copy button names the value it copies.
- The strip cross-fade is optional; reduced motion switches instantly and keeps the legend.
- At 360 px the list becomes one column of name / value with unit / status rows, and the checksum wraps instead of overflowing.
- Axe: a labelled dialog, focus on the search box or first layer, and no serious or critical violations with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student knows a map can hold several kinds of data at once.
- **Likely misconception:** "Moisture is the whole map." The drawer corrects it by listing every layer and channel in one inventory.
- **First success:** changing a non-moisture layer and seeing the checksum move while moisture stays put.
- **Teaching order:** moisture -> nutrients -> quality channels -> checksum -> snapshot.
- **Safe practice:** a practice season; toggles are display-only and a snapshot restore is reversible from the original.

## Usability risks

- **A seed-only layer is assumed live** - prevention: the status chip says "seed only" with its reason; recovery: the evidence card names it.
- **A snapshot is missing a layer** - prevention: an inventory check in the restore preview; recovery: the restore is blocked and the original kept.
- **Trust risk: the checksum is unchanged after a visible change** - prevention: the before/after pair sits in the drawer; recovery: file a finding with both hashes.
- **Too many layers to read** - prevention: grouping, search and a focused layer view; recovery: the filter chips keep the total visible.
- **A disabled layer toggle with no reason** - prevention: an unavailable layer stays listed with "unavailable - not in this season" under it; recovery: the evidence card explains why.
- **A missing layer reads as zero** - prevention: the row says "not allocated" where a value would be; recovery: the snapshot inventory check blocks a partial restore.

## Emotional experience and pacing

- **Before:** curiosity about what the map holds.
- **During:** exploring the layers and their statuses, with the checksum as a quiet anchor.
- **After:** confidence in the checksum.
- **Peak and ending:** the snapshot restoring every layer is the peak; the ending is an inventory you can audit. Remove the idea that the map is just moisture.

## Juice and feedback moments

- **Layer toggled** (level 1): the strip preview cross-fades to the layer and the legend updates; reduced motion: instant; sound: none.
- **Checksum changes** (level 1): the hash ticks to the new value and both values stay visible; reduced motion: static; sound: none.
- **Snapshot restore** (level 2): layers check off one by one and end on "9/9"; reduced motion: the static list; sound: a soft click per layer, opt-in.

## Open questions

- Which layers matter most to students, and should the drawer open on moisture or the last changed layer?
- Should channel weights be visible in the Guided Farm or only in evidence?
- Is a checksum useful in the Guided Farm, or is it an evidence-only concept that belongs in the report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The drawer lists every declared layer and quality channel with a status and a unit.
- [ ] Every declared name is allocated; none is silently missing.
- [ ] Changing a non-moisture layer changes the checksum.
- [ ] A snapshot round-trip restores every layer and channel.
- [ ] A seed-only or unavailable layer is labelled, never shown as zero.
- [ ] The LOD estimate's extra layers are explained.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Layers are named in plain words with units; raw layer ids appear only in a title or disclosure.
- [ ] Every drawer value has a unit and a range, and toggles change display only.
- [ ] The restore preview names the layers to be overwritten before commitment, and the receipt reports restored out of total in place.
- [ ] At 360 px the drawer has no horizontal overflow, and axe is clean with the drawer open.
- [ ] A test names the behaviour: change a nutrient layer and assert the checksum moves while moisture does not.

## Core dependencies (out of scope)

- Layer names, quality channels, allocation and hashing are engine-owned (`layers.ts:27-102`, `grid-tick.ts:314-344`).
- Snapshot persistence of layers is engine-owned (`grid-snapshots.ts:39-69`); the UI displays the inventory and never allocates layers itself.
- A per-cell layer preview needs a bounded engine projection; the UI must not reconstruct rasters from means.
- Dead-layer detection needs an engine read/write counter per layer; the UI can only display what the engine labels.
