# Owned-sensor-noise farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Installed sensors show a noise multiplier, coverage and expiry on the field card and in the Info desk, but there is no sensor shelf in the shop, no "noise now → noise owned" comparison, no traceable advice change and no sensor-capital line, and the buy form is a generic tool form with an optional field.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/03-owned-sensor-noise-farmer.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 197 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every reading shows its source sensor, confidence band and age | gap holds | gap: the sensor table publishes field, kind, status, last read and life left (info-desk.tsx:1427-1497) but drops noiseMultiplier and coverageAcres that sensorRows already parses (sensor-plan.ts:127-131), and no reading detail drawer exists [assertion: Error: expect(locator).toBeVisible() failed] |
| An owned sensor's narrower band is visible on the field card and the rack | gap holds | gap: the coverage matrix lists covering sensor kinds per field, but no reading band is drawn on the field card or the rack, and no default-versus-owned noise band is published - SN-03: the sensing mirror never expires, so a narrowing shown here could never honestly end [assertion: Error: expect(locator).toBeVisible() failed] |
| The purchase appears in the capital line at settlement, not as a pure loss | gap holds | gap: sensorCapitalCents feeds NAV (scoring.ts:385, 849), but the Finance NAV breakdown has no sensor bucket (finance-desk.tsx:1297-1320) and the Info desk's "Sensor residual in NAV" line reads fields the observation never publishes (info-desk.tsx:1499-1504) [assertion: Error: expect(locator).toBeVisible() failed] |
| If the sensor does not change the advice, the game says so instead of implying it did | gap holds | gap: no irrigation advice row carries a "based on sensor reading" tag or an "advice unchanged" note - SN-02: moistureNoiseMultiplier never reads drift or accuracy, so paid recalibration cannot change the advice, and SN-01: the drift notice names a recalibrate_sensor tool that is not registered [assertion: Error: expect(locator).toBeVisible() failed] |
| No sensor id, field id or raw tool name appears in the shop, rack or receipt; sensors… | gap holds | gap: the installed-sensors table prints the raw sensor id in monospace and the coverage matrix prints raw field ids; there is no sensor card picker by name and coverage [assertion: Error: the shed sells sensors as named cards] |
| The price is unit-labelled and the noise band is display-only; the buy preview shows… | gap holds | gap: no sensor buy dialog is reachable from the shelf (no buy_sensor case in action-summary.ts:470-487), so there is no price tag, noise-band readout or preview of price, cash after and capital effect; sensorId is optional in the generated schema and the picker lists installed records, not the SENSOR_CATALOG [assertion: Error: expect(locator).toBeVisible() failed] |
| The receipt repeats the settled price and the capital line change, and the rack shows… | gap holds | gap: no sensor purchase receipt exists in the desk, and the rack has no capital-line before/after to repeat [assertion: Error: expect(locator).toBeVisible() failed] |
| An unaffordable or overlapping sensor is visible with its reason rather than silently… | gap holds | gap: the shelf shows no sensor catalogue at all, so the engine refusals DUPLICATE_SENSOR and INSUFFICIENT_FUNDS (info-economy.ts:337-367) never reach the player as a visible shortfall or "owned - covers field" reason [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the shelf and dialog have no horizontal overflow, targets are 44 px, and axe… | gap holds | gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no sensor buy dialog exists to open [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A sensor shelf where each card states coverage, price and the noise it removes, in the units the readings use.
- Bought sensors appear in an owned rack and persist across days and saves.
- The reading confidence band visibly narrows once a sensor is owned.
- Irrigation advice that consumes the reading shifts, and the shift is traceable to the sensor.
- The sensor's value appears in the farm's net asset line instead of vanishing as an expense.
- If the sensor cannot change the advice, the game says so honestly instead of pretending.
- Buy dialog with price, cash after, capital effect and expected band narrowing before commitment, plus a receipt and a rack update.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sensor shelf with coverage, price and noise | no | no | no | Shop equipment tab sells machinery only (`shop-dialog.tsx:225-431`) |
| Owned rack with coverage and status | yes | partial | no | `info-desk.tsx:1427-1497`; `field-desk.tsx:1583-1651` |
| Noise multiplier visible | partial | partial | no | Field sensor list `field-desk.tsx:1611-1615`; not in the Info rack table |
| Band narrowing after ownership | no | no | no | No default-versus-owned comparison anywhere |
| Irrigation advice traceable to the sensor | partial | partial | no | Advice exists; no "based on sensor" tag |
| Sensor value in the net asset line | partial | partial | no | NAV includes sensor capital (`scoring.ts:385, 849`) but no line is shown |
| Reading detail with source, band and age | partial | partial | partial | `info-desk.tsx:1354-1408`, `1601-1635` |
| Buy preview (price, cash after, capital, band) | no | no | no | No `buy_sensor` case in `action-summary.ts:470-487` |
| Unaffordable or already-owned sensor stays visible | partial | partial | no | The action's disabled reason only (`action-dialog.tsx:315-319`) |
| Empty / unavailable state | partial | no | no | `info-desk.tsx:1430-1434` says "buy one from the Shop" |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend.

## Gaps

- The Shop has no sensor shelf at all: the equipment tab renders dealer machinery (`shop-dialog.tsx:225-431`), while the Info desk's empty state tells the player to "Buy one from the Shop when a read needs to be tighter" (`info-desk.tsx:1430-1434`). A player follows the instruction and finds nothing.
- `buy_sensor` is a generic "specialist" tool action (`action-catalog.ts:2657-2680`), not a catalog chore. Its `sensorId` is optional in the generated schema (no entry in `REQUIRED_TOOL_ARGS`, `registry.ts:462`), so Review can be pressed with no sensor; the server then returns `UNKNOWN_ID` (`info-economy.ts:286-295`).
- The `sensorId` picker, when it has options, lists installed sensor records (`entity-options.ts:423-432`, alias `sensorId ← stationId/probeId` at `480`), not the purchasable `SENSOR_CATALOG`. Buying a sensor is chosen from things the player already owns.
- The Info desk's "My sensors" table shows field, kind, status, last read and life left (`info-desk.tsx:1427-1497`) but drops `noiseMultiplier` and `coverageAcres`, both of which `sensorRows` already parses (`sensor-plan.ts:127-131`, `154-155`).
- No comparison between the default band and the owned-sensor band. `get_advice` already returns `errorBandBeforeSensor` and `errorBandAfterSensor` for price topics (`info-advice.ts:772-785`), but nothing renders them as a comparison; they appear only as raw receipt rows if the player happens to buy a price read.
- No irrigation-advice row tags the sensor that shaped it, and no before/after note exists. The Water desk has sensor confidence rows (`water-desk.tsx:463`; `water-plan.ts:848-897`) but no link between a sensor and a specific irrigation recommendation.
- The sensor-capital line is not surfaced. NAV includes `sensorCapitalCents` (`scoring.ts:385, 849`), yet the Finance desk's NAV breakdown has no sensor bucket (`finance-desk.tsx:1297-1320`), and the Info desk's "Sensor residual in NAV" line reads record fields `residualCents`/`navResidualCents` (`info-desk.tsx:1176-1194`, `1499-1504`) that the observation never publishes, so it never renders.
- The buy receipt is the generic receipt: raw `costCents` appears in preview rows (`outcome-banner.tsx:595-608`) and money lines only after commit (`action-dialog.tsx:924-934`); no capital-line before/after is shown.
- Overlap is not prevented in the UI: a duplicate active sensor is refused by the engine (`info-economy.ts:336-357`) but the shelf never marks which field is already covered except through the separate coverage matrix (`info-desk.tsx:1505-1548`).
- There is no glossary entry for "noise multiplier"; `glossary.ts` has no sensor terms at all.

## Proposed UX

- **Sensor shelf in the Shop's Equipment tab** (or the Info desk's Sources tab, one place only): three to five sensor cards, each with a small coverage line ("covers 1 field · 160 ac" or "farm-wide"), a price tag, a "noise now ×0.8 → ×0.5 owned" band, and a one-line "what this makes sharper: soil moisture, irrigation timing". Owned models show an "owned" badge and the field they cover.
- **Owned rack** in the Info desk Sources tab: one row per installed sensor with field name, kind, status light, last read, noise multiplier, coverage acres, days left and a "replace" verb when expired. An empty rack slot says what would fill it.
- **Buy dialog:** sensor select grouped by owned/available (each option: name, coverage, price, noise band), quantity fixed at one, field picker defaulting to fields with no owned coverage. Above Review, a deal block: "Price $1,200.00 · Cash after $3,800.00 · Sensor capital $1,200 → $2,400 · Expected band ×0.8 → ×0.5 (expected, not guaranteed)". The preview dry run keeps the receipt; the receipt repeats price, cash after and the capital change, with "View the rack".
- **Reading detail drawer:** value with unit, source sensor name, confidence band with labelled ends, age, and the plain line "Less noise means a narrower band, not a different truth."
- **Irrigation advice row** on the field card: the recommendation with a "based on soil-moisture sensor" tag and a "band was ±0.6, now ±0.3" note when the sensor changed it; if the advice did not move, an honest "advice unchanged - the sensor narrowed the band but not the call" line.
- **Capital line:** "Sensor capital: $1,200" beside the NAV asset buckets in the Finance desk, with a tooltip "counts toward net worth; a device is worth at most what you paid", and a link back to the rack.
- **Primary flow:** open the shed → compare two sensors → buy in the action dialog → read the first tightened measurement on the field card → act on or ignore the irrigation advice → check the capital line at settlement.
- **Empty state:** "No sensors owned. The shed has three models - buying one narrows the readings it covers." **Unavailable state:** "This sensor's effect on advice is not published. The reading is still shown with its band."

## Data and server needs

- Project the sensor catalogue (id, label, coverage acres, price, noise multiplier, lifetime) into the desk or shop view; today only `SENSOR_CATALOG` exists engine-side (`info-sensors.ts`) and `get_sensors` returns it, but no frontend slice carries it.
- Publish a per-field noise multiplier and the default band beside the owned band, or reuse `errorBandBeforeSensor`/`errorBandAfterSensor` from `get_advice` on the field card (`info-advice.ts:772-785`).
- Project sensor capital as its own NAV bucket, or add `residualCents` to sensor records so `info-desk.tsx:1499-1504` can render.
- Give `buy_sensor` a required `sensorId` with catalog-backed options, and mark the field picker's covered fields.
- If irrigation advice is to name its sensor, the engine must tag the advice row with the sensor id it consumed (`sensor-irrigation.ts`).
- No new Elysia route is strictly needed if `desks.information` and the shop projection grow.

## Accessibility

- The noise band is a range with labelled ends, not a glow; screen readers get "value, low, high, unit".
- Owned versus available is a text badge plus an icon, never colour alone.
- Money is tabular and grouped ("$1,200.00"); reading units are always shown and never mixed.
- Reduced motion: the band snaps open or closed unless the setting allows a transition.
- The shelf and rack are keyboard navigable with focus visible on each card; the rack is reachable by arrow keys.
- "Noise multiplier" is explained once as "how much the reading wobbles around the true value".
- At 360 px the sensor card and buy dialog stack in one column; Buy and Compare are 44 px targets; axe must be clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows a measurement can be uncertain and that equipment costs money.
- **Likely misconception:** "A better sensor shows the true value exactly." The drawer says the sensor narrows the wobble; it does not reveal the exact truth.
- **First success:** buying the cheapest sensor and seeing the irrigation band narrow on the field card.
- **Teaching order:** what a reading band is → what a sensor covers → what it costs → how the band changes → how advice follows → how capital is counted.
- **Safe practice:** Practice mode with a sandbox balance; the player can buy, compare and undo without touching the real season.

## Usability risks

- **A purchase looks cosmetic because the advice did not move** - prevention: the advice row marks when it is using the sensor, and the drawer shows the band change; recovery: an honest "advice unchanged" note with a report option.
- **The sensor is treated as a pure expense** - prevention: the buy dialog previews the capital line; recovery: the Finance desk shows the sensor value with a link back to the rack.
- **An old reading is trusted as live** - prevention: age on every reading and a warning chip for stale ones; recovery: one click requests a fresh read.
- **Trust risk: a narrow band is read as certainty** - prevention: the band always shows its width and the word "estimate"; recovery: the detail compares it with a scout reading.
- **A sensor is disabled for purchase with no reason** - prevention: an unaffordable or already-owned sensor stays on the shelf with the shortfall or "owned - covers field 2"; recovery: the dialog offers the owned sensor or a different field.
- **A missing noise value is read as zero noise** - prevention: an unpublished band shows "band not published", not 0 or a flat line; recovery: the drawer explains what is unknown and links to a scout reading.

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
- [ ] No sensor id, field id or raw tool name appears in the shop, rack or receipt; sensors are picked by name and coverage.
- [ ] The price is unit-labelled and the noise band is display-only; the buy preview shows price, cash after and capital effect before commitment.
- [ ] The receipt repeats the settled price and the capital-line change, and the rack shows the sensor afterwards.
- [ ] An unaffordable or overlapping sensor is visible with its reason rather than silently missing.
- [ ] At 360 px the shelf and dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The noise multiplier, the sensor catalogue, the irrigation advice and the capital valuation are engine-owned; the UI displays them and never recomputes a reading.
- Whether a sensor's tightened reading reaches a forecast or an advice is an engine wiring question; the UI reports what changed and never simulates a change.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
- Sensor records' residual value and the per-field default band must be published by the engine before the capital line and the before/after band can be honest.
