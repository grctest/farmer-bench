# Yield monitor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-04-yield-monitor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Info desk already tabulates strip-trial intervals with confidence and replicates, and harvest lots are attributed per field, but no pass yield is shown as an estimate with a band, no variety comparison exists, and nothing connects a yield monitor to a decision.

## What the prompt asks for

- Buy and install a field-bound yield monitor with price, accuracy, install hours and lifetime visible.
- Show a noisy yield estimate with a published error band - never false precision or hidden truth.
- Make the estimate change a real decision: a strip-trial read, a harvest-location choice or a variety comparison.
- Price the device honestly in NAV, keep it through the year boundary, and leave canonical yield truth untouched.
- Refuse duplicate or unbound installs without taking cash.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Monitor in a shop with price, accuracy, install hours, lifetime | no | no | no | No sensors tab in the shop (`shop-dialog.tsx:8-33`); `buy_sensor` is a humanised specialist form (`action-catalog.ts:1250-1264`) |
| Field-bound install with unique id | partial | yes | partial | Field devices require `field_id` and get `SEN-...` ids (`info-economy.ts:305-311`, `371-380`); no field picker metadata |
| Duplicate or unbound install refused without cash | partial | partial | no | `DUPLICATE_SENSOR` and `VALIDATION_ERROR` from the engine (`info-economy.ts:305-340`) surface only as a banner sentence |
| Pass yield estimate with band and monitor-backed chip | no | partial | no | Harvest lots show quantity, grade and moisture as realized values (`crop-desk.tsx:568-660`, `harvest-attribution.ts:115-162`); the Info desk can band a selected record (`info-desk.tsx:399-453`) but no estimate or chip exists |
| Variety comparison with a plain verdict | no | no | no | "Variety" appears only as a crop-desk record filter word (`crop-desk.tsx:35-37`) |
| Strip-trial card with interval, confidence and what would raise it | partial | partial | no | The Info desk table shows interval, confidence and replicates (`info-desk.tsx:794-842`, `sensor-plan.ts:342-375`); no per-year versus pooled split and no advice |
| Harvest-location suggestion | no | no | no | The plan queue never contains a harvest-order suggestion; `suggestions.ts` only offers a generic harvest chore |
| Honesty: estimate labelled, hidden truth never shown | partial | partial | no | Advice cards carry an `estimate` badge (`market-depth.tsx:504-507`); harvest numbers carry no estimate marker at all |
| Persist and count residual once in NAV | partial | partial | no | Sensors persist in `info.sensors`; a `sensors` NAV bucket exists (`observability.ts:1417`) but no `residualCents` is published (`info-desk.tsx:246-264`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No pass-yield card: the only harvest numbers are the realized lot rows (`crop-desk.tsx:568-660`), with no band, confidence word or monitor-backed chip, so the monitor's precision benefit is invisible.
- The strip-trial table flattens the result: `get_trial_results` returns per-year and pooled estimates (`info-economy.ts:1028-1057`), but the UI prints one interval and a raw confidence number (`info-desk.tsx:826-837`).
- Confidence is a bare number with no label (`low / moderate / high / none`) and no "what would raise it", although the prompt defines exactly that teaching moment.
- No variety comparison exists; a student cannot see `bands overlap` versus `bands separated`, the single most important honesty lesson in the feature.
- No harvest-location suggestion, so the estimate changes no plan.
- The monitor's noise multiplier feeds strip-trial and scouting reads (`info-economy.ts:949-955`, `info-sensors.ts:185-203`) but the UI never cites the device for a band.
- The "too little data" failure is rendered as `not published` cells rather than "Confidence: none - 0 of 3 years complete".
- No purchase path: the public sensor JSON includes the yield monitor (`catalog/data/sensors/sensors.json`) but the shop has no row and the trial card has no Buy link.

## Proposed UX

- **Shop -> Sensors & Information:** a monitor card - "Combine yield monitor", $420, "per-pass yield with a band", "one field", 2 owner hours, ~10-year life - plus the honesty line "you see an estimate, not the true yield".
- **Field detail -> Sensors strip:** a monitor chip with the last pass estimate, band and confidence word; the strip is the home for install, replace and expire.
- **Pass yield card after harvest:** `182 bu/ac ± 14 · moderate`, a `monitor-backed` chip, the pass date, and the canonical lot quantity beside it labelled "settled" so the estimate and the truth are visibly different rows.
- **Variety comparison table:** rows per variety with estimate and band, and a verdict line - "No clear difference - bands overlap" or "B looks higher - bands separated" - plus a one-line explanation of what would separate them.
- **Strip-trial card:** per-year rows and a pooled row, an 80% interval, a confidence label, and "what would raise confidence: 2 more years or 1 more replicate".
- **Harvest-location suggestion** in the plan queue: "Harvest field B first - estimated yield is higher and its window is shorter", with the numbers behind it.
- Primary flow: harvest -> pass estimate with band -> monitor offer -> install on field -> next pass narrower -> compare two varieties -> verdict -> plan the harvest order.

## Data and server needs

- A `PassYieldView`: estimate, band, confidence word, unit, field, pass day and whether the monitor contributed.
- A `VarietyComparisonView` built from trial estimates: per-variety estimate and interval plus a computed overlap verdict.
- A `TrialEstimateView` that keeps per-year and pooled estimates separate, with an interval, a confidence label and the replicates still needed (`stripTrialEstimate`, `info-economy.ts:1049-1057`).
- A `HarvestOrderSuggestion` exposing the estimate and window behind the recommendation.
- `residualCents` per monitor in the NAV projection (`observability.ts:1417`; `info-desk.tsx:532-537`).
- Protocol: add these to the crop/info desk projections (`protocol.ts:943`) without touching canonical yield settlement.

## Accessibility

- Every estimate pairs a number, a band and a word; units follow the crop and use tabular figures.
- Variety verdicts and confidence labels are text first, never colour-only.
- Any bar or interval chart carries a text summary row.
- The install dialog traps focus, announces the purchase, and returns focus to the monitor chip.
- Reduced motion disables bar growth; intervals appear at final width.

## Player mental model and learnability

- **Prerequisites:** the student knows yield is measured per field and that varieties can differ.
- **Likely misconception:** the monitor reveals true yield. The honesty note and a band on every estimate must say otherwise, and the settled lot row stays visibly separate.
- **First success:** install on one field, read one pass with its band, then compare two varieties and get a verdict.
- **Teaching order:** pass estimate, the band, variety comparison, strip-trial confidence.
- **Safe practice:** comparisons are non-committal and the canonical harvest record is untouched by the device.

## Usability risks

- **Reading overlapping bands as a winner** - prevention: the plain verdict "no clear difference - bands overlap"; recovery: an explanation of what would separate them.
- **Installing with no field** - prevention: the picker explains the one-field binding; recovery: choose a field without losing the form.
- **Installing a duplicate monitor** - prevention: the picker shows the existing device; recovery: no cash taken with a link to it.
- **Treating a trial as conclusive with no replicates** - prevention: "Confidence: none - 0 of 3 years complete" with what is needed; recovery: wait for more years.

## Emotional experience and pacing

- **Before:** curiosity - "my own numbers".
- **During:** analytical satisfaction comparing varieties side by side.
- **After:** better harvest choices and humility about noise.
- **Peak and ending:** a separated variety comparison is the peak; the pooled trial result is the ending. Remove false confidence.

## Juice and feedback moments

- **Pass yield** (level 2): the estimate counts in with its band drawn around it; reduced motion: final values; sound: combine rumble, opt-in.
- **Variety verdict** (level 1): the verdict line resolves to "bands overlap" or "B looks higher"; reduced motion: same text; sound: none.
- **Strip trial pooled** (level 3, first pooled result only): the interval tightens across years; reduced motion: final interval; sound: none.

## Open questions

- Will students read "bands overlap" as "no difference" or as "maybe a difference"?
- How many passes before an estimate feels usable?
- Should the monitor ever influence the sale, or only next year's plan?

## Acceptance criteria

- [ ] A student can buy, install and read a monitor without reading JSON or a tool name.
- [ ] Yield is always an estimate with a band; hidden truth is never shown.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] The estimate changes a real variety, strip-trial or harvest decision.
- [ ] The purchase posts once, persists through the year boundary and is counted once in NAV.
- [ ] The canonical yield record is visibly unaffected by the device.

## Core dependencies (out of scope)

- Hidden yield draws, noise multipliers, strip-trial statistics and residual valuation are engine-owned; the UI displays only published estimates and bands.
- Sensor catalog rows are content; the UI reads them.
- Harvest yield settlement is owned by the crop system; the monitor observes it but cannot change it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - variety chooser
- **Still open** (this report's own Gaps):
  - No pass-yield card: the only harvest numbers are the realized lot rows (`crop-desk.tsx:568-660`), with no band, confidence word or monitor-backed chip, so the monitor's precision benefit is invisible. - still open
  - The strip-trial table flattens the result: `get_trial_results` returns per-year and pooled estimates (`info-economy.ts:1028-1057`), but the UI prints one interval and a raw confidence number (`info-desk.tsx:826-837`). - still open
  - Confidence is a bare number with no label (`low / moderate / high / none`) and no "what would raise it", although the prompt defines exactly that teaching moment. - still open
  - No variety comparison exists; a student cannot see `bands overlap` versus `bands separated`, the single most important honesty lesson in the feature. - _likely addressed - verify_ (wave: "variety chooser")
  - No harvest-location suggestion, so the estimate changes no plan. - still open
  - The monitor's noise multiplier feeds strip-trial and scouting reads (`info-economy.ts:949-955`, `info-sensors.ts:185-203`) but the UI never cites the device for a band. - still open
  - The "too little data" failure is rendered as `not published` cells rather than "Confidence: none - 0 of 3 years complete". - still open
  - No purchase path: the public sensor JSON includes the yield monitor (`catalog/data/sensors/sensors.json`) but the shop has no row and the trial card has no Buy link. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
