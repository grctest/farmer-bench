# Pull-type sprayer (60 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-16-pull-type-sprayer-60ft.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a spray order can be booked with a field, product, rate, machine and operator, and label facts (PHI, REI, buffer, resistance) are readable in the Crop and Pest desks, but there is no Spray Wizard, no gate checklist before commitment, no weather-window strip, no pollinator-notice action, no calibration-due consequence, and no residue calendar, so the player cannot see a legal, well-timed pass before paying for it.

## What the prompt asks for

- A "Protect crop" card when pest or disease pressure crosses a threshold, with a Spray Wizard, weather-window strip, pollinator notice, residue/PHI chip and calibration-due banner.
- A label card: product, target pests, allowed crops, rate range, PHI, REI, plant-back, buffer, pollinator warning, and a full-label expander.
- A constraints checklist (PHI, REI, plant-back, buffer, pollinator, weather) with each row green or amber and its fix as an action.
- A live preview of acres, product, water, hours, diesel, cost, expected pressure reduction and drift risk.
- Overdue calibration presented as a real cost (`Over-application ~X% and overlap waste ~Y%`) with a one-hour fix.
- Weather as a decision: wind speed and direction, humidity, leaf wetness, rain in 24 h, temperature, and a plain verdict with the next good window.
- Pollinator notification as one click that changes the checklist.
- A PHI conflict flag when a harvest is scheduled inside the PHI window, with the earliest safe date.
- After the pass: pressure falls, the residue timer starts on the field, the ledger posts, and the journal records product and rate.
- A boom-status panel (nozzle health, last cleanout, residual product, condition) and a per-field/product spray log.
- Refusals with a plain reason and next window; retry never double-charges chemical or acres.
- Guided Farm teaches the first legal job; Manual is a precise `spray` work-order form; the AI cockpit audits a model's spray decision with product, gates, weather and result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pest/disease pressure event leads to a spray decision | partial | partial | partial | Alerts become a "Scout the field" suggestion, not a protect card (`suggestions.ts:154-193`); pest facts are read-only in `pest-desk.tsx` |
| Spray order with field, product, rate, machine, operator | partial | partial | partial | `spray` action is `spray_field` with target field and `machine_id`/`operator` extras (`action-catalog.ts:106-115`); product and rate are required schema inputs; optional setup is collapsed (`action-dialog.tsx:189-210`) |
| Label card | no | partial | no | PHI/REI/buffer/resistance rows per product record only (`crop-desk.tsx:507-560`, `input-plan.ts:560-600`); no target pests, allowed crops, rate range or pollinator warning |
| Gate checklist before commitment | no | no | no | No checklist component; engine gates live in `field-work.ts:369-455` and `application-constraints.ts:1500-1555` |
| Weather-window strip with verdict | no | no | no | Wind warning only in the Equipment dossier for a linked field (`machine-dossier.ts:1236-1245`, 5 m/s at `:936`); `workWindow.spray` is published (`observe-views.ts:1836-1841`) but never rendered |
| Pollinator notice action | no | no | no | Engine bloom-drift alert exists (`observe-alerts.ts:1466-1482`) and `POLLINATOR` is a label reason (`application-constraints.ts:1550`); no UI action |
| Live preview of chemical, water, cost, drift, pressure drop | partial | partial | partial | Generic preview panel with settlement ticket and "show the math" (`action-dialog.tsx:249-357`); no named spray lines |
| Calibration due banner with over-application cost | no | partial | no | Calibration table lists days since with no overdue tone (`equipment-desk.tsx:979-1039`); sprayer interval is 180 days and overdue over-applies 15% (`calibration.ts:84-98,283,340-342`; applied `crop-operations.ts:885-898`) |
| Boom status and cleanout | no | no | no | No boom/cleanout panel; paid cleanout exists only for tillage/planter implements (`machinery-logistics.ts:328-440`) |
| Residue calendar / PHI timeline | no | partial | no | One earliest plant-back day only (`pest-plan.ts:583-624`, `pest-desk.tsx:148`); a PHI tag at sale (`market-depth.tsx:124`) |
| Post-pass effect and residue timer | partial | partial | partial | Journal entry and day recap exist; no before/after pressure or field PHI chip |
| Spray log per field and product | no | partial | partial | Journal is capped at 100 entries (`language.ts:78,141`); field history holds seasons only (`protocol.ts:1062-1080`) |
| Refusal reason with next window | partial | partial | partial | Outcome banner shows code and details (`outcome-banner.tsx:20-30`); no next-window estimate and no spray codes in `language.ts:3-30` |
| PHI conflict with a planned harvest | no | partial | no | Sale-side PHI tag (`market-depth.tsx:124`); no harvest-conflict date |

Legend: yes = the mode exposes the task end to end; partial = an action exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The entry point is a generic action button, not a decision: `spray` sits in the Crops group with every other action (`GameScreen.tsx` action rendering), and the only pressure-driven suggestion is "Scout the field" (`suggestions.ts:158-173`). Nothing says "aphid pressure is rising - protect this crop".
- The label is split across two desks and never in the dialog. Crop shows PHI/REI/buffer/resistance (`crop-desk.tsx:507-560`); Pest shows a window fact group and the earliest plant-back day (`pest-desk.tsx:148,225-228`). A player must hold both in memory while filling the spray form.
- Weather is advisory text, not a gate: the only wind line in a decision surface is the triage wizard's `Wind X m/s` (`pest-triage-wizard.tsx:128-136`), and the Equipment dossier warning (`equipment-desk.tsx:866-899`) is three clicks away from the spray dialog. `workWindow.spray` status/code is never displayed.
- Calibration is information without consequence. The dossier prints `Days since` (`equipment-desk.tsx:1010-1037`) but the 15% over-application and the fuel uplift (`calibration.ts:283,298`) are invisible; the `calibrate_equipment` form is a generic specialist action with no due chip.
- Pollinator exposure has no verb. The engine can flag bloom-time drift (`observe-alerts.ts:1466-1482`) and can price a `POLLINATOR` label cut, but the player cannot notify a beekeeper, and no checklist row flips.
- Refusals are legible as codes, not as teaching: `LABEL_VIOLATION` is not in `HELD_CODES` (`outcome-banner.tsx:20-30`), so a guard reads as a failure, and `language.ts:3-30` has no plain sentence for it or for spray gate codes.
- The after-state is thin: no pressure before/after, no PHI chip on the field, no residue timeline; the player's only trace is a journal line and a field fact.
- The AI cockpit groups `spray_field` under the pest domain (`decision-trace.ts:17,55`) and lists the call, but a rejected spray shows only the error code and a one-line explanation (`decision-trace-panel.tsx:269-293`), not the failed gate, weather or product.

## Proposed UX

- **Protect crop card** on the field tile when a pest/disease pressure crosses its threshold: `Aphid pressure rising · 12% above the threshold`, a product glyph, and two actions - `Protect crop` (opens the wizard) and `Scout first`. A second line shows the sprayer's readiness: `Calibrated 172 days ago · due` or `Boom clean · 340 L on board`.
- **Spray Wizard**, four steps with a persistent right-hand preview:
  1. **Field** - picker rows show crop and stage, pressure and trend, area, trafficability, and any active PHI/plant-back chip.
  2. **Product** - rows show the product name, target pests, allowed-crop check, rate range, and a small label summary; a product that fails the crop check is disabled with `Not labelled for canola`.
  3. **Setup** - rate and carrier steppers with the label range as the min/max, nozzle, boom height, tank mix, machine and operator; each has a plain hint and a suggested value.
  4. **Review** - the gate checklist, weather strip, pollinator row and the itemised preview, then `Spray`.
- **Gate checklist** as a list of rows, each `icon + name + state + fix button`: PHI, REI, plant-back, buffer, pollinator, weather, operator certification. Green rows collapse to one line; amber rows stay expanded with the exact fix (`Notify beekeeper`, `Wait for wind`, `Choose a labelled product`). The primary `Spray` button is last and disabled while any hard row is amber.
- **Weather strip** above the checklist: wind with a text direction (`from the west, 14 kph`), humidity, leaf wetness, rain in 24 h, temperature, and a verdict chip `Good window until late afternoon` or `Too windy - next window tomorrow morning`. Rendered from `workWindow.spray` plus today's weather, never re-derived.
- **Pollinator row**: `Hives nearby · bloom active` with a one-click `Notify beekeeper`; after clicking, the row flips to `Notified · day 214 · 09:40` and the checklist re-evaluates.
- **Preview lines** (labelled estimate, not settled): acres, product L and water L, operator hours, diesel, cash cost, expected pressure reduction range, drift risk band, and - when the calibration is overdue - a dedicated warning line `Calibration overdue 172 d: applied rate ~15% high, overlap waste ~8% - Calibrate (1 h)`.
- **After the pass**: a result card with pressure before/after, product used, residue chips (`PHI 21 d · harvest from day 235`, `Plant-back 30 d`), cash and hours, and a `View spray log` link. The field tile carries a small residue chip until the window clears.
- **Residue calendar** in the Crop desk: one row per field, a horizontal timeline with PHI, REI and plant-back windows, and a marker when a planned harvest falls inside PHI with the earliest safe date.
- **Spray log** per field and product: day, product, rate, acres, L used, cost, gates passed, drift note, and the outcome, filterable and exportable.
- **AI cockpit spray job view**: one row per spray decision with product, gates evaluated (pass/fail each), weather at decision time, acres, chemical used, drift risk and the result; a rejected row expands to the exact gate and its enabling tool.

## Data and server needs

- Project a typed spray-label view per product (`phiDays`, `reiHours`, `plantBackDays`, `bufferM`, `pollinatorWarning`, allowed crops, target pests, rate range) from `CROP_PROTECTION_LABELS` (`application-constraints.ts:696-790`); today the client reconstructs a subset from record fields (`input-plan.ts:560-600`).
- Surface `labelGateInputs` (`observe.ts:378-405`: stage, product, rate, buffer, harvest day, hours since application, plant-back elapsed/required, mode of action, reasons) on the field view instead of a first-field probe.
- Add `workWindow.spray` status/code/reasons and the published forecast band to the Weather view already in `protocol.ts:1160-1170`, and render it in the wizard.
- Expose calibration per kind with its interval and overdue state (`MachineCalibrationView`, `protocol.ts:1056-1059`; intervals `calibration.ts:84-98`) and the over-application/fuel consequence as named preview lines.
- Name the dry-run spray lines (`acres`, `quantityL`, `waterL`, `hours`, `dieselL`, `costCents`, `pressureDeltaBand`, `driftRiskBand`) instead of a generic ticket.
- Provide a pollinator-notice verb (or an explicit `manage_bees` action) whose stamp is visible on the field and re-evaluates the label.
- Persist a spray log projection per field/product, or extend field history beyond seasons (`protocol.ts:1062-1080`).
- Add spray codes to `language.ts` (`LABEL_VIOLATION`, `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`) and to `HELD_CODES` where the guard is expected.

## Accessibility

- The checklist is an ordered list of rows; each row is a button when it has a fix, and the `Spray` button is the last focusable element in the step.
- Wind direction is text (`from the west`), never only an arrow; pollinator, PHI and calibration use icon + text + color.
- Weather verdicts and gate states are words, not color bands; the residue timeline has a text list alternative.
- Units are always shown (`ac`, `L`, `L/ac`, `kph`, `days`, `h`), money uses separators, and numbers are tabular so the preview does not shift as values settle.
- Reduced motion stops boom and chart tweening while keeping every value; sound is opt-in and the checklist completion is silent by default.

## Player mental model and learnability

- **Prerequisites:** the student has seen a pest or disease pressure number and knows a spray product has a label with rules.
- **Likely misconception:** spraying is just driving over the field. PHI, REI, plant-back, buffer, pollinator notice and weather are gates, and an overdue calibration quietly raises chemical use.
- **First success:** complete the guided first job with a pre-chosen safe product and window, seeing every checklist row green before `Spray`.
- **Teaching order:** the pressure event, the label card, the weather window, the pollinator notice, calibration, then the residue calendar.
- **Safe practice:** a refused pass costs nothing - no chemical, no acres, no residue record - and the wizard keeps the chosen product so the player can fix one gate and retry.

## Usability risks

- **Spraying with a missing pollinator notice** - prevention: the checklist row is amber and the notice is one click; recovery: notifying flips the row and records the decision timestamp.
- **Missing a PHI conflict with a planned harvest** - prevention: the residue calendar flags a harvest inside PHI with the earliest safe date; recovery: the harvest booking shows the conflict.
- **Treating the weather verdict as advisory** - prevention: the pass is refused with the reason and the next window; recovery: a forced pass (if offered) records a drift note and its consequence.
- **Assuming the calibration banner is only a warning** - prevention: the preview shows the over-application and overlap-waste lines and the chemical cost rises; recovery: `Calibrate (1 h)` clears it.
- **Trusting the preview as final** - prevention: preview lines are labelled estimate, and the settlement ticket is separate from engine values; recovery: the result card reconciles L used and cash.

## Emotional experience and pacing

- **Before:** vigilance - is this the right product, the right day, the right field?
- **During:** careful, checklist-driven focus; each amber row is a small problem to solve, not a wall.
- **After:** quiet responsibility when the pressure drops and the residue clock starts.
- **Peak and ending:** the checklist going fully green is the peak; the residue timer chip on the field is the ending. Remove the temptation to spray through a gate by making the gate's fix the only enabled path.

## Juice and feedback moments

- **Checklist completes** (level 1): the final row turns green and `Spray` enables; reduced motion: same; sound: none.
- **Boom pass** (level 2): boom sections sweep the field map and the pressure bar falls to its new value; reduced motion: map jumps to the final state; sound: sprayer hum, opt-in.
- **Residue timer starts** (level 1): a PHI chip appears on the field with the countdown; reduced motion: static chip; sound: none.
- **Pollinator notice sent** (level 1): the hive chip flips to `notified` with a timestamp; reduced motion: same; sound: none.

## Open questions

- Which gate - wind, PHI, pollinator - trips up students first, and should the first guided job deliberately exercise it?
- Is buffer distance understandable without showing neighbour fields on the map?
- Does the boom-cleanout step feel like stewardship or an extra click?

## Acceptance criteria

- [ ] A student can complete a legal, effective spray job without reading JSON or a tool name.
- [ ] PHI, REI, plant-back, buffer and pollinator are shown as a checklist before commitment.
- [ ] Weather refusal is explained with a next window.
- [ ] An overdue calibration visibly increases chemical use/cost and offers a calibrate action.
- [ ] The pest/disease effect and the residue timer are visible after the pass.
- [ ] Chemical, water, hours and cash each change exactly once.
- [ ] A failed or rejected job leaves the field and inventory unchanged.
- [ ] The spray log is inspectable per field and product.

## Core dependencies (out of scope)

- The exact pest/disease pressure model, efficacy haircut, drift model, residue decay and yield response are engine-owned.
- Label data, PHI/REI/plant-back values and buffer rules come from the engine/catalog; the UI renders them rather than hard-coding.
- Boom cleanout/drain behaviour and residual chemical handling are engine-owned; do not show a cleanout control that does not affect state.
- Chemical prices, diesel pricing, repair quotes and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - calibration state
- **Still open** (this report's own Gaps):
  - The entry point is a generic action button, not a decision: `spray` sits in the Crops group with every other action (`GameScreen.tsx` action rendering), and the only pressure-driven suggestion is "Scout the field" (`suggestions.ts:158-173`). Nothing says "aphid pressure is rising - protect this crop". - still open
  - The label is split across two desks and never in the dialog. Crop shows PHI/REI/buffer/resistance (`crop-desk.tsx:507-560`); Pest shows a window fact group and the earliest plant-back day (`pest-desk.tsx:148,225-228`). A player must hold both in memory while filling the spray form. - still open
  - Weather is advisory text, not a gate: the only wind line in a decision surface is the triage wizard's `Wind X m/s` (`pest-triage-wizard.tsx:128-136`), and the Equipment dossier warning (`equipment-desk.tsx:866-899`) is three clicks away from the spray dialog. `workWindow.spray` status/code is never displayed. - still open
  - Calibration is information without consequence. The dossier prints `Days since` (`equipment-desk.tsx:1010-1037`) but the 15% over-application and the fuel uplift (`calibration.ts:283,298`) are invisible; the `calibrate_equipment` form is a generic specialist action with no due chip. - _likely addressed - verify_ (wave: "calibration state")
  - Pollinator exposure has no verb. The engine can flag bloom-time drift (`observe-alerts.ts:1466-1482`) and can price a `POLLINATOR` label cut, but the player cannot notify a beekeeper, and no checklist row flips. - still open
  - Refusals are legible as codes, not as teaching: `LABEL_VIOLATION` is not in `HELD_CODES` (`outcome-banner.tsx:20-30`), so a guard reads as a failure, and `language.ts:3-30` has no plain sentence for it or for spray gate codes. - still open
  - The after-state is thin: no pressure before/after, no PHI chip on the field, no residue timeline; the player's only trace is a journal line and a field fact. - still open
  - The AI cockpit groups `spray_field` under the pest domain (`decision-trace.ts:17,55`) and lists the call, but a rejected spray shows only the error code and a one-line explanation (`decision-trace-panel.tsx:269-293`), not the failed gate, weather or product. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
