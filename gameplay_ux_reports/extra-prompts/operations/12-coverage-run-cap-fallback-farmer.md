# Coverage run-cap fallback - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/12-coverage-run-cap-fallback-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine has explicit run and cell caps, an acres-exact progress number and hard coverage invariants with a stable fallback note, but the dashboard has no coverage view, reason chip, percentage band or unavailable placeholder, so the player never sees any of it.

## What the prompt asks for

- Every coverage view states "full map", "percent only" or "map unavailable".
- The note names the cap that forced simplification - run count or cell count - never the raster resolution.
- The progress percentage stays the exact engine value whatever the map does.
- The cell-cap path shows an honest unavailable state, not a silent blank.
- The map never draws overlapping, unsorted or out-of-range coverage; a failed check is a visible, reportable result.
- The student learns that a simplified picture is not a wrong number.
- A Coverage detail drawer on a work-order card: map state, reason chip, percentage and a "What this means" line.
- A field-map legend note and, in Manual, a scheduler inspector with runs, cells, caps and resolution side by side.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Map state ("full / percent only / unavailable") | no | no | no | No component reads coverage; `workOrders` is `unknown[]` (`protocol.ts:1201`) and no frontend code reads `progressPct`, `doneAcres` or `zoneProgress` |
| Named reason for the fallback | no | no | no | The engine knows the reason (`work-orders.ts:1275-1296`) but the note only reaches `notices` (`scheduler/index.ts:1108-1123`), which no dashboard surface renders |
| Exact percentage regardless of map | partial | partial | partial | `doneAcresOf` and `derivedProgressPct` are acres-exact (`work-orders.ts:1327-1336`), and `progressPct` is published (`observe.ts:1660-1676`), but no UI shows it |
| Honest cell-cap unavailable state | no | no | no | The cell cap falls back to permille bands with a note (`work-orders.ts:1287-1297`); no placeholder exists |
| Invariants hold / visible report | partial | partial | partial | `assertCoverageInvariants` checks sorted, non-overlapping, in-range runs (`work-orders.ts:1406-1477`) and runs in state invariants (`invariants.ts:175`); a failure throws, with no player-facing report |
| Reason chip with cap value | no | no | no | Caps are constants (`work-orders.ts:878-889`) with no view model |
| Percentage band | no | no | no | No coverage bar component exists |
| Manual inspector (runs, cells, caps, resolution) | no | partial | no | `get_grid_status` pages cells at 25 and never dumps the raster (`grid.ts:144-160`), but it is a specialist tool with no curated entry |
| Map layer toggle | no | no | no | `farm-board.tsx` is a field treemap; there is no coverage layer |
| Report a bad map | no | no | no | No report action or coverage record exists in the frontend |

Legend: yes = present and complete; partial = present but incomplete, generic, or only on another surface; no = absent.

## Gaps

- `src/_astro/src/components/game/` has no Coverage drawer, band or placeholder. The only spatial surface is the field treemap (`farm-board.tsx`), which draws fields, not worked masks.
- The exact percentage is published per order (`WorkOrderObservation.progressPct`, `doneAcres`, `zoneProgress`, `observe.ts:1660-1676`) but the only order list in the UI is the equipment booking board showing status and due day (`equipment-desk.tsx:1145-1160`).
- The fallback note is routed into the live effect stream as `WORK_ORDER_MASK_FALLBACK` (`scheduler/index.ts:1108-1123`) and becomes a notice via `applyEffects` (`effects.ts:165-182`), but `TurnContext` has no notices field and the journal has no notices tab, so the player cannot read the reason.
- `get_grid_status` (`grid.ts:144+`) already exposes LOD ladder `[1, 5, 10]`, `lod.degraded`, `lod.warning`, cell and chunk counts and dirty zones, but it is an uncurated specialist tool (`action-catalog.ts:1250-1265`) hidden under "More chores" (`GameScreen.tsx:865-880`).
- There is no invariant banner or report path. A corrupt run list raises a `RangeError` inside the tick (`work-orders.ts:1406-1477`), which surfaces at best as a generic failed action.
- `src/_astro/src/game/field-pass-planner.tsx` plans stone and weed passes around load tolerances; it never mentions coverage, runs, cells or resolution.

## Proposed UX

- **Coverage note on the work-order card:** a small badge and one line, "Map simplified - over 512 coverage runs. Progress 62% is exact." or "Map unavailable - over 100,000 cells. Progress 62%."
- **Coverage detail drawer:** opened from the card; shows the map state, a reason chip ("run cap 512", "cell cap 100,000", "full detail"), the percentage band with "62% worked", the crew and machine that produced the mask, and a "What this means" line: "The picture is simplified; the number is the engine's exact worked share."
- **Percentage band:** a plain bar with the number, used whenever the map is simplified, so progress is never withheld with the picture.
- **Unavailable placeholder:** a bordered card that says the map cannot be drawn and why, never an empty box; the percentage and a report action remain.
- **Invariant banner:** "The map couldn't be drawn safely. Progress is unchanged - report this." with the order id and pass tick; the report keeps both.
- **Field-map legend note:** on the map, one line naming which layer is simplified and a toggle to percentage-only.
- **Manual inspector:** a small table for the selected order - runs, cells, run cap, cell cap, cell resolution - read from `get_grid_status`-style data, with a caption that resolution is not the fallback cause.
- **Reason honesty:** the note never says "low resolution" when a cap caused it; changing `cellM` alone does not produce a fallback note (`work-orders.ts:1287-1293` only rejects unsupported resolutions).
- Primary flow: notice the badge -> open the drawer -> read the reason chip and exact percentage -> toggle the map or read the band -> plan from the number -> report only if the invariant banner appears.

## Data and server needs

- Type `workOrders` as a `WorkOrderView` (`protocol.ts:1201`) carrying `progressPct`, `doneAcres`, `zoneProgress`, `coverage.doneRuns.length` and a derived `mapState: 'full' | 'percent_only' | 'unavailable'` with `mapReason: 'run_cap' | 'cell_cap' | 'unsupported_resolution' | 'mask_mismatch'`.
- Publish the cap constants and the encoded run/cell counts alongside the order, from `WORK_ORDER_MASK_RUN_CAP` and `WORK_ORDER_MASK_CELL_CAP` (`work-orders.ts:878-889`).
- Expose the fallback note as structured data rather than only a notice string (`scheduler/index.ts:1108-1123`), with `orderId`, `reason` and `passTick`.
- Add a `CoverageView` to `TurnContext` from `workOrderCoverageView` (`work-orders.ts:1387-1400`), which is already read-only and presentation-shaped.
- Surface `assertCoverageInvariants` outcomes as a recorded check result (`work-orders.ts:1406-1477`, `invariants.ts:175`) so the UI can report a failure instead of only throwing.
- Add a bounded grid-status read to the desks (`grid.ts:144-160`) so the Manual inspector does not need the raw specialist tool.
- Rasterization and cell addressing stay engine authority (`spatial/coverage.ts`); the UI renders only what the engine produces.

## Accessibility

- Detail state is text plus icon; the map is never the only source of progress.
- The percentage has a text alternative with units ("62% worked") and uses tabular figures.
- The reason chip is readable in grayscale and announced as "simplified because of the run cap", not by colour.
- The inspector table has headers, a caption and a keyboard path.
- Reduced motion: the map swaps to the band instantly; no redraw animation.
- Sound is opt-in and absent for fallback; a soft alert plays only on an invariant report.

## Player mental model and learnability

- **Prerequisites:** the student knows a map is a picture of worked area and a percentage is a number.
- **Likely misconception:** "The map got coarser, so my progress changed." The repeated "62% is exact" and the named cap correct it.
- **First success:** reading a simplified note and matching the percentage to the order card.
- **Teaching order:** percentage -> map -> simplified note -> reason chip -> unavailable state -> report.
- **Safe practice:** Practice mode; large orders can be inspected without risking real progress.

## Usability risks

- **The fallback is blamed on resolution** - prevention: the reason chip names the run or cell cap, and the inspector shows resolution unchanged beside it; recovery: a report keeps both numbers.
- **The cell cap returns a silent blank** - prevention: the unavailable placeholder is mandatory and the percentage always remains; recovery: the report action stays available.
- **A corrupt mask is drawn** - prevention: invariants gate the render (`work-orders.ts:1406-1477`); recovery: the banner replaces the map and keeps the order id and pass.
- **Trust risk - the percentage disagrees with the map** - prevention: the percentage is the engine value and the map is labelled a view; recovery: "Report a mismatch" keeps both.

## Emotional experience and pacing

- **Before:** curiosity about a big field.
- **During:** reassurance as one line explains the simplification.
- **After:** trust in the number even without the picture.
- **Peak and ending:** the peak is the map returning when an order shrinks; the ending is a clean detail state. Remove the suspicion that the game is hiding progress.

## Juice and feedback moments

- **Fallback note appears** (level 1): the reason chip stamps onto the coverage card with the cap value; reduced motion: static chip; sound: none.
- **Map returns to full detail** (level 2): the percentage band crossfades into the map at the same number; reduced motion: instant swap; sound: a soft reveal, opt-in.
- **Invariant report resolved** (level 2): the banner clears after the report is filed; reduced motion: instant clear; sound: a quiet confirmation, opt-in.

## Open questions

- Should the run and cell caps ever be visible to students, or only the reason in plain words?
- Is a percentage band enough, or should the fallback show a coarse zone-level map?
- Who receives an invariant report - the student, the teacher, or the operator?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Crossing the run cap produces a note that names the run cap and keeps the exact percentage.
- [ ] Crossing the cell cap produces an honest unavailable state, never a silent blank.
- [ ] The fallback note is resolution-independent - changing cell size alone does not trigger it.
- [ ] Coverage invariants hold after each commit, and a failure is visible and reportable.

## Core dependencies (out of scope)

- The engine owns coverage encoding, the run and cell caps and the fallback note (`scheduler/work-orders.ts`); the UI displays them.
- Rasterization and cell addressing are engine authority (`spatial/coverage.ts`); the map renders what the engine produces.
- Invariant checking is engine/scheduler behaviour (`state/invariants.ts`); the UI can only report its result.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/components/game/` has no Coverage drawer, band or placeholder. The only spatial surface is the field treemap (`farm-board.tsx`), which draws fields, not worked masks.
  - The exact percentage is published per order (`WorkOrderObservation.progressPct`, `doneAcres`, `zoneProgress`, `observe.ts:1660-1676`) but the only order list in the UI is the equipment booking board showing status and due day (`equipment-desk.tsx:1145-1160`).
  - The fallback note is routed into the live effect stream as `WORK_ORDER_MASK_FALLBACK` (`scheduler/index.ts:1108-1123`) and becomes a notice via `applyEffects` (`effects.ts:165-182`), but `TurnContext` has no notices field and the journal has no notices tab, so the player cannot read the reason.
  - `get_grid_status` (`grid.ts:144+`) already exposes LOD ladder `[1, 5, 10]`, `lod.degraded`, `lod.warning`, cell and chunk counts and dirty zones, but it is an uncurated specialist tool (`action-catalog.ts:1250-1265`) hidden under "More chores" (`GameScreen.tsx:865-880`).
  - There is no invariant banner or report path. A corrupt run list raises a `RangeError` inside the tick (`work-orders.ts:1406-1477`), which surfaces at best as a generic failed action.
  - `src/_astro/src/game/field-pass-planner.tsx` plans stone and weed passes around load tolerances; it never mentions coverage, runs, cells or resolution.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
