# Rain gauge - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-03-rain-gauge.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the gauge exists in the engine hardware catalog and the Info desk can group sensor kinds by field, but no field surface shows local rainfall, scouting never says whether it used the gauge, and nothing explains what the device is not.

## What the prompt asks for

- Buy and install a field-bound rain gauge with price, accuracy, focus scope, install hours and lifetime visible.
- Bind one gauge to one field with a unique id; duplicate or unbound installs fail without taking cash.
- Be explicit about coverage: the gauge sharpens pest, weed and stand scouting; it is not a moisture probe and not a weather station.
- Make a reading change at least one real scouting or intervention decision.
- Price the device honestly in NAV, keep it through the year boundary, and post the purchase once.
- Never publish hidden field truth.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gauge in a shop with price, accuracy, focus chips, field-device note | no | no | no | No sensors tab (`shop-dialog.tsx:8-33`); `buy_sensor` is a humanised specialist form (`action-catalog.ts:1250-1264`) |
| Field-bound install with a unique id | partial | yes | partial | Field devices require `field_id` and get `SEN-...` ids (`info-economy.ts:305-311`, `371-380`); the form has no field metadata |
| Duplicate or unbound install refused without cash | partial | partial | no | `DUPLICATE_SENSOR` and `VALIDATION_ERROR` come from the engine (`info-economy.ts:305-340`); the player reads a code sentence |
| Local rainfall with band and a field-local label | no | partial | no | The Info desk can print banded numeric rows for a selected sensor record (`info-desk.tsx:399-453`, `sensor-plan.ts:282-330`), but there is no gauge chip or rainfall line |
| Coverage explainer (what it covers and does not) | no | no | no | Only a per-field list of sensor kinds exists (`info-desk.tsx:539-578`, `sensor-plan.ts:114-141`); no scope table and no links to probe or station |
| Scouting read with source label | no | no | no | Scouting records live in the pest desk list (`pest-desk.tsx:277-330`); `scout_field_visit` applies the sensor multiplier (`info-economy.ts:646-663`) but the read never says which source it used |
| Honest NAV residual | partial | partial | no | NAV has a `sensors` bucket (`observability.ts:1417`); the Info desk residual line needs unpublished `residualCents` fields (`info-desk.tsx:246-264`) |
| Gauge never claims moisture or forecast | no | no | no | No wrong-device message or pointer to the probe or station exists anywhere |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No gauge anywhere in the player's path: the field detail has no Sensors strip, and the Info desk only lists kinds per field inside a generic table (`info-desk.tsx:539-578`).
- The public sensor catalog data ships only the probe, weather station and yield monitor (`catalog/data/sensors/sensors.json`), while the engine catalog also defines the rain gauge and market terminal (`info-sensors.ts:34-93`); the shop cannot show a gauge row until the public catalog carries it.
- No coverage explainer, so the likely misconception - a rain gauge measures soil moisture or predicts weather - is never addressed; the gauge's description only says "field rainfall and canopy-wetness observations" (`info-sensors.ts:41-53`).
- The scouting read has no source label even though the multiplier is applied at request time (`info-economy.ts:646-663`, `scoutingSensorMultiplier` in `info-sensors.ts:219-232`); a student cannot tell a gauge-backed band from a farm estimate.
- The field picker cannot show an existing gauge on a field, so the duplicate check happens only after submission (`info-economy.ts:325-340`).
- No wrong-device recovery: asking a gauge for moisture produces no explanation and no link to the probe.
- The Info desk's coverage matrix lists kinds, not readings, and has no "field-local vs farm-wide" distinction beyond a missing field id (`sensor-plan.ts:114-141`).
- There is no `residualCents` in any record, so the honest NAV sentence never renders (`info-desk.tsx:246-264`).

## Proposed UX

- **Shop -> Sensors & Information:** a gauge card - "Tipping-bucket rain gauge", $180, "sharpens pest, weed and stand scouting", "one field", 1 owner hour, ~5-year life - with a scope line and a Details expander.
- **Install:** a field picker that shows crop, acres and existing devices per field; duplicate rows are disabled with "already has a rain gauge (day 87)"; the confirm previews cash, hours and "worth at most what you pay".
- **Field detail -> Sensors strip:** a gauge chip with "rain today 6.5 mm ± 1", "days since rain 3", a small rain bar sparkline and a `field-local` label; tapping it opens the device detail.
- **Coverage explainer:** a two-column table - covers: pest, weed, stand scouting; does not cover: soil moisture (link to the probe), weather forecast (link to the station) - written as plain sentences, not a legend.
- **Scouting card:** before/after band, `source: rain gauge on this field F-12` or `source: farm estimate`, and the action the read supports (scout, spray, wait) with its cost.
- **Wrong-device recovery:** requesting moisture from a gauge field answers "A rain gauge measures rain, not soil water" with an Open probe action.
- Primary flow: scouting suggestion -> gauge offer -> buy -> pick field -> strip chip -> scout -> source-labelled band -> decision.

## Data and server needs

- A `FieldRainView` per gauge field: last rain amount in millimetres, its band, days since rain, and a short history for the sparkline.
- A scouting read view carrying `sensorMultiplier`, the source ids that contributed, and a `source` label (`gauge` or `farm estimate`), built from the existing `scout_field_visit` result (`info-economy.ts:595-758`).
- The coverage mapping from sensor kind to scouting focus already exists in `sensorKindsForFocus` (`info-sensors.ts:205-217`); project it so the explainer is data-driven.
- Publish the rain gauge row in `catalog/data/sensors/sensors.json` so the UI and the engine catalog agree.
- `residualCents` per installed device in the NAV projection (`observability.ts:1417`, `info-desk.tsx:532-537`).
- Protocol: extend the field observability payload (`observability.ts:1181`) and the bounded `information` desk (`protocol.ts:943`).

## Accessibility

- Rainfall is shown in millimetres with a band and a text label, never as a colour depth.
- The coverage explainer is a real two-column table with headers, not a colour legend.
- Device chips and source badges are text plus icon plus colour.
- The install dialog traps focus, announces the receipt, and returns focus to the gauge chip.
- Reduced motion stops the gauge tip animation; the millimetre value still updates.

## Player mental model and learnability

- **Prerequisites:** the student knows scouting follows rain and that a field is a specific place.
- **Likely misconception:** a rain gauge measures soil moisture or predicts weather. The coverage explainer must state what it does not cover before the first purchase.
- **First success:** install on one field and see the scouting band narrow with `source: rain gauge on this field`.
- **Teaching order:** local rainfall, scouting scope, what the gauge is not, then NAV.
- **Safe practice:** it is a cheap single-field device and the before/after band is visible before the purchase.

## Usability risks

- **Installing with no field** - prevention: the picker explains that a gauge needs a home; recovery: choose a field without losing the form.
- **Installing a duplicate gauge** - prevention: the picker lists existing devices per field; recovery: the duplicate sentence with no cash taken and a link to the existing one.
- **Asking it for moisture or forecast** - prevention: the coverage explainer links to the probe and station; recovery: a wrong-device message with the right action.
- **Over-trusting one field's rainfall** - prevention: the `field-local` label, never presented as farm-wide; recovery: compare with the weather station.

## Emotional experience and pacing

- **Before:** a small, practical curiosity about a cheap instrument.
- **During:** quick and local - one field, one number, one scouting call.
- **After:** confidence in a scouting decision, and relief that the scope was clear.
- **Peak and ending:** a scouting decision changing is the peak; the season's NAV line is the ending. Remove the feeling that the gauge is a toy.

## Juice and feedback moments

- **Install** (level 1): the gauge chip snaps onto the field strip; reduced motion: same chip, no snap; sound: none.
- **Rain event** (level 2): the gauge tips and the amount ticks in millimetres; reduced motion: instant number; sound: rain patter, opt-in.
- **Scouting band narrows** (level 1): before and after bands show with the source label; reduced motion: same; sound: none.

## Open questions

- Is a single-field gauge worth its price, or should it be bundled into the first scouting tutorial?
- After one purchase, do students understand the difference between the gauge, the probe and the station?
- Should the gauge show days since rain, or only the last amount?

## Acceptance criteria

- [ ] A student can buy, install and use a gauge without reading JSON or a tool name.
- [ ] The gauge's scope is explicit: scouting covered; moisture and forecast not covered.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] A reading visibly improves at least one scouting or intervention decision, with its source labelled.
- [ ] The purchase posts once, persists through the year boundary, and is counted once in NAV.
- [ ] The gauge never publishes hidden field truth.

## Core dependencies (out of scope)

- Hidden rainfall draws, noise multipliers, scouting math and residual valuation are engine-owned; the UI displays only the published band and scope.
- Sensor catalog rows are content; the UI reads them.
- Moisture and forecast truth belong to the probe and station; this feature only points at them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - No gauge anywhere in the player's path: the field detail has no Sensors strip, and the Info desk only lists kinds per field inside a generic table (`info-desk.tsx:539-578`). - still open
  - The public sensor catalog data ships only the probe, weather station and yield monitor (`catalog/data/sensors/sensors.json`), while the engine catalog also defines the rain gauge and market terminal (`info-sensors.ts:34-93`); the shop cannot show a gauge row until the public catalog carries it. - still open
  - No coverage explainer, so the likely misconception - a rain gauge measures soil moisture or predicts weather - is never addressed; the gauge's description only says "field rainfall and canopy-wetness observations" (`info-sensors.ts:41-53`). - still open
  - The scouting read has no source label even though the multiplier is applied at request time (`info-economy.ts:646-663`, `scoutingSensorMultiplier` in `info-sensors.ts:219-232`); a student cannot tell a gauge-backed band from a farm estimate. - still open
  - The field picker cannot show an existing gauge on a field, so the duplicate check happens only after submission (`info-economy.ts:325-340`). - still open
  - No wrong-device recovery: asking a gauge for moisture produces no explanation and no link to the probe. - still open
  - The Info desk's coverage matrix lists kinds, not readings, and has no "field-local vs farm-wide" distinction beyond a missing field id (`sensor-plan.ts:114-141`). - still open
  - There is no `residualCents` in any record, so the honest NAV sentence never renders (`info-desk.tsx:246-264`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
