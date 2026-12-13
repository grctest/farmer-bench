# Layer inventory - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/14-layer-inventory-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine allocates, advances, hashes and persists all 18 layer rasters plus 6 quality channels (`layers.ts:27-59`, `:100-133`; `grid-snapshots.ts:71-83`), but no player surface names a layer, shows its value and unit, or labels a checksum as covering them; the field desk flattens only scalar record fields (`field-desk.tsx:98-129`) and the map has no layer control (`farm-board.tsx:118-140`).

## What the prompt asks for

- The Layers drawer lists every declared layer and quality channel before the player acts.
- Allocation creates a buffer for every declared name, not only moisture.
- The day's phases update every running-day channel and weight per cell.
- Changing a non-moisture layer changes the cell checksum, proving it is covered.
- A snapshot writes and restores every layer and channel byte for byte.
- The LOD estimate's extra layers are reconciled with the real inventory as a deliberate divergence, not an error.
- A layer declared but never advanced or read is marked, never quietly shown.
- The season report has a Layer evidence card with pass, fail or unavailable for allocation, advancement, hashing and persistence.
- Surfaces: the Farm map's Layers drawer, the field card's layer values, a snapshot's "layers included" detail, the season report card, the Manual grid status read, and the AI job view's layer names, values and checksum.
- The drawer group is a toolbox: moisture, nutrients, spray and quality channels, each with value, unit and status, and a checksum at the bottom that covers the whole toolbox.
- Toggling a layer is display-only; the map shows that layer.
- A change preview names the layers it will touch ("this spray changes the nutrient and spray layers; moisture stays the same").
- After the change: "Checksum 7d2e… changed. Snapshot restored all 9 layers."
- Warnings for a declared-but-never-advanced layer; a seed-value layer and a missing layer are both labelled, never shown as zero.
- Progression: moisture only, then nutrients, then quality channels, snapshot inventory and evidence.
- Failure: an unavailable layer shows its reason; a restore missing a layer is blocked and keeps the original; an unchanged checksum after a visible edit is a finding; the memory-estimate divergence is explained, not called an error.
- Crew receipts name which layers changed; automation cannot snapshot a partial inventory without saying so.
- Accessibility: plain layer names with units, colour paired with numbers, keyboard list/toggle/read, optional cross-fade, "layer" explained on first use, copyable grouped checksum.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Layer and channel inventory | no | no | no | 18 layers and 6 channels are declared (`layers.ts:27-59`); no view projects names or units |
| Layer value and unit per field | no | partial | partial | `get_grid_status` returns only moisture means (`tools/registry/grid.ts:101-103`); `get_zone_detail` pages cells with a zone id but no layer values (`observability.ts:1328-1369`) |
| Toggle a layer on the map | no | no | no | `FarmBoard` takes fields, herds and buildings only (`farm-board.tsx:118-140`) |
| Checksum covering all layers | no | partial | partial | `gridLiveChecksum` hashes every layer, channel and qDay (`grid-tick.ts:253-276`); `get_grid_status` shows it unlabelled (`tools/registry/grid.ts:99-100`) |
| Snapshot layer inventory | no | no | no | Snapshot records carry every layer (`grid-snapshots.ts:71-83`) but no UI reads a snapshot |
| LOD estimate explanation | no | partial | partial | `lod.estMB`, cells and ladder are returned (`tools/registry/grid.ts:104-120`); the parity note exists only engine-side (`lod.ts:142-158`) |
| Seed-only / dead / unavailable status | no | no | no | No dead-layer detection exists in `src/farmbench`; no status model to display |
| Layer-change preview | no | no | no | The action dialog previews a settlement ticket from tool details (`action-dialog.tsx:146`, `:249-270`) |
| Layer evidence card | no | no | no | The recap has no spatial section (`season-recap.ts:295-303`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No layer surface at all. The field desk reads a record and only keeps string/number/boolean entries, so array-valued layer data is dropped (`field-desk.tsx:98-129`).
- The map cannot display a layer; it has no drawer, toggle or legend (`farm-board.tsx:118-140`).
- Only one layer is readable through a tool: moisture, via `moistureMm` and `zoneMoistureMm` (`tools/registry/grid.ts:101-103`); nitrogen, spray, damage, seedbank and the six quality channels have no read path.
- The checksum is not labelled as covering all layers, so the prompt's "hash all" guarantee is invisible even though the hash includes every layer and accumulator (`grid-tick.ts:253-276`).
- The LOD divergence is computed but never shown: `GRID_ESTIMATE_LAYERS = LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2` (`grid-tick.ts:153-154`) and `lodEstimateParityNote` returns estimate vs allocation cells/MB (`lod.ts:142-158`), while the UI gets only `estMB` and a ladder (`tools/registry/grid.ts:104-120`).
- A downgrade notice exists (`GRID_LOD_NOTICE_CODE`, `grid-tick.ts:157`, `:1186-1192`) but notices are skipped from records (`records.ts:17-30`) and no game component renders notices, so the player never sees it.
- No snapshot detail in the client; snapshots are a count in the run summary (`RunDetail.tsx:153`) and a restore path in the engine (`grid-tick.ts:1489-1531`).
- No status vocabulary ("advanced", "seed only", "unavailable") and no weights display for the six channels.
- No glossary entry for "layer" (`glossary.ts:18-428`).

## Proposed UX

- **Layers drawer on the Farm map.** A side sheet, opened from a small stacked-layer glyph on the map header, not a permanent panel. Three collapsible groups: Soil and water (N, P, K, pH, OM, moisture), Growth and stress (compaction, emergence, GDD, spray deposit, weed seedbank, damage) and Quality channels (water, nutrient, thermal, pest, physical, management) with their weights.
- **Layer row.** Name, unit, current field mean, a small range bar, a status chip ("advanced", "seed only", "unavailable") and "last changed day N". One row is expanded at a time to show min/mean/max and a "show on map" toggle.
- **Display toggle is local.** Toggling changes the map fill only; a caption says "Display only - this does not change the farm." A second toggle returns to the default crop view.
- **Checksum footer.** A monospace grouped hash with the explicit label "Covers all 18 layers + 6 channels" and a copy button; beside it a "Compare" action that stores the current hash and shows before/after side by side.
- **Change preview.** The action dialog adds a "Layers touched" line naming the layers that will change and those that will not ("Nutrient and spray; moisture unchanged"), before the existing settlement ticket (`action-dialog.tsx:249-270`).
- **Snapshot detail.** In the run summary, a "Grid records" row expands to a per-field, per-layer list with a check for layers included, the delta chunk counts and the archive checksum (`grid-snapshots.ts:204-221`).
- **LOD note.** In the drawer footer: "The memory estimate counts 29 layers; the saved inventory is the list above." with a link to why.
- **Layer evidence card** in the season report: allocation, advancement, hashing, persistence, estimate and live callers, each pass / fail / unavailable.

Primary flow: open the map → open Layers → scan the inventory → toggle moisture and then spray → run a spray → read the preview's layer names → confirm → see the checksum tick → snapshot → restore → read the inventory check → open the evidence card.

## Data and server needs

- Project a layer inventory from `LAYER_NAMES` and `QUALITY_CHANNELS` (`layers.ts:27-59`) with units, ranges and per-field means into `TurnContext` or a new `spatial` desk view (`protocol.ts:1191-1219`).
- Add a layer read path to `get_grid_status` or `get_zone_detail` (currently moisture only, `tools/registry/grid.ts:101-103`).
- Publish the `lodEstimateParityNote` result (`lod.ts:142-158`) alongside the existing LOD fields.
- Add an engine status source for "seed only / never advanced / unavailable" per layer; without it the UI can only say "reported" or "not reported".
- Expose snapshot delta stats and archive checksums through a route (`gridSnapshotDeltaStats`, `grid-snapshots.ts:210-221`).
- Publish channel weights from the quality close (`grid-tick.ts:1043-1070`).
- Add the "layers touched" list to the dispatcher preview payload, derived from the tool's changed sections.
- Keep layer values in the redacted observation; they are not seeds.

## Accessibility

- Layer names are plain words with units; the range bar is backed by a number ("38.2 mm of 120 mm"), so colour is never the only scale.
- Keyboard: the drawer is a focus-trapped list (`useFocusTrap`, `records-dialog.tsx:16`); arrows move, Enter toggles, Escape returns to the map button.
- The checksum is copyable in grouped characters and wraps visually while copying whole.
- Reduced motion switches the map layer instantly with a one-frame highlight (`global.css:215-227`).
- "Layer" is explained on first use as "one kind of map data" and added to the glossary (`glossary.ts:18`).

## Player mental model and learnability

- **Prerequisites:** the student knows a map can hold several kinds of data at once and that a number has a unit.
- **Likely misconception:** "Moisture is the whole map." The inventory listing all 24 names plus the checksum label corrects it.
- **First success:** spraying a field and seeing the spray layer's mean and the checksum move together.
- **Teaching order:** moisture → nutrients → quality channels → checksum → snapshot.
- **Safe practice:** a practice season; toggles are display-only and a restore is reversible from the original snapshot.

## Usability risks

- **A seed-only layer is assumed live** - prevention: a status chip with its reason; recovery: the evidence card links the row.
- **Trust risk: the checksum is unchanged after a visible edit** - prevention: before/after compared in the drawer and the edit's layers listed; recovery: file a finding.
- **A snapshot is missing a layer** - prevention: an inventory check before restore; recovery: the restore is blocked and the original kept.
- **24 rows overwhelm a beginner** - prevention: three groups collapsed by default, search and one expanded row; recovery: the focused layer view.

## Emotional experience and pacing

- **Before:** curiosity about what the map actually holds.
- **During:** exploring layers and their statuses, with the map answering each toggle.
- **After:** confidence in the checksum - "everything I can see is covered".
- **Peak and ending:** the snapshot restoring every layer is the peak; the ending is an inventory the player can audit. Remove the idea that the map is just moisture.

## Juice and feedback moments

- **Layer toggled** (level 1): the map cross-fades to the new layer; reduced motion: instant swap; sound: none.
- **Checksum changes** (level 1): the hash settles to the new value with a brief highlight; reduced motion: static; sound: none.
- **Snapshot restore** (level 2): layer rows check off in order; reduced motion: the completed list appears; sound: a soft click per layer, opt-in.

## Open questions

- Which layers matter most to students, and should the drawer open on that one?
- Should channel weights be visible in the Guided Farm or only in evidence?
- Is a checksum useful to a student, or is it operator-only trust furniture?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The drawer lists every declared layer and quality channel with a value, unit and status.
- [ ] Every declared name is allocated, and none is silently missing.
- [ ] Changing a non-moisture layer changes the checksum shown in the drawer.
- [ ] A snapshot round-trip restores every layer and channel, with a visible per-layer check.
- [ ] A seed-only or unavailable layer is labelled, never shown as zero.
- [ ] The LOD estimate's extra layers are explained in one sentence.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Layer names, quality channels, allocation and hashing are engine-owned (`layers.ts`, `grid-tick.ts:1043-1070`).
- Snapshot persistence of layers is engine-owned (`grid-snapshots.ts`).
- A per-layer status model ("seed only", "never advanced") must come from the engine; the UI only displays it.
- The UI displays the inventory; it never allocates layers itself.
