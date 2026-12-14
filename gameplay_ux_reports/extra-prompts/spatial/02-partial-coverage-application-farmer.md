# Partial-coverage application - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine rasterizes zone-scoped passes into a worked mask (`work-orders.ts:924-1045`), the spray form accepts zone scope and a buffer argument (`field-work.ts:240-278`, `:374`), and the manure wizard already warns on setbacks (`manure-plan.ts:192-207`), but the dashboard has no coverage mask, buffer hatch, rate card, drift card, pest-movement card or Partial-coverage evidence card.

## What the prompt asks for

- Coverage masks, zone acreage and setback geometry readable before a half-field pass is requested.
- The painted mask is the mask that receives product; it is never silently discarded.
- A half-field pass at double rate raises N, P and K only in worked zones and burns locally.
- Manure and spray stay out of setbacks even on a partial pass.
- Over-spray burns only the over-sprayed zone, and pest pressure moves to a named neighbour rather than vanishing.
- Wind and hail shift which cells receive spray, shown first as a forecast then as an actual.
- A season report with pass, fail or unavailable for coverage, deposits, buffers, spray, weather and pests.
- Farm-map Coverage mask, Buffer hatch and Drift arrow layers; application dialog with rate and mask; zone cards; a journal receipt.
- A rate card with the plain sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it".
- A pest movement card that names both zones and a count, plus a weather strip and an evidence card.
- Before commitment: worked acres, blocked acres, projected local nutrient and burn, expected pest movement and cost.
- After commitment: "Fed 10 of 20 acres at 2x. Buffer blocked 1.2 acres. 4 cells burned. Pests moved to Zone B: +12."
- Warnings for wind direction and for a mask that includes buffer cells; never hide blocked or unworked cells.
- Progression from whole-field work with a fence icon, through brush/buffer/rate, to drift, pest movement and evidence.
- Recovery: clip or redraw a buffered mask, never apply silently when no mask was received, show unavailable zone reads, keep an actual that beat the forecast.
- Crew walks the painted mask, auto-repeat never expands it, and an unfinished mask stays visible.
- Accessibility: pattern plus label plus color, keyboard painting, acres/product/ppm units, reduced motion, and first-use explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mask, zone acreage and setback before a pass | partial | partial | partial | Field acres appear in pickers (`manure-spread-wizard.tsx:157-170`); zones are published (`observe.ts:1005-1015`) but not rendered; setbacks are checked only in the manure plan (`manure-plan.ts:192-207`) |
| Mask carried through to product placement | partial | partial | partial | `zoneId`/`zones` args exist on field tools (`field-work.ts:240-278`) and are rasterized per zone (`work-orders.ts:979-1045`); the UI offers a free-text id with no zone picker (`action-dialog.tsx:536-549`) |
| Local nutrient gain and burn | no | no | no | No per-zone deposit or burn is published; `FieldObservation` has no coverage or burn fields (`observe.ts:942-1233`) |
| Buffers keep product out | partial | partial | partial | `bufferM` is an optional spray ticket (`field-work.ts:374`); the manure wizard lists setbacks and warns (`manure-spread-wizard.tsx:130-149`); glossary defines Setback (`glossary.ts:409-415`) |
| Over-spray damage local to its zone | no | no | no | Over-rate phytotoxicity settles per field (`crop-operations.ts:974-992`); no zone split is shown |
| Pest pressure moves to a named neighbour | no | no | no | Pest pressure is a per-field observation; the pest desk only uses `zone_id` as a prefill key (`pest-desk.tsx:76-86`) |
| Drift forecast then actual | partial | partial | partial | `sprayDriftDecision` can refuse with `DRIFT_RISK_EXCEEDED` (`field-work.ts:391-415`; `application-constraints.ts:33-67`); no drift card exists in the UI |
| Application receipt | partial | partial | partial | `journal-panel.tsx:202-222` exposes raw `details`; no worked/blocked/burned reconciliation |
| Partial-coverage evidence card | no | no | no | The season recap has no spatial section (`season-recap.ts:295-303`) |
| Crew mask preview and unfinished remainder | no | no | no | Work orders surface in equipment/machine dossiers, not as mask previews (`equipment-desk.tsx:450-478`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- There is no map painting surface. `FarmBoard` draws field rectangles (`farm-board.tsx:118-235`); no component accepts a cell brush, and nothing in `src/_astro/src/game` computes a worked fraction.
- Zone ids are unbrowsable. `ZONE_SCOPE_PROPERTIES` tells the player to get ids from `get_zone_detail` (`field-work.ts:244`), yet `entity-options.ts` has no zone source; the form falls back to a text input (`action-dialog.tsx:536-549`).
- Buffer results are not reconciled. `bufferM` is sent on the ticket, but the receipt does not report blocked acres, and only the manure wizard reads setback distances from field records.
- Drift is a gate, not a story: the refusal code is shown, but there is no forecast card, no actual-cells list and no estimate-to-actual transition.
- Pest movement is invisible. The engine tracks per-field pressure; the UI has no from-zone/to-zone movement card and no neighbour note.
- Coverage simplification is only a notice. Exceeding `WORK_ORDER_MASK_CELL_CAP` (100,000 cells) or `WORK_ORDER_MASK_RUN_CAP` (512 runs) emits a `WORK_ORDER_MASK_FALLBACK` notice (`work-orders.ts:881-913`; `scheduler/index.ts:1108-1122`), which lands in the alerts tab as a plain sentence (`observe-views.ts:4527-4578`) and never on the pass receipt.
- The worked fraction is not the receipt denominator. The work-order observation exposes `acres`, `doneAcres` and `zoneProgress` (`observe.ts:1672-1700`), but no frontend component reads `doneAcres` or `zoneProgress`.
- No evidence card exists for coverage, deposits, buffers, spray, pests or weather.

## Proposed UX

- **Coverage mask layer.** A "Coverage" toggle on the farm map draws worked cells outlined, unworked cells neutral, and a worked-fraction chip ("50% · 12.0 of 24.0 ac") that matches the eventual receipt. Painting happens in a focused field view, not on the whole-farm treemap.
- **Buffer hatch.** Protected cells are cross-hatched with the label "buffer" and the setback distance in metres; the brush refuses them with a one-frame hatch flash and a "protected" label, never a silent skip.
- **Rate card.** Beside the mask: product per acre, total product, and the sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it." A segmented control offers 0.5x, 1x, 2x with the total held constant when "Match total" is on.
- **Drift card.** In the spray dialog: downwind arrow, cells likely to receive drift, an "estimate" label; after the pass the same card reads "actual" with the cells that received deposit.
- **Zone summary.** A compact table of zone, acres, worked acres, nutrient delta and burn count, sortable by worked acres.
- **Pest movement card.** "From Zone A to Zone B · +12" with both zones named and a link to each zone card; a disappearing badge without a source is a bug.
- **Weather strip.** Today's wind and hail with "hail day: spray outcome may differ" when relevant.
- **Application receipt.** In the journal: worked acres, blocked acres, burned cells, pest movement, cost, and a "settled" tag on engine values; raw details stay one disclosure down.
- **Evidence card.** In the season recap: coverage truth, local deposit, buffers, spray and pests, weather, settlement, each pass / fail / unavailable with a reason and an evidence link.

Primary flow: open the field → read the weak strip, creek buffer and pest badge → press "Feed the weak rows" (half at 2x) or paint → read worked/blocked/projected/burn/drift/cost → Review → Apply → read the receipt → follow the pest movement → open the evidence card.

## Data and server needs

- A per-application coverage summary on the work order or turn result: worked acres, worked fraction, blocked buffer acres and simplification state (`WorkOrderObservation` at `observe.ts:1672-1700` has no coverage field).
- Per-zone deposit and burn deltas from the grid Night close (`grid-tick.ts:954-1082` computes zone means; only `qDayByZone` is surfaced through `get_grid_status`, `grid.ts:118`).
- Pest movement rows from zone A to zone B with counts, or an explicit "no movement" row.
- Drift forecast and actual cell counts with an estimate/actual flag; `sprayStop.driftDecision` already carries `proceed`, `code`, `risk` and `tolerance` (`observe.ts:1219-1235`).
- Zone options in `entity-options.ts` sourced from `get_zone_detail` (`observability.ts:1224-1300`), so forms stop asking for raw ids.
- A `PartialCoverageEvidenceView` in `protocol.ts` and a section in the season recap (`season-recap.ts:19-40`).
- Keep `spatialCellM` and the coverage numbers in the redacted provenance (`redact.ts:21-40`); they are not seeds.

## Accessibility

- Mask and buffer use pattern plus label plus color, never tint alone; the legend names each pattern.
- Keyboard painting: arrows move the brush, shift extends, `B` toggles the buffer overlay, plus/minus changes rate; a live region announces worked acres and blocked cells.
- Units are acres (one decimal), product units and ppm; the worked fraction is a percentage with the underlying acres one line down.
- Reduced motion freezes the drift arrow and turns spray particles into a static outline; sound is opt-in and never the only channel.
- The zone table is a real table with header cells, and the map has a table-view twin listing the same cells.

## Player mental model and learnability

- **Prerequisites:** the student knows a field is not uniform and that some areas near water are protected.
- **Likely misconception:** "Half at 2x equals whole at 1x." The rate card must show equal totals and unequal concentration before the comparison.
- **First success:** painting a mask and watching the buffer refuse the paint.
- **Teaching order:** paint a mask → meet the buffer → set the rate → read the receipt → follow the pest movement.
- **Safe practice:** a practice field; the mask is not saved unless confirmed, and the pass can be cancelled before commit.

## Usability risks

- **A whole-field average hides a local burn** - prevention: per-zone rows and burned-cell counts; recovery: open the Burn layer.
- **The player assumes the buffer was spread** - prevention: blocked acres appear before and after the pass; recovery: re-read the receipt against the zone summary.
- **Trust risk: the pest badge drops without a source** - prevention: the movement card names both zones and the count; recovery: inspect both zone cards.

## Emotional experience and pacing

- **Before:** care for the land and the creek.
- **During:** precision - small, deliberate decisions about where the product goes.
- **After:** satisfaction when only the weak rows changed; alertness when pests move.
- **Peak and ending:** the receipt reconciling worked, blocked and burned is the peak; the ending is a field healthier where it needed it. Remove the feeling that the map is decorative.

## Juice and feedback moments

- **Mask snaps** (level 1): cells click into the mask; reduced motion: instant; sound: a soft click.
- **Buffer refuses** (level 1): the hatch flashes once with a "protected" label; reduced motion: label only; sound: none.
- **Receipt reconciles** (level 2): worked, blocked and burned tiles stack into one balanced line; reduced motion: static; sound: one settling note.
- **Pests move** (level 2): a small arrow runs between zone cards; reduced motion: static badge; sound: a low warning, opt-in.

## Open questions

- Should drift be shown as a forecast before the pass or only as an actual afterwards?
- How much pest ecology can a student understand without a lesson?
- Is the half-field preset the right first teaching, or should free painting come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only worked cells gain product; buffer cells never gain product on a partial pass.
- [ ] The worked fraction, not the whole field, is the denominator shown in the receipt.
- [ ] Over-rate spray damage appears only in over-sprayed zones.
- [ ] Pest pressure moves to a named neighbour zone rather than disappearing.
- [ ] Weather drift is labelled an estimate before the pass and listed as actual cells after it.
- [ ] The evidence card has pass, fail or unavailable rows for coverage, deposits, buffers, spray and pests, and weather.

## Core dependencies (out of scope)

- Coverage rasterization, buffer masks, pest spread and drift are engine-owned (`coverage.ts`, `application-constraints.ts`); the UI displays their results.
- Weather values and the hail swath are engine-owned (`weather-field.ts`); the UI never invents a forecast.
- Any value the engine does not publish keeps an honest unavailable state instead of an estimate.
- Multi-zone deposit accounting at settlement needs engine support before the receipt can reconcile exactly.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - There is no map painting surface. `FarmBoard` draws field rectangles (`farm-board.tsx:118-235`); no component accepts a cell brush, and nothing in `src/_astro/src/game` computes a worked fraction.
  - Zone ids are unbrowsable. `ZONE_SCOPE_PROPERTIES` tells the player to get ids from `get_zone_detail` (`field-work.ts:244`), yet `entity-options.ts` has no zone source; the form falls back to a text input (`action-dialog.tsx:536-549`).
  - Buffer results are not reconciled. `bufferM` is sent on the ticket, but the receipt does not report blocked acres, and only the manure wizard reads setback distances from field records.
  - Drift is a gate, not a story: the refusal code is shown, but there is no forecast card, no actual-cells list and no estimate-to-actual transition.
  - Pest movement is invisible. The engine tracks per-field pressure; the UI has no from-zone/to-zone movement card and no neighbour note.
  - Coverage simplification is only a notice. Exceeding `WORK_ORDER_MASK_CELL_CAP` (100,000 cells) or `WORK_ORDER_MASK_RUN_CAP` (512 runs) emits a `WORK_ORDER_MASK_FALLBACK` notice (`work-orders.ts:881-913`; `scheduler/index.ts:1108-1122`), which lands in the alerts tab as a plain sentence (`observe-views.ts:4527-4578`) and never on the pass receipt. - likely addressed - verify (Work Orders desk with coverage receipt)
  - The worked fraction is not the receipt denominator. The work-order observation exposes `acres`, `doneAcres` and `zoneProgress` (`observe.ts:1672-1700`), but no frontend component reads `doneAcres` or `zoneProgress`.
  - No evidence card exists for coverage, deposits, buffers, spray, pests or weather.
- **Verification:** 2026-12-13 wave audit (area plan wave status); spot-checked in source: the Work Orders coverage receipt renders worked vs planned acres, map state and WORK_ORDER_MASK_FALLBACK notices with caps (`coverage-receipt.tsx:88-140`); mask simplification itself is still only a notice.
