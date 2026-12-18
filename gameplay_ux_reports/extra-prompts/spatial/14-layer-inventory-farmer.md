# Layer-inventory farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/14-layer-inventory-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The dashboard already renders a named layer inventory with units, bounded min/mean/max, allocation status, quality-channel weights, a covering checksum and an explicit LOD-estimate divergence note inside the Field desk's Grid telemetry board (`src/_astro/src/components/game/grid-telemetry.tsx:237-282`, `:961-1052`). The layer toggle is correctly display-only and labelled as such (`:999-1013`, `:1036-1041`). What is missing is the *player-facing toolbox* framing the prompt asks for: there is no Farm-map Layers drawer, the checksum is truncated and not copyable, there is no before/after checksum comparison, no snapshot "layers included" detail or restore report, and no Season-report Layer evidence card. The glossary still promises a "Layers drawer" that no longer exists as a distinct surface (`src/_astro/src/game/glossary.ts:979-986`) — its current owner is the Grid telemetry board (`src/_astro/src/components/game/field-desk.tsx:1433`). Treat the old report's "no layer projection at all" claim as stale: the projection exists, just under a different surface than the prompt names.

## What the prompt asks for

- **See the inventory:** every declared layer and quality channel listed before the player acts.
- **Allocate all:** allocation creates a buffer for every declared name, not only moisture.
- **Advance all:** each running-day channel and weight updates per cell.
- **Hash all:** changing a non-moisture layer changes the cell checksum.
- **Persist all:** a snapshot writes and restores every layer and channel byte for byte.
- **Explain the estimate:** reconcile the LOD estimate's extra layers with the real inventory as a deliberate divergence.
- **Find dead layers:** mark a layer declared but never advanced or read.
- **Leave evidence:** a season report with pass / fail / unavailable for allocation, advancement, hashing and persistence.
- **Surface:** Farm-map Layers drawer, field-card layer values, snapshot "layers included" detail, Season-report Layer evidence card; Manual grid status read; AI job view with names, values and checksum.
- **Controls:** toggle a named layer (never a typed id), copy the checksum, snapshot form defaults to latest checkpoint; values show unit and listed range; toggles are display-only.
- **Feedback:** preview names which layers a spray will touch; restore preview lists overwritten/missing layers; receipt stays in place with a link to evidence.
- **Accessibility:** keyboard list navigation, status word in the accessible name, reduced-motion cross-fade, grouped copyable checksum, 360 px single column, labelled dialog with focus return.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Named layer inventory with unit and range | partial | partial | no | Grouped layer list with mean, `(min-max)`, unit and status (`grid-telemetry.tsx:961-1032`); `SpatialLayerView.name/unit/status` (`protocol.ts:4064-4077`) |
| Quality channels with weights | partial | partial | no | "Quality channels" group and `w NN%` suffix (`grid-telemetry.tsx:258`, `:278`, `:1026-1028`); `SpatialChannelWeightView` (`protocol.ts:4222-4228`) |
| Display-only layer toggle | partial | partial | no | `aria-pressed` button titled "Display only - this does not change the farm" (`grid-telemetry.tsx:999-1013`) |
| Coverage checksum | partial | partial | no | Live checksum short hash plus "covers all N named layers and channels" (`grid-telemetry.tsx:1042-1048`); `SpatialView.liveChecksum/checksumCovers` (`protocol.ts:4247-4256`) |
| Per-field checksum | partial | partial | no | Checksum column and day-close checksum line (`grid-telemetry.tsx:402-450`, `:715-717`); `SpatialFieldView.checksum` (`protocol.ts:4137`) |
| LOD estimate divergence explained | partial | partial | no | "memory estimate counts N arrays ... deliberate divergence, not an error" (`grid-telemetry.tsx:1049-1051`); `estimateLayers/namedLayers` (`protocol.ts:4259-4261`) |
| Seed-only / never-advanced layer marked | partial | partial | no | `seed only` status suffix and explainer (`grid-telemetry.tsx:1021-1025`, `:1037-1040`); `SpatialLayerView.status` (`protocol.ts:4072-4076`) |
| Before/after checksum comparison | no | no | no | Only a single live/per-field checksum is rendered; no prior value is kept (`grid-telemetry.tsx:1042-1052`) |
| Copyable checksum in grouped characters | no | no | no | `shortHash` is display text only, not a copy control (`grid-telemetry.tsx:447-450`, `:1044-1048`) |
| Snapshot "layers included" detail | no | no | no | Explicitly deferred: "Snapshot layers and checkpoints need a run store attached" (`grid-telemetry.tsx:1064-1067`) |
| Restore preview / in-place restore receipt | no | no | no | No checkpoint or restore surface exists in the dashboard |
| Layer evidence card (allocation/advance/hash/persist) | no | no | no | No layer row in `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:20-130`) or `EvidenceCard` (`evidence-card.tsx:739-849`) |
| Farm-map Layers drawer | no | no | no | `farm-board.tsx` and `farm-map.tsx` carry no layer control; the inventory lives on the Field desk (`field-desk.tsx:1433`) |
| First-use "layer" explanation | partial | partial | no | Glossary entry defines "Layer" but points to the now-absent Layers drawer (`glossary.ts:979-986`) |

## Gaps

- **No Layers drawer.** The glossary promises one (`glossary.ts:984`) but the actual inventory is a section of `GridTelemetryBoard` on the Field desk (`grid-telemetry.tsx:961`, `field-desk.tsx:1433`). The prompt's Farm-map entry point has no current owner.
- **Checksum is opaque and non-copyable.** `shortHash` (`grid-telemetry.tsx:1044`, `:447-450`) truncates the value; the prompt requires a grouped, copyable hash and a before/after comparison. No prior checksum is retained anywhere in the projection (`SpatialView`, `protocol.ts:4241-4271`).
- **No before/after or "which layers changed" preview.** The board explains the status of layers but never ties an action to a layer delta; `preview-ticket.tsx:51` only regex-detects moisture-like fields, it does not name raster layers.
- **Snapshot and restore are honest but absent.** `grid-telemetry.tsx:1064-1067` defers both to `get_grid_status`; there is no "layers included" check list and no restore receipt.
- **"Seed only" is not "dead".** The status distinguishes advanced vs seed-only (`protocol.ts:4072-4076`), but there is no dedicated "declared, never advanced or read in this season" marker or evidence row.
- **No evidence card.** The release ladder lists fairness, baselines, reference year, dominance, calibration, rankability, scoring and catalog but no layer guarantees (`release-evidence.ts:20-130`); `EvidenceCard` renders only its five sections (`evidence-card.tsx:757-813`).
- **No AI job view of layers.** `AIScreen` renders job logs and run counts, not layer names or checksums (`AIScreen.tsx:74-165`).
- **Density risk at 360 px.** The layer list is a two-column grid (`grid-telemetry.tsx:987`) and surrounding tables use `overflow-auto` (`:377`, `field-desk.tsx:754`), so narrow-width behaviour is not the single-column, no-overflow layout the prompt requires.

## Proposed UX

- **Reuse, do not rebuild:** lift the existing grouped layer list out of `GridTelemetryBoard` into a **Layers drawer** opened from the Farm map, keeping the same names, units, ranges, `seed only`/`advanced` status and channel weights. The Field desk keeps an identical read-only copy so Manual parity holds.
- **Layer list:** one row per declared name — plain name, unit, bounded `min–mean–max`, status word (`advanced`, `seed only`, `unavailable — not in this season`), and `w NN%` for channels. A focusable button toggles a focused-layer view only; a persistent sentence repeats "Display only — this does not change the farm."
- **Checksum row:** show the full hash in grouped characters with Copy, labelled "covers all layers and channels", plus a "before → after" pair after an action. Under it, the existing LOD note stays verbatim (`grid-telemetry.tsx:1049-1051`) so the estimate divergence is never reported as an error.
- **Snapshot detail:** open from the season/checkpoint menu; list each layer with a check, mark missing or seed-only rows explicitly, and state "9/9 layers included" before any Restore is enabled. Restore preview names which layers will be overwritten; the in-place receipt keeps "9/9 restored — checksum matches" with a link to Layer evidence.
- **Layer evidence card** in the Season report: four rows (allocation, advancement, hashing, persistence) each `pass / fail / unavailable`, plus an estimate-reconciliation row and a live-caller row. Reuse the `EvidenceDrawer`/`EvidenceSection` vocabulary (`evidence-drawer.tsx:218`) so states are word + icon, not colour.
- **Previews and receipts:** a spray action dialog names the layers it will touch and which stay unchanged; the journal/inbox entry repeats the checksum delta. No celebration on routine toggles; a soft level-2 check-off only on a completed restore.
- **Primary flow:** open Layers → read inventory → toggle one layer → take a spray action → compare before/after checksum → open checkpoint detail → restore → read the in-place receipt → open Layer evidence.

## Data and server needs

- Project a `LayerInventoryView` from `SpatialView.layers`, `qualityChannels`, `liveChecksum`, `checksumCovers`, `estimateLayers` and `namedLayers` (`protocol.ts:4241-4271`); it must already carry unit, status and weight so the UI never infers them.
- Add a prior-checksum field to the field projection so the drawer can show "before → after"; today only one checksum is published (`SpatialFieldView.checksum`, `protocol.ts:4137`).
- Expose the snapshot layer list and a restore preview/endpoint scoped to practice runs; the current projection explicitly defers this (`grid-telemetry.tsx:1064-1067`). The engine owns allocation, hashing and persistence (`src/farmbench/...`), so the UI displays results only.
- Publish the four guarantee verdicts as an evidence record attached to the run/season; no such row exists in `NOT_PUBLISHED_RELEASE_EVIDENCE` (`release-evidence.ts:20-130`).
- Redaction: none of these values are secret; layer names and ranges are safe to show. Do not surface raw internal layer ids as row labels — names already come from the engine (`SpatialLayerView.name`).

## Accessibility

- The drawer is a labelled dialog: focus moves to the first layer, Escape returns to the Layers button; each toggle is a real button with `aria-pressed` and a visible name matching its label.
- Status is a word in each row's accessible name (`seed only`, `advanced`, `unavailable`), never colour alone; the checksum word "covers all layers and channels" is text.
- Keyboard traverses the list, toggle, Copy and Restore preview; reduced motion turns the layer cross-fade into an instant swap and keeps the text identical.
- At 360 px the list becomes one column (name, value with unit, status) and the grouped hash wraps; no `overflow-auto` table is the only path to the inventory.
- Tabular figures for values and ranges; Copy exposes the full hash. Axe clean with the drawer open; 44 px targets for toggles and Copy.

## Player mental model and learnability

- **Prerequisites:** a map can hold several kinds of data at once; a checksum is a fingerprint of the whole toolbox, not just moisture.
- **Likely misconception:** "Moisture is the whole map." The grouped inventory plus the covering-checksum line correct it; the LOD note prevents the estimate count from looking like a missing layer.
- **First success:** toggle a non-moisture layer and watch the checksum move while the moisture layer stays named but unchanged.
- **Teaching order:** layer name → unit/range → status → channel weight → checksum → snapshot inventory → evidence rows.
- **Safe practice:** toggles are display-only; a practice-season restore is reversible from the original and never edits a published run.

## Usability risks

- **A seed-only layer is assumed live** — prevention: the status suffix and its explainer (`grid-telemetry.tsx:1021-1025`, `:1037-1040`); recovery: the advancement row in Layer evidence.
- **A truncated checksum looks like the whole hash** — prevention: show grouped full value with Copy, not `shortHash` alone; recovery: compare a copied pair in the receipt.
- **Trust risk: the checksum does not change after a visible edit** — prevention: before/after pair in the drawer; recovery: file a finding from Layer evidence with both hashes.
- **A snapshot missing a layer is silently restored** — prevention: inventory check blocks Restore; recovery: keep the original and list the missing layers.
- **A missing layer reads as zero** — prevention: `not allocated` occupies the value cell; recovery: the inventory check blocks a partial restore.
- **Disabled layer toggle with no reason** — prevention: unavailable layers stay listed with "unavailable — not in this season"; recovery: the evidence card explains why.

## Emotional experience and pacing

- **Before:** curiosity about what the map holds beyond moisture.
- **During:** calm exploration of a labelled toolbox; each row answers "what is this, what unit, is it alive?"
- **After:** confidence that covering checksum and snapshot inventory agree.
- **Peak and ending:** the snapshot restoring every layer is the peak; the ending is an auditable inventory. Remove the idea that the map is just moisture. Decisions stay level 1; restore gets a level-2 check-off only.

## Juice and feedback moments

- **Layer toggled** (level 1): the focused-layer highlight cross-fades; reduced motion: instant; sound: none.
- **Checksum changes** (level 1): the hash ticks from before to after with tabular figures; reduced motion: static pair; sound: none.
- **Snapshot restore** (level 2): layer rows check off in order; reduced motion: static list; sound: a soft click per layer, opt-in. No confetti, no shake.

## Open questions

- Which layers do students actually inspect — the three soil groups, the six channels, or the checksum alone?
- Should channel weights be visible in Guided Farm, or only in the Field desk/evidence view?
- Is a covering checksum meaningful to a student, or should the drawer lead with a plain "9 of 9 layers included" count?

## Acceptance criteria

- [ ] A student can open a Layers drawer from the Farm map without reading JSON or a tool name.
- [ ] Every declared layer and quality channel is listed with unit, range and status.
- [ ] Every declared name is allocated; none is silently missing or shown as zero.
- [ ] Changing a non-moisture layer changes the covering checksum while moisture stays named.
- [ ] A snapshot lists all included layers and a restore reports restored/total in place.
- [ ] A seed-only or unavailable layer is labelled, never shown as zero.
- [ ] The LOD estimate's extra arrays are explained as a deliberate divergence.
- [ ] Layer evidence rows read pass / fail / unavailable.
- [ ] Layer names use plain words with units; raw ids appear only in a disclosure.
- [ ] Toggles change display only; the drawn layer is highlighted, not mutated.
- [ ] The restore preview names overwritten layers before commitment; the receipt keeps restored/total.
- [ ] At 360 px the drawer is one column with no horizontal overflow and axe is clean.
- [ ] A test name exists: "change a nutrient layer and assert the checksum moves while moisture does not."

## Core dependencies (out of scope)

- Layer names, quality channels, allocation, per-cell advancement and hashing are engine-owned (`SpatialLayerView`, `protocol.ts:4064-4077`).
- Snapshot byte-for-byte persistence and restore are engine/run-store owned; the UI displays the inventory and the verdict (`grid-telemetry.tsx:1064-1067`).
- The LOD memory estimate and checksum computation are engine-owned; the UI only explains the divergence it is given.
- A checksum that genuinely fails to cover a layer is a core bug, not something the UI can repair; surface it as a finding.
