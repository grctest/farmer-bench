# Owned-sensor-noise farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Info desk shows installed sensors, field coverage and a residual note, and the Water desk shows a sensor-confidence gauge, but there is no sensor shelf, no before/after noise band, no trace from a sensor to a changed advice, and no visible capital line.

## What the prompt asks for

- A sensor card that states coverage, price and the noise it removes, in the units the readings use.
- An owned rack where bought sensors persist across days and saves.
- A confidence band that visibly narrows once a sensor is owned.
- Irrigation advice that shifts because of the reading, with the shift traceable to the sensor.
- Sensor value counted as farm capital in the net asset line, not written off as an expense.
- Honesty when a sensor cannot change the advice, instead of a cosmetic purchase.
- Buy preview with price, cash after, capital effect and expected (not guaranteed) band; overlap and reserve warnings.
- Accessibility: band as a labelled range, owned/available as text+icon, tabular money, unit-bearing readings, keyboard shelf, one tooltip for "noise multiplier".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sensor card with coverage, price and noise | partial | partial | partial | Catalogue exists (`info-sensors.ts:34-95`) but is returned only inside `buy_sensor`/`get_sensors` output (`info-economy.ts:403`, `431-433`); no shelf renders it |
| Owned rack that persists | partial | partial | no | "My sensors" table lists installed devices (`info-desk.tsx:469-537`); no rack, status light or empty slot |
| Reading band visibly narrows | no | no | no | "Read bands" table shows value/band/status (`info-desk.tsx:399-453`, `sensor-plan.ts:282-330`), with no before/after width |
| Advice shift traceable to the sensor | no | no | no | `get_advice` publishes `marketSensorMultiplier`, `errorBandBeforeSensor`, `errorBandAfterSensor` (`info-advice.ts:773-787`); nothing renders them |
| Capital line at settlement | no | no | no | Sensor capital is in NAV (`scoring.ts:385-410`, `849`) but the Finance NAV breakdown has no sensor bucket (`finance-desk.tsx:255-283`, `773-800`) |
| Honest "no effect on advice" | partial | no | no | Water desk copy says "Sensor advice is an estimate, not truth" (`water-desk.tsx:1134-1137`); no per-purchase honesty |
| Buy preview with cost and band | partial | partial | no | Generic preview/confirm exists (`action-dialog.tsx:65`, `144-146`); it shows no capital or band effect |
| Overlap / reserve warning | partial | partial | no | `DUPLICATE_SENSOR` is a rejection (`info-economy.ts:333-342`), not a pre-warning; no reserve check |
| Reading age and source | no | no | no | `InstalledSensor` has `installedAt`/expiry (`info-state.ts:23-38`) but the table shows "not published" (`sensor-plan.ts:74-99`) |
| Coverage map | partial | partial | no | Coverage matrix table field → kinds (`info-desk.tsx:538-578`); no spatial view |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- The sensor table's status, last-read and lifetime columns are structurally empty: `sensorRows` (`sensor-plan.ts:69-103`) looks for `status`, `lastRead` and `lifetimeDays`, none of which `InstalledSensor` carries (`info-state.ts:23-38`), so the player sees "not reported" and "not published" rows.
- The Water desk gauge (`water-desk.tsx:1084-1138`) looks for a `confidence`/`accuracy` field, but installed sensors publish `noiseMultiplier`; the gauge will usually say "Confidence not reported".
- No band visualisation: `readBands` (`sensor-plan.ts:282-330`) reads sibling low/high keys, not a noise multiplier, so owning a sensor can never visually narrow anything.
- No advice trace: the before/after error band and the market sensor multiplier in the `get_advice` result (`info-advice.ts:773-787`) are lost in the raw inbox text (`journal-panel.tsx:281-359`).
- The residual-NAV note is effectively dead: it requires `residualCents`/`navResidualCents` fields (`info-desk.tsx:246-264`, `532-537`) that installed sensors do not carry.
- The buy flow is a generic specialist form reached from Info-desk quick actions (`info-desk.tsx:270-281`), with no shelf, no comparison and no "owned" filter.
- The catalogue in `catalog/data/sensors/sensors.json` (three models, accuracy/noise pct) and the engine `SENSOR_CATALOG` (five models) are two sources; the UI sees neither directly.
- No glossary entry for noise multiplier or confidence band (`glossary.ts:19-423`).

## Proposed UX

- **Sensor shelf** in the Shop's equipment tab or Info desk: physical cards per model with a coverage line ("covers 60 acres or one field"), a price tag, and a "noise now → noise owned" mini-band (e.g. 100% → 62%). Owned models show a text badge "owned" plus an icon and an "Install another" action.
- **My sensor rack**: a compact row of installed devices with field binding, installed day, expiry day and a small status light; an empty slot says what would fill it ("No field sensor yet - a soil probe tightens moisture reads").
- **Reading detail drawer**: the value with units, the source sensor, the confidence band drawn as a range with labelled ends, the age and one plain sentence: "Less noise means a narrower band, not a different truth."
- **Irrigation advice row** on the field card: the recommendation with a "based on sensor reading" tag and, when the sensor changed the estimate, a small before/after note ("±1.2 → ±0.7 mm").
- **Capital line**: a "Sensor capital" row in the Finance NAV breakdown beside the other assets, with a tooltip that it counts toward net worth, and a link back to the rack.
- **Buy dialog**: price, cash after, capital line effect, and the expected band change labelled as expected; warnings for overlapping coverage and for dipping below the season reserve.
- **Progressive disclosure:** the shelf shows three models; the rack collapses to a count when empty; the reading drawer is one layer below the field card.
- **Empty state:** "No sensors owned. The shed has five models - buying one narrows the readings it covers." **Unavailable state:** "This sensor's effect on advice is not published. The reading is still shown with its band."

## Data and server needs

- Project the sensor catalogue (id, name, costCents, coverageAcres, lifetimeDays, noiseMultiplier, installOwnerHours) onto the desk; today it is only in `buy_sensor`/`get_sensors` output (`info-economy.ts:403`, `431-433`).
- Publish per-sensor installed day, expiry day and effective noise so the rack and the table show real values instead of "not published".
- Carry the advice result's `marketSensorMultiplier`, `errorBandBeforeSensor` and `errorBandAfterSensor` into the advice view model (`info-advice.ts:773-787`).
- Add a labelled `sensorCapital` NAV bucket, or a `navResidualCents` on sensor records, so the Finance desk can itemise it (`scoring.ts:849`).
- No new Elysia route is needed if the `information` and `finance` projections grow.

## Accessibility

- The noise band is a range with labelled ends, not a glow; screen readers get "value, low, high, unit".
- Owned versus available uses a text badge plus an icon, never colour alone.
- Money is tabular and grouped ("$1,200.00"); reading units are always shown and never mixed.
- Reduced motion: the band animates open or closed only when the setting allows, otherwise it snaps.
- The shelf and rack are keyboard navigable with visible focus on each card; "noise multiplier" is explained once in a tooltip.

## Player mental model and learnability

- **Prerequisites:** the student knows a measurement can be uncertain and that equipment costs money.
- **Likely misconception:** "A better sensor shows the true value exactly." The drawer says the sensor narrows the wobble; it does not reveal the exact truth.
- **First success:** buying the cheapest sensor and seeing the irrigation band narrow on the field card.
- **Teaching order:** what a reading band is → what a sensor covers → what it costs → how the band changes → how advice follows → how capital is counted.
- **Safe practice:** Practice mode with a sandbox balance; the player can buy, compare and undo without touching the real season.

## Usability risks

- **A purchase looks cosmetic because the advice did not move** - prevention: the advice row marks when it uses the sensor and the drawer shows the band change; recovery: an honest "advice unchanged" note with a report option.
- **The sensor is treated as a pure expense** - prevention: the buy dialog previews the capital line; recovery: the balance sheet shows the sensor value with a link back to the rack.
- **An old reading is trusted as live** - prevention: age on every reading, stale ones get a warning chip; recovery: one click requests a fresh read.
- **Trust risk: a narrow band is read as certainty** - prevention: the band always shows its width and the word "estimate"; recovery: the detail compares it with a scout reading.

## Emotional experience and pacing

- **Before:** frugal curiosity, the pleasure of a well-chosen tool.
- **During:** the weight of spending cash, then the small thrill of a tighter number.
- **After:** confidence if the advice changed, honest doubt if it did not.
- **Peak and ending:** the peak is the first irrigation call that visibly improves because of the sensor; the ending is a balance sheet where the tool still counts. Remove the feeling of having been sold a decorative gadget.

## Juice and feedback moments

- **Sensor installed** (level 2): the card clicks into the rack and the band contracts; reduced motion: final band; sound: one mechanical click, opt-in.
- **Tighter reading arrives** (level 2): the band narrows with the old width ghosted behind it; reduced motion: static comparison; sound: none.
- **First advice change** (level 3): the irrigation row flips with a small "sensor" tag; reduced motion: tag appears; sound: a soft confirmation chime, opt-in.

## Open questions

- How technical should the noise band be before it stops being fun for students?
- Should the capital line be visible during the purchase, or only at settlement?
- Do overlapping sensors need a visible coverage map, or is a list of fields enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every reading shows its source sensor, confidence band and age.
- [ ] An owned sensor's narrower band is visible on the field card and the rack.
- [ ] The purchase appears in the capital line at settlement, not as a pure loss.
- [ ] If the sensor does not change the advice, the game says so instead of implying it did.

## Core dependencies (out of scope)

- The noise multiplier, sensor catalogue, irrigation advice and capital valuation are engine-owned; the UI displays them and never recomputes a reading.
- Whether a tightened reading reaches a forecast or advice is an engine wiring question; the UI reports what changed and never simulates a change.
- Installing a sensor is charged as owner hours inside `buy_sensor` (`info-economy.ts:363-383`); a worker-assigned install work order does not exist yet.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The sensor table's status, last-read and lifetime columns are structurally empty: `sensorRows` (`sensor-plan.ts:69-103`) looks for `status`, `lastRead` and `lifetimeDays`, none of which `InstalledSensor` carries (`info-state.ts:23-38`), so the player sees "not reported" and "not published" rows.
  - The Water desk gauge (`water-desk.tsx:1084-1138`) looks for a `confidence`/`accuracy` field, but installed sensors publish `noiseMultiplier`; the gauge will usually say "Confidence not reported".
  - No band visualisation: `readBands` (`sensor-plan.ts:282-330`) reads sibling low/high keys, not a noise multiplier, so owning a sensor can never visually narrow anything.
  - No advice trace: the before/after error band and the market sensor multiplier in the `get_advice` result (`info-advice.ts:773-787`) are lost in the raw inbox text (`journal-panel.tsx:281-359`).
  - The residual-NAV note is effectively dead: it requires `residualCents`/`navResidualCents` fields (`info-desk.tsx:246-264`, `532-537`) that installed sensors do not carry.
  - The buy flow is a generic specialist form reached from Info-desk quick actions (`info-desk.tsx:270-281`), with no shelf, no comparison and no "owned" filter.
  - The catalogue in `catalog/data/sensors/sensors.json` (three models, accuracy/noise pct) and the engine `SENSOR_CATALOG` (five models) are two sources; the UI sees neither directly.
  - No glossary entry for noise multiplier or confidence band (`glossary.ts:19-423`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
