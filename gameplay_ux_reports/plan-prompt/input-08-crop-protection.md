# Crop protection products - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-08-crop-protection.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a full label system (rate, PHI, REI, buffer, wind, rainfastness, resistance, plant-back, pollinator risk) and the dashboard already shows thresholds, resistance history and a triage wizard, but there is no labelled product shelf, no pass/caution/fail checklist before commit, no rate cap in the form, no buffer map and no residue consequence in the sale dialog.

## What the prompt asks for

- Let the player scout a pest, pick a labelled product, and understand the label in plain language.
- Enforce safe conditions visibly: rate, pre-harvest interval, re-entry interval, buffer, wind and resistance rotation.
- Make drift a real neighbour and pollinator risk, not an invisible number.
- Show residue and the plant-back consequence for the next crop.
- Make certification mode understandable: standard versus strict, and what changes.
- Record every spray for an inspection and allow it to be reviewed later.
- Guided Farm: pest alert on the crop card, `Spray planner` in the field drawer, `Wind window` chip, buffer ring on the map, residue badge on the lot, certification checklist.
- Manual: `More tools` -> `Crop protection` -> `Plan spray` / `Spray`, product shelf with label cards, schema spray form, residue and history panel.
- AI cockpit: a spray trace with product, rate, conditions, resistance group and the model's reason.
- Warnings: rate above label maximum (blocked), wind above limit, inside re-entry, third Group 11 spray.
- Refusals leave the plan, inventory and cash unchanged and name the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pest threshold noticed and scouted | partial | partial | no | Pest desk pressure/threshold meter (`pest-desk.tsx:759-812`), pressure outlook (`120-134`), pest suggestions from alerts (`suggestions.ts:156-173`) |
| Labelled product shelf and label card | partial | partial | no | Labels exist per product (`application-constraints.ts:696-770`); the crop desk lists PHI/REI/buffer rows (`crop-desk.tsx:507-563`); the product select offers every product, not labelled ones (`entity-options.ts:61`) |
| Conditions checklist before commit | partial | partial | no | Triage shows wind and bloom notes (`pest-triage-wizard.tsx:127-135, 185-207`); engine checks wind, temperature, inversion, rainfast, buffer, pollinator, stage, rate (`work-order-label-checks.ts:85-200`; `application-constraints.ts:521-695`) |
| Rate capped at label maximum | no | partial | no | `rate_l_ac` is a required number input (`action-dialog.tsx:501-534`); max-rate is a post-submit violation (`application-constraints.ts:122-142`) |
| Buffer ring on the map | no | no | no | Nearest sensitive neighbour and bearing are computed (`work-order-label-checks.ts:145-190`); no buffer surface in the dashboard |
| Pollinator and hive risk visible | partial | partial | no | Bloom/hive note in triage (`pest-triage-wizard.tsx:185-207`); engine hive risk (`work-order-label-checks.ts:18-25`) |
| Resistance meter and rotation advice | partial | partial | no | History, bands and advice (`pest-plan.ts:337-413`; `pest-desk.tsx:859-930`); a spray can be refused for extreme same-mode resistance (`field-work.ts:374`) |
| PHI countdown and residue at harvest | partial | partial | no | Lot PHI marker at market (`market-depth.tsx:123-124`) and quality line (`lot-quality.ts:172-178`); no field countdown, no sale-dialog certification consequence |
| Plant-back carryover shown | partial | partial | no | Pest desk plant-back chip (`pest-desk.tsx:958-987`); planting refuses with `PLANT_BACK_RESIDUE` (`field-work.ts:320-360`) |
| Standard versus strict certification mode | no | partial | no | `strict` / `strictLabelMode` are accepted arguments (`input-schema-fallbacks.ts:243`; `field-work.ts:374`); no UI states which mode is active |
| Spray window timing | partial | partial | no | Manual weather card shows spray/harvest/outdoor status (`weather-card.tsx:137-160`); Guided Farm shows only high/low/rain (`GameScreen.tsx:83-87`) |
| Spray application log, reviewable | partial | partial | no | Journal lines and records; no dedicated application log or export |
| AI spray trace with reason | no | no | no | Trace groups tool names by domain (`decision-trace.ts:187-210`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The guided spray form is a generic schema form: field, product (all products) and rate are the only inputs (`action-catalog.ts:106-114`; `action-dialog.tsx:71-83`). `strict`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `bufferM`, `mapRef`, `stopRule`, `rateCardId` and `readBack` are unreachable outside Manual and the Expert JSON editor (`field-work.ts:374`).
- The rate input has no maximum from the label; the engine's max-rate check fires after submission (`application-constraints.ts:122-142`), so a student learns the cap from a refusal.
- There is no pass/caution/fail checklist. The engine computes each reason (`WIND_SPEED`, `RAINFAST`, `BUFFER`, `POLLINATOR`, `STAGE_CUTOFF`, `PLANT_BACK`, `MAX_RATE`, `ANNUAL_RATE`, `INVERSION`, `TEMPERATURE`, `RUP_UNCERTIFIED`) at `application-constraints.ts:110-176`, but the UI shows at most a static label row.
- Refusals arrive as codes: `LABEL_VIOLATION` and the spray codes are not in the dashboard's plain-language map (`language.ts:3-30`).
- The buffer is geometry the player never sees: bearing and distance are computed for drift (`work-order-label-checks.ts:145-190`) while the farm board is a treemap (`farm-board.tsx`).
- The spray window is Manual-only (`weather-card.tsx:137-160`); Guided Farm has no wind-window chip even though `context.weather.today` carries wind.
- No pollinator habitat or hive view exists; the triage note is a sentence with no place attached.
- PHI is only a marker on a stored lot after harvest. Nothing counts down on the field, and the sale dialog does not state a certification consequence.
- Standard versus strict mode is invisible, and the certification desk does not mention it (`certification-desk.tsx`).
- The resistance meter is good, but the form does not show the group being used or the meter before/after; the engine refuses only the extreme case.
- There is no application log surface with date, product, rate, wind, temperature, acres and operator that can be reviewed or exported.
- The AI cockpit cannot show the product, rate, conditions checked or the model's reason.

## Proposed UX

- **Pest alert chip on the crop/field card**: `Aphids above threshold · Field 2 · pressure 1.4 / 1.0` with `Scout` and `Plan a spray`.
- **Spray planner dialog** opened from the field drawer or the pest desk:
  1. Product shelf filtered to the pest and crop label, each card showing target chips, `Rate 0.25-0.75 L/ac`, `PHI 21 d`, `REI 12 h`, `Buffer 20 m`, and `View label`.
  2. Label card in plain language first (`Wait 21 days before harvest`, `Do not re-enter for 12 hours`, `Keep 20 m from the creek`) with the exact numbers below.
  3. Rate slider plus number input hard-capped at the label maximum, with `under-rate trains resistance` and `use maximum` hints.
  4. Conditions checklist, one row per rule with pass/caution/fail, value, limit and a fix: `Wind 3.2 m/s · limit 4.5 · pass`, `Rain in 6 h · rainfast 6 h · caution`, `Buffer 20 m · creek at 22 m · pass`, `Group 4A used twice · rotate`.
  5. Buffer mini-map or list (`creek 22 m`, `neighbour 90 m`, `pollinator habitat 40 m`) with the wind arrow and the hive count.
  6. Review: total product, cost, `Earliest harvest Day 200 (PHI)`, pollinator warning, resistance group, and a `Strict label mode` banner when certification is strict.
- **Confirm** reads `Spray · 0.5 L/ac · $310` and the result posts a work-order card plus a journal line with conditions.
- **After**: pest pressure chip drops, `PHI 21 days` counts down on the field, and a residue badge appears on the harvest lot.
- **Sale dialog**: `Residue: detected · certification consequence: premium withheld` or `Residue test: clean`.
- **Application log** in the pest desk: date, product, rate, wind, temperature, acres, operator, result, with `Export for inspection`.
- **Primary flow**: threshold alert -> scout -> plan -> label -> rate -> conditions -> review -> spray -> watch PHI -> sale gate.

## Data and server needs

- Project labelled products with their full label (max rate, PHI, REI, buffer, rainfast, stage cutoff, plant-back, annual max, crops) into `TurnContext`, or expose `CROP_PROTECTION_LABELS` through a desk (`application-constraints.ts:696-785`).
- Surface the spray dry-run `details` (violation reasons, mode of action, PHI date, buffer needed, pollinator flags, resistance group) in a typed preview: `spray_field` is dry-runnable in the field_work domain (`registry.ts:790-840`).
- Project the spray work window (`workWindow.spray.status/code`, tomorrow's band) into the Guided Farm weather surface (`observe-views.ts:1837, 3122-3144`); it is already in `WeatherView` for Manual (`weather-card.tsx:137-160`).
- Expose nearest sensitive neighbour distance and bearing per field for the buffer list (`work-order-label-checks.ts:145-190`).
- Carry `phiViolated`, residue test results and grade/certification consequences into `SaleableLotView` and the sale dialog (`protocol.ts:650-688`; `observe.ts:2207-2208`).
- Expose the active certification mode and what strict changes (`certification` records), so the form can state it.
- Surface the operator's spray certifications and the sprayer residue state before submit (`work-order-label-checks.ts:143-152`; `sprayer-hygiene.ts:259-289`).
- For the AI trace, expose the spray arguments and a one-line summary (`decision-trace.ts:97-138`).

## Accessibility

- The checklist uses text plus icon for pass, caution and fail, never colour alone.
- Units follow the setting: rates in L/ac, wind in km/h or m/s, distances in metres or feet.
- The buffer map has a list equivalent with distances and bearings.
- The wizard is keyboard complete; a blocked row links directly to the failing field or the next valid hour.
- Reduced motion removes wind animation and keeps the arrow static (`global.css:216-230`).
- The rate cap is announced as `maximum 0.75 L/acre` on the input, not only by a disabled state.
- Tables (application log, product shelf) have captions and headers.

## Player mental model and learnability

- **Prerequisites:** the student knows a pest can damage a crop and that spraying has rules beyond killing the bug.
- **Likely misconception:** a spray that kills the pest is a good spray; the checklist must make wind, buffer, PHI and re-entry part of the decision rather than fine print.
- **First success:** plan one spray where every condition passes, confirm it, and see the pressure drop with the PHI countdown on the field.
- **Teaching order:** read a label -> check conditions -> plan a clean spray -> handle a blocked condition -> read residues at harvest.
- **Safe practice:** the label card and checklist update before anything is queued, so a blocked plan costs nothing.

## Usability risks

- **Spraying past the label rate** - prevention: the input hard-caps at the label maximum with `Use maximum`; recovery: the block explains the cap and keeps the rest of the plan.
- **Ignoring the wind or buffer row** - prevention: each row is pass/caution/fail with a value and a limit; recovery: the blocked row links to the next valid hour on that field.
- **Forgetting residues at harvest** - prevention: a residue badge on the lot and a PHI countdown on the field; recovery: the sale dialog shows residue and certification consequences before the sale.
- **Trust risk: the pollinator warning is a number nobody sees** - prevention: the hive count, habitat distance and bloom state sit beside the rate; recovery: the post-spray journal line records the conditions that were accepted.

## Emotional experience and pacing

- **Before:** urgency from a pest crossing threshold, bounded by a calm planner.
- **During:** professional focus - label, rate, wind, buffer, resistance group.
- **After:** satisfaction at a clean pass, or a fair warning when the residue gate bites.
- **Peak and ending:** confirming a fully compliant spray is the peak; the harvest sale gate is the ending where the record matters. Remove the feeling that rules are hidden fine print.

## Juice and feedback moments

- **Conditions checklist all pass** (level 1, decision surface): rows settle to pass with values and limits; reduced motion: same; sound: none.
- **Spray confirmed** (level 2): the work-order card posts and the pressure chip drops; reduced motion: instant chip; sound: none.
- **Buffer violation** (level 1): the buffer ring or list highlights the sensitive neighbour with the distance; reduced motion: list only; sound: none.
- **Residue badge at harvest** (level 2): the badge appears on the lot with its PHI history; reduced motion: static badge; sound: none.

## Open questions

- Can a student learn a label from the plain-language card alone, or is the exact number needed beside every sentence?
- Should a caution condition block the spray or only price it?
- How visible should the resistance meter be before it changes a recommendation?
- Does a certification checklist belong in the spray planner or in the certification desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can read a product label and explain rate, PHI, REI and buffer in their own words.
- [ ] A spray with any failed condition is blocked or clearly priced, with the next valid action shown.
- [ ] The rate can never exceed the label maximum through the UI.
- [ ] Wind, buffer and pollinator risks are visible before the spray is committed.
- [ ] Residues and the plant-back date are visible after spraying and at harvest.
- [ ] Inventory and cash move exactly once.
- [ ] Every spray is recorded with conditions and can be reviewed later.

## Core dependencies (out of scope)

- The label rules, PHI/REI/buffer enforcement, resistance factor, carryover dates and drift tolerance are engine-owned (`application-constraints.ts:110-176, 521-695`; `work-order-label-checks.ts:85-200`).
- Residue settlement and certification consequences are engine and scoring rules (`lot-quality.ts:172-178`; `sprayer-hygiene.ts:360-410`).
- Which products exist and their label data are catalog data (`application-constraints.ts:696-770`).
- Standard versus strict mode behaviour is an engine rule; the UI must state which mode is active and what it changes (`field-work.ts:374`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The guided spray form is a generic schema form: field, product (all products) and rate are the only inputs (`action-catalog.ts:106-114`; `action-dialog.tsx:71-83`). `strict`, `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`, `bufferM`, `mapRef`, `stopRule`, `rateCardId` and `readBack` are unreachable outside Manual and the Expert JSON editor (`field-work.ts:374`). - still open
  - The rate input has no maximum from the label; the engine's max-rate check fires after submission (`application-constraints.ts:122-142`), so a student learns the cap from a refusal. - still open
  - There is no pass/caution/fail checklist. The engine computes each reason (`WIND_SPEED`, `RAINFAST`, `BUFFER`, `POLLINATOR`, `STAGE_CUTOFF`, `PLANT_BACK`, `MAX_RATE`, `ANNUAL_RATE`, `INVERSION`, `TEMPERATURE`, `RUP_UNCERTIFIED`) at `application-constraints.ts:110-176`, but the UI shows at most a static label row. - still open
  - Refusals arrive as codes: `LABEL_VIOLATION` and the spray codes are not in the dashboard's plain-language map (`language.ts:3-30`). - still open
  - The buffer is geometry the player never sees: bearing and distance are computed for drift (`work-order-label-checks.ts:145-190`) while the farm board is a treemap (`farm-board.tsx`). - still open
  - The spray window is Manual-only (`weather-card.tsx:137-160`); Guided Farm has no wind-window chip even though `context.weather.today` carries wind. - still open
  - No pollinator habitat or hive view exists; the triage note is a sentence with no place attached. - still open
  - PHI is only a marker on a stored lot after harvest. Nothing counts down on the field, and the sale dialog does not state a certification consequence. - still open
  - Standard versus strict mode is invisible, and the certification desk does not mention it (`certification-desk.tsx`). - still open
  - The resistance meter is good, but the form does not show the group being used or the meter before/after; the engine refuses only the extreme case. - still open
  - There is no application log surface with date, product, rate, wind, temperature, acres and operator that can be reviewed or exported. - still open
  - The AI cockpit cannot show the product, rate, conditions checked or the model's reason. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
