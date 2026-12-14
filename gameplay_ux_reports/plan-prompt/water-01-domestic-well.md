# Domestic well - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-01-domestic-well.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk already renders well/source rows, capacity gauges, the drought band, rights and the winterisation/burst surfaces, and the irrigation pass wizard previews mm, litres, kWh and cents; but the well is not a place (no map card, detail screen or field chip), the right cannot be renewed in place, and setbacks never surface before an order.

## What the prompt asks for

- A `Water` card and Well detail screen where the well reads as a character: flow, annual limit, reliability, energy tariff, condition and a `Running`/`Drought-limited`/`Winterised`/`Burst` pill.
- Daily capacity used/total with minutes left today, and annual limit used/remaining, each as a bar with the number and unit beside it.
- A drought banner naming the severity, the well's cut and one plain sentence about today's delivery.
- A `WELL-<field>` right card: field, acres, expiry year, remaining ML and an in-place `Renew`.
- A water chip on every field card and an irrigation dialog with source comparison and a full preview (mm, litres, kWh, cents, stage weight, limit after, capacity after, drought cut, yield protected).
- A winterisation panel (day-280 deadline, days left, per-field status, `Winterise all` with cost and crew) and a burst banner (line, repair window, cost, `Repair now`).
- A setback map for well, house and surface water with a warning when an application rate breaches a limit.
- Suggestion cards, inbox receipts and journal lines carrying the settled numbers.
- Plain rejections that keep the farm unchanged and name the next action.
- Workers/automation: irrigation and winterisation as work orders, a controller card that never hides the manual action, and an AI view of source, litres and cents.
- Accessibility: keyboard path, icon+text states, units and tabular figures, a data-table alternative for bars, reduced motion, and glossary tooltips for LPM/ML/kWh.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Well/source facts: flow, limit, reliability, tariff, status | partial | partial | no | `water-desk.tsx:565-608` source rows via `waterSources` (`water-plan.ts:100-171`); reliability gauge `590-602`; no condition, test date or status-pill vocabulary |
| Capacity and annual-limit bars | partial | partial | no | `capacityStatus` (`water-plan.ts:180-233`); gauges `water-desk.tsx:488-538`; today's well capacity is a farm-wide sum of `waterBudget.wellCapacityLpm` compared to `limit/365` (`water-desk.tsx:333-342`) |
| Drought cut explained | partial | partial | no | `droughtBand` (`water-plan.ts:819-846`) and gauge (`water-desk.tsx:546-556`); `waterService.droughtSeverity` and `nextRejectionReason` are published (`observe-alerts.ts:3391-3440`) but unread in `src/_astro` |
| Right card: field, acres, expiry, remaining, Renew | partial | partial | no | `waterRightLines` (`water-desk.tsx:189-233`) and renewals table `733-825`; no renew control; `buy_water_right` only as a quick action `421-430` |
| Field water chip | no | no | no | `FieldTile` carries id/label/crop/stage/acres only (`view-model.ts:32-38`; `fieldTiles` `130-147`) |
| Water card on the farmstead map | no | no | no | `farm-board.tsx:144-314` draws field rects, herd buttons and building buttons only |
| Irrigation dialog with comparison and full preview | partial | partial | no | `irrigation-pass-wizard.tsx:275-349` preview, `456-486` source buttons, `243-273` budget strip; no per-source deliverable mm; confirm opens the generic form (`226-241`, `372`) |
| Well detail screen | no | partial | no | Records browser `water-desk.tsx:1216-1305`, details `1261-1304`; `get_water_status` (`water.ts:115`) only reaches the inbox |
| Winterisation panel | partial | partial | no | `water-desk.tsx:890-1011`; infrastructure block `observe-views.ts:2330-2352`; checklist `water-plan.ts:620-676`; overdue alert only (`observe-alerts.ts:1191-1210`) |
| Burst banner and repair | partial | partial | no | `water-desk.tsx:466-482`; cost text `947-951`, `997-1008`; `repair_burst_pipe` (`infrastructure.ts:626`) |
| Setback map | no | no | no | `fieldWaterSetbackCheck` (`water-rights.ts:1393`) is called only inside the order gate (`field-work-irrigation-gates.ts:85-110`) |
| Journal/inbox receipt | partial | partial | partial | Journal lines in localStorage (`language.ts:78-152`); inbox is `SessionDetail.inbox` (`protocol.ts:1250-1254`) |
| Rejection with one reason and next action | partial | partial | no | `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3097-3114`) and enabling tool `3116-3127`; the client shows a generic outcome banner |
| AI water view with source, litres, cents | no | no | partial | `decision-trace.ts:3-18` maps `irrigate_field` to water; raw transcript on the run detail (`RunDetail.tsx:553`); no per-call litres/kWh/cents |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- The well is a row, not a place: flow, limit, tariff, acres and expiry sit in a flat `FieldList` (`water-desk.tsx:270-285`) beside river and pivot rows; condition, last test and the right's field never group into one dossier.
- Today's well capacity is a farm-wide sum compared to `limit/365`, not the field's own `wellCapacityMm` (`water-rights.ts:286`) minus pumped-today mm that the gate compares (`water-rights.ts:643-780`).
- `waterService` is fully projected per field - source, flow per hour, tariff, reliability, curtailment, status, next rejection code and reason, expiry, enabling tool (`observe-alerts.ts:3391-3440`) - and no component reads it.
- No in-place renewal: the renewals table lists days left and fee but offers no action; buying again is a quick action whose `sourceId` is free text because `entity-options.ts:46-57` has no water-source options.
- No water on the map or field card, so the well is invisible until Office -> Water is opened (`office-dialog.tsx:122-126`).
- Setbacks are checked only at order time; the player never sees "inside 30 m of the wellhead" before choosing a depth.
- Drought is one gauge with no sentence and no well-specific cut; the river and well read identically.
- The winterisation deadline lives only in the frost card and an overdue alert; it is not a named deadline (`namedDeadlines` `observe-alerts.ts:506-538` carries contracts and filings).
- The burst banner shows an id and an estimate; the affected field and days left appear only if a record publishes `repairWindow` (`water-plan.ts:649-662`).

## Proposed UX

- **Water card (farmstead map, under the herd row):** one compact tile per source with a `WELL`/`RIVER` glyph, id, status pill, one fact line "150 LPM · 25 ML/yr · 12¢/kWh" and a thin capacity bar "18.4 / 25 ML". Selecting it opens the Water desk focused on that source; empty state uses the prompt's sentence.
- **Well detail (Water desk right pane):** header with pills, six facts (flow, annual limit, reliability in words plus %, tariff, condition, last test), then the capacity card with daily used/total and "about N minutes left today", annual used/remaining; every bar prints its number and unit and has a table toggle.
- **Drought banner:** band, the well's % of normal, and the prompt's sentence; when a source is unavailable it quotes `nextRejectionReason` and offers the enabling tool as a button.
- **Right card:** `WELL-2`, field chip, "40 of 55 acres covered", expiry as year and days, remaining ML, and `Renew` (opens `buy_water_right` pre-filled with field and source) when days left fall under a season.
- **Irrigation dialog:** the existing 3-step wizard with a source row per option showing deliverable mm today, tariff and cents for this pass, so well and river compare side by side; the binding limit is named; confirm opens the form with the same prefill.
- **Winterisation panel:** `Day 280`, days left, per-field rows (`not started`, `done`), `Winterise all` with 6,000¢ and crew, and a receipt when done.
- **Burst banner:** line, field served, `irrigation blocked`, repair-window days, cost and `Repair now`.
- **Setback strip:** distance to well, house and surface water with the rule ("inside 30 m of the well: keep the pass under 15 mm") and the efficiency consequence, so the penalty is explained rather than hidden.
- **Field chip:** a droplet with "12 mm · 0.9 ML left" or "No right" on every field card and map tile.
- Primary flow: map Water card -> well -> capacity -> `Irrigate` -> wizard (field, mm, source) -> preview -> confirm -> journal line and receipt.

## Data and server needs

- Read the already-projected `waterService` (`observe-alerts.ts:3391-3440`) and `waterBudget` (`3296-3352`) on each field; the header needs no new route.
- Type `TurnContext.fields` (`protocol.ts:1199`) instead of `readonly unknown[]`.
- Add a typed `water` block to `DeskViews` (`protocol.ts:931-962`) with sources, rights, renewals, energy month-to-date and winterisation; `infrastructure` is still `unknown` (`protocol.ts:935`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) usage for `irrigate_field`, `buy_water_right`, `winterise_irrigation` and `repair_burst_pipe` with mm, litres, kWh, cents, limit after, capacity after and drought cut; dry-run details already flatten tool data and drop seed keys (`preview-details.ts:5-75`).
- Publish renewal reminders into `SessionDetail.inbox` (`protocol.ts:1253`) before expiry, not only as a table column.
- Keep drought severity labelled as an advisory projection (`observe.ts:3529` lists `waterBudget.irrigationWindowAdvice`), never as a settled number.
- Reuse `WATER_REJECTION_SENTENCES` client-side so the reason and next action match the engine's first refusal.

## Accessibility

- Keyboard path: map Water card button -> desk source row -> right card `Renew` -> wizard steps -> confirm, with `fb-focus` rings and the dialog focus trap (`action-dialog.tsx:64`).
- Bars are decorative: each `MetricGauge` prints label and value (`water-desk.tsx:488-500`), and the capacity and rights cards get a data-table alternative.
- Drought, burst and winterised states carry icon and words through badge text (`statusVariant` `water-desk.tsx:103-113`), never colour alone.
- Units on every number with `tabular-nums` (already `water-desk.tsx:171` and the comparison table `621`).
- Plain glosses for LPM, ML, kWh and "drought cut"; `glossary.ts` has no water entries today.
- Reduced motion: gauges and numbers settle instantly, no sprinkler or water animation.

## Player mental model and learnability

- **Prerequisites:** a field needs water, and a water right is what lets it irrigate.
- **Likely misconception:** the well is unlimited and drought-proof. The capacity card must show daily and annual limits, and the drought banner must say in words that the well delivers less than normal.
- **First success:** irrigate the starter field and see mm, litres, kWh and cents settle into the journal line.
- **Teaching order:** irrigate with a right, read the limits, compare with the river, winterise, repair a burst.
- **Safe practice:** the guided pass starts at 12 mm on one field (`irrigation-pass-wizard.tsx:117`) with the estimate panel and no cash spent until confirm.

## Usability risks

- **Running past the annual limit** - prevention: annual bar plus "nearly used" warnings at 75/90%; recovery: switch to the river right or wait for the yearly reset (`WATER_RIGHT_EXCEEDED`).
- **Requesting more mm than the well delivers today** - prevention: the dialog shows deliverable mm from `wellCapacityMm`; recovery: apply the suggested depth (`WELL_CAPACITY_EXCEEDED` already publishes `suggestedMm`, `water-rights.ts:643-780`).
- **Forgetting winterisation** - prevention: a countdown from late summer and a plan-queue chore; recovery: a burst with its repair window and bill.
- **Misreading which field a right serves** - prevention: one dossier puts `WELL-<field>`, field, acres, expiry and remaining ML together; recovery: renew or resize in place.
- **Trusting the drought gauge as the well's number** - prevention: label the source of the percentage and show the well's own cut.

## Emotional experience and pacing

- **Before:** steady confidence in an old, dependable well.
- **During:** careful arithmetic - mm, kWh, cents - with the source comparison making the choice feel real.
- **After:** satisfaction when the crop is protected; honesty at a hard limit.
- **Peak and ending:** the first drought week where moving a field to the river saves the crop is the peak; the winterisation confirmation is the ending. Remove bill shock by showing cents before commitment.

## Juice and feedback moments

- **Irrigation settles** (level 2): the field water bar rises, the journal line ticks its numbers and cash falls; reduced motion: instant values; sound: water, opt-in.
- **Drought banner appears** (level 1): amber band with the well's % of normal and one plain sentence; reduced motion: same; sound: none.
- **Winterisation done** (level 2): the well pill flips to `Winterised` with a check and the progress bar completes; reduced motion: instant; sound: none.
- **Burst repaired** (level 2): the banner collapses and the blocked field chip clears; reduced motion: instant; sound: wrench, opt-in.

## Open questions

- Is 12¢/kWh versus the river's 11¢ enough for students to feel the source trade?
- Does the day-280 deadline land inside a normal play session, or only as a year-end chore?
- Are setbacks clearer as a hard block or as the explained efficiency penalty?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Irrigating from the well shows mm, litres, kWh and cents before it is confirmed.
- [ ] The drought cut and today's deliverable mm are visible with their source.
- [ ] A right's acres, expiry and remaining volume are visible and renewable in place.
- [ ] The winterisation deadline is visible for weeks and completing it is confirmed.
- [ ] A burst pipe blocks irrigation, shows its repair window and can be repaired.
- [ ] A blocked irrigation names one reason and one next action.
- [ ] A rejected action changes no water, cash or right volume.

## Core dependencies (out of scope)

- Well flow, drought severity, reliability and energy tariff are catalog values (`catalog/water.ts:66-116`) and weather-engine output.
- Daily well capacity, stage weights and the drought cut are engine math (`water-rights.ts:286-324`, `831-905`); the UI only displays them.
- Burst occurrence, repair window and setback distances are engine rules (`water-rights.ts:951-1100`, `1393`).
- Yield response to water stress is engine calibration; the UI shows direction and a range, not the formula.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The well is a row, not a place: flow, limit, tariff, acres and expiry sit in a flat `FieldList` (`water-desk.tsx:270-285`) beside river and pivot rows; condition, last test and the right's field never group into one dossier. - still open
  - Today's well capacity is a farm-wide sum compared to `limit/365`, not the field's own `wellCapacityMm` (`water-rights.ts:286`) minus pumped-today mm that the gate compares (`water-rights.ts:643-780`). - still open
  - `waterService` is fully projected per field - source, flow per hour, tariff, reliability, curtailment, status, next rejection code and reason, expiry, enabling tool (`observe-alerts.ts:3391-3440`) - and no component reads it. - still open
  - No in-place renewal: the renewals table lists days left and fee but offers no action; buying again is a quick action whose `sourceId` is free text because `entity-options.ts:46-57` has no water-source options. - still open
  - No water on the map or field card, so the well is invisible until Office -> Water is opened (`office-dialog.tsx:122-126`). - still open
  - Setbacks are checked only at order time; the player never sees "inside 30 m of the wellhead" before choosing a depth. - still open
  - Drought is one gauge with no sentence and no well-specific cut; the river and well read identically. - still open
  - The winterisation deadline lives only in the frost card and an overdue alert; it is not a named deadline (`namedDeadlines` `observe-alerts.ts:506-538` carries contracts and filings). - still open
  - The burst banner shows an id and an estimate; the affected field and days left appear only if a record publishes `repairWindow` (`water-plan.ts:649-662`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
