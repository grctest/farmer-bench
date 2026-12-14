# Zone-strip-geometry farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine maps zone acres to row strips with largest-remainder rounding, keeps headland at the tail and treats empty strips as neutral, but the dashboard shows no strip overlay, no zone table with rows and cells, no zero-row notice and no layout preview; strips appear only as raw numbers inside `get_grid_status` details.

## What the prompt asks for

- A Farm map Zone strip overlay with a Headland hatch, plus a zone list with acres and rows.
- A zone table: zone, acres, share, rows, cells and strip range, sortable by share.
- A layout preview in setup showing before and after strips with `strips + headland = field cells`.
- A zero-row chip: "Zone D is too small for a cell at this detail; it contributes nothing."
- A coverage total proving no cell is dropped or double-counted.
- Proportional mapping: 70/30 acres should look uneven, not split evenly.
- The last zone taking the remainder, and headland excluded from every strip.
- A Season report Strip geometry evidence card with pass, fail or unavailable per guarantee.
- Manual grid status and field layout reads, and an AI job view with strip row ranges and covered cells.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Strip overlay with row ranges | partial | partial | no | `farm-board.tsx:118` draws only acreage rectangles; no layer control exists |
| Zone table with acres, share, rows, cells | partial | partial | no | Zone records in the Office field desk show acres via `collectEntityRecords` (`records.ts:178`); rows and share are absent |
| Layout preview before/after | no | no | no | Zones are fixed at run creation (`field-zones.ts` `buildFieldZonesFromSamples`); no layout form exists |
| Zero-row zone notice | no | no | no | `zoneStripsForField` returns `[]` for a squeezed zone (`grid-tick.ts:425`); nothing surfaces it |
| Coverage total strips + headland = field | partial | partial | no | `get_grid_status` publishes `strips.zones` and `headlandRows` (`grid.ts:125`); raw key/values only |
| Proportional rows by acreage share | no | no | no | Largest-remainder allocation is engine-only (`grid-tick.ts:401`); invisible to players |
| Remainder to the last zone | no | no | no | Engine-only (`grid-tick.ts:420`); no display |
| Headland excluded from every strip | no | no | no | `headlandAcres` (`field-zones.ts:57`) is engine truth; the map has no hatch or legend |
| Zero-row zone neutral in rollups | no | no | no | `zoneMean` returns 1 for empty strips (`layers.ts:189`); no UI shows it |
| Strip geometry evidence card | no | no | no | `SeasonRecap` has no strip section (`season-recap.ts:295`) |
| AI job view with strip ranges | no | no | no | `JobView` has no spatial fields (`protocol.ts:419`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read reachable from More tools counts as partial); no = nothing in that mode.

## Gaps

- `src/_astro/src/game/view-model.ts:130` `fieldTiles` drops the zone array published by `observe.ts:3721`, so the map cannot draw zone bands even though the data reaches the client.
- `src/_astro/src/components/game/farm-board.tsx:118` has no layer model, no headland hatch and no legend; every field is a single acreage rectangle.
- `src/_astro/src/components/game/field-desk.tsx:160` hints skip array values (`scalarEntries`, `:120`), so strip ranges and covered cells cannot appear there.
- `src/farmbench/tools/registry/grid.ts:125` already returns per-zone strips with `startRow`, `startCol`, `rows`, `cols` and `coveredCells` plus `headlandRows`; the dashboard renders them as an unlabelled definition list.
- A zone with no rows is silently represented as an empty array (`grid-tick.ts:425`), and no component says "contributes nothing" or suggests raising detail or enlarging the zone.
- There is no field layout editing surface at all: zones are built once at run creation, so the "preview then confirm" loop has no host screen.
- `src/_astro/src/game/glossary.ts` has no "headland" or "strip" entry.
- The zone records in the Office show acres but not the share of the field, so a student cannot see 70/30 at a glance.

## Proposed UX

- **Zone strip overlay:** a Layers control on the Farm map with `Zones` and `Headland`. Zones draw as coloured full-width bands labelled with their row range, and headland draws as a cross-hatch with a legend entry and its acreage. A footer reads "Zones 24 rows · headland 2 rows · 26 rows total".
- **Zone table:** beside the map, one row per zone: zone, acres, share %, rows, cells, strip range. Sortable by share so 70/30 is obvious. A zero-row zone keeps its row with a `no cells` chip, not a deletion.
- **Layout preview (setup):** before the season starts, a before/after pair of strip diagrams, the totals line `strips 24 + headland 2 = 26 rows`, and a `No cell counted twice` stamp. `Save layout` is disabled while the totals do not reconcile.
- **Zero-row chip:** "Zone D is too small for a cell at 1 m. It contributes nothing to the field mean. Raise detail or enlarge the zone." with a link to the detail control.
- **Coverage total:** a persistent footer that adds zone cells plus headland cells and compares them to the field cell count, turning amber with the exact shortfall when they disagree.
- **Evidence card:** in the season recap, rows for Proportional rows, Remainder, Headland, Zero-row neutrality, Addressing and Settlement, each `pass`, `fail` or `unavailable`.
- **Primary flow:** open the field -> turn on Zones -> read the bands and the table -> inspect a zone -> (in setup) preview a layout -> reconcile totals -> confirm.

## Data and server needs

- Add per-zone strip geometry to the field projection in `TurnContext`: `{ zoneId, acres, sharePct, rows, cells, strips: [{ startRow, startCol, rows, cols }], neutral: boolean }` plus `headland: { rows, acres, cells }` and `coverage: { zoneCells, headlandCells, fieldCells, reconciles }`.
- Promote `grid.ts:125` `strips` from `get_grid_status` details to the typed context so the map and table share one source.
- If layout editing ships, add a setup route that calls the existing `createFieldZones`/`buildFieldZonesFromSamples` and returns a preview without committing; the UI never computes strips itself.
- Publish `neutral: rows === 0` explicitly so the zero-row chip is driven by data, not by a guess.
- Add the evidence rows to the season report route or compose them from the coverage payload.
- Keep acreage and headland rules engine-owned (`field-zones.ts`), including `ZONE_ACRES_TOLERANCE` (`:40`).

## Accessibility

- Zone strips use pattern, label and colour together; the zone table is the accessible alternative to the overlay.
- Row ranges are written as text (`rows 8-14`), not only drawn.
- The headland hatch has a legend entry with its acreage.
- Keyboard: cycle zones on the map and read each range; the table supports arrow navigation.
- Reduced motion: strips appear instantly rather than sliding into place.

## Player mental model and learnability

- **Prerequisites:** the student knows a zone is a part of a field measured in acres and that cells are small squares.
- **Likely misconception:** "Every zone gets the same number of rows." The overlay shows rows following the acreage share.
- **First success:** seeing 70/30 acres become visibly uneven strips with the row counts beside them.
- **Teaching order:** acres, rows, headland, zero-row handling.
- **Safe practice:** the layout preview happens in setup and is not committed until the season starts.

## Usability risks

- **Headland is double-counted** - prevention: the totals line `strips + headland = field`; recovery: the layout is blocked and the overlap is highlighted.
- **A tiny zone silently disappears** - prevention: the zero-row chip; recovery: adjust the zone or the detail.
- **Trust risk: strips look even while acres differ** - prevention: rows and share columns sit side by side; recovery: the evidence card.
- **Strips overlap** - prevention: an overlap check in the preview; recovery: the overlapping cells are highlighted and the layout cannot be saved.

## Emotional experience and pacing

- **Before:** designing a field with very different zone sizes.
- **During:** reading the strips and reconciling the totals.
- **After:** confidence that the map matches the acres.
- **Peak and ending:** the totals reconciling is the peak; the ending is a layout that fits. Remove doubt about hidden cells.

## Juice and feedback moments

- **Strips settle** (level 1): bands snap to rows; reduced motion: instant; sound: none.
- **Headland hatch** (level 1): the hatch draws once with its legend; reduced motion: static; sound: none.
- **Zero-row zone** (level 2): a small neutral chip with a reason; reduced motion: static; sound: one soft note, opt-in.
- **Layout confirmed** (level 2): the totals stamp `balanced`; reduced motion: static stamp; sound: a warm tick, opt-in.

## Open questions

- Should headland be visible by default or on demand?
- What minimum zone size should get at least one cell?
- Is a zero-row zone acceptable, or should setup warn earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Strip rows follow acreage shares and the last zone takes the remainder.
- [ ] Headland rows are excluded from every strip and shown in the totals.
- [ ] A zero-row zone is neutral in rollups and visibly labelled.
- [ ] No cell belongs to two zones, and the total equals the field.
- [ ] Strip ranges and covered cells are readable before the end of the phase.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- Zone geometry, strip building and cell addressing are engine-owned (`field-zones.ts`, `grid-tick.ts` `zoneStripsForField`).
- Acreage definitions and headland rules are engine-owned (`headlandAcres`, `ZONE_ACRES_TOLERANCE`).
- When a zone has no cells, the UI shows a neutral state rather than a guess.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/game/view-model.ts:130` `fieldTiles` drops the zone array published by `observe.ts:3721`, so the map cannot draw zone bands even though the data reaches the client.
  - `src/_astro/src/components/game/farm-board.tsx:118` has no layer model, no headland hatch and no legend; every field is a single acreage rectangle.
  - `src/_astro/src/components/game/field-desk.tsx:160` hints skip array values (`scalarEntries`, `:120`), so strip ranges and covered cells cannot appear there.
  - `src/farmbench/tools/registry/grid.ts:125` already returns per-zone strips with `startRow`, `startCol`, `rows`, `cols` and `coveredCells` plus `headlandRows`; the dashboard renders them as an unlabelled definition list.
  - A zone with no rows is silently represented as an empty array (`grid-tick.ts:425`), and no component says "contributes nothing" or suggests raising detail or enlarging the zone.
  - There is no field layout editing surface at all: zones are built once at run creation, so the "preview then confirm" loop has no host screen.
  - `src/_astro/src/game/glossary.ts` has no "headland" or "strip" entry.
  - The zone records in the Office show acres but not the share of the field, so a student cannot see 70/30 at a glance.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
