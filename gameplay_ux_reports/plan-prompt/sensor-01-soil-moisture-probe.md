# Soil-moisture probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-01-soil-moisture-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a probe can be bought through a generic tool form and its confidence appears as a gauge on the Water desk, but no field surface ever pairs moisture with an honest band, and the irrigation advice the probe exists to sharpen is an unlabeled millimetre slider.

## What the prompt asks for

- Discover, buy and install a soil-moisture probe on a real field with price, accuracy, install time and lifetime visible.
- Bind one probe to one field with a unique identity; a duplicate or unbound install fails kindly without taking cash.
- Show moisture as a reading plus an error band and confidence word, never as false precision or hidden truth.
- Turn the reading into an actionable millimetre irrigation target that the feasibility check accepts, and name each failed gate (water right, burst pipe, saturation).
- Settle zone water and energy once per run, keep the probe through the year boundary, and count its residual in NAV at no more than cost.
- Teach that a sensor is a decision tool: if it changes no decision, the card should say so.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Probe in a shop with price, accuracy, install hours, lifetime | no | no | no | The shop has five tabs and no sensors (`shop-dialog.tsx:8-33`); `buy_sensor` only appears as a humanised specialist action with a schema form (`action-catalog.ts:1250-1264`) |
| Buy and install bound to one field | partial | yes | partial | `buy_sensor` requires `field_id` for field devices and charges cash plus owner hours (`info-economy.ts:274-411`); the field is a raw form input with no picker metadata |
| Duplicate or unbound install refused kindly | partial | partial | no | The engine returns `DUPLICATE_SENSOR` and `VALIDATION_ERROR` (`info-economy.ts:305-340`); the UI shows only the outcome-banner code and message (`outcome-banner.tsx:242-258`) |
| Moisture with error band and confidence word | partial | partial | no | Confidence gauge on the Water desk (`water-desk.tsx:1086-1140`); raw moisture hints on the field desk (`field-desk.tsx:84-86`); banded reads exist only in the Info desk (`info-desk.tsx:265-269`, `sensor-plan.ts:282-330`) |
| Millimetre target plus feasibility chips | no | partial | no | The pass wizard offers a 0-100 mm slider defaulting to 12 with no advised target (`irrigation-pass-wizard.tsx:429-458`); gates surface only as rejection codes (`field-work-irrigation-gates.ts:70-83`) |
| Water and energy settle once with a receipt | partial | yes | no | The wizard estimates litres, hours, kWh and cost (`water-plan.ts:250-285`); the Water desk shows today's passes, kWh and cash (`water-desk.tsx:540-548`) |
| Probe persists and residual stays in NAV | partial | partial | no | Sensors survive in `info.sensors` and a `sensors` NAV bucket exists (`observability.ts:1417`); the Info desk residual line needs `residualCents` fields that nothing publishes (`info-desk.tsx:246-264`) |
| The probe visibly changes one decision | no | no | no | No sensor hint, suggestion or glossary entry exists (`hints.ts`, `suggestions.ts`, `glossary.ts`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No probe card anywhere: the Shop never lists sensors, and `buy_sensor` arrives as one of dozens of "specialist" chores with a bare schema form (`action-catalog.ts:1250-1264`), so price, accuracy multiplier, install hours and lifetime are not in the player's language.
- The field is never the home of a sensor: the Info desk's "My sensors" table (`info-desk.tsx:471-537`) is the only list, and there is no Sensors strip on field detail.
- Moisture is never shown as number plus band plus word on a field: `readBands` is gated to the Info desk's selected record (`info-desk.tsx:265-269`), while the field card prints raw scalar hints.
- The engine already computes an advised millimetre target with the observed moisture, noise multiplier and confidence (`sensor-irrigation.ts:197-226`, exposed through `schedule_irrigation` in `crop-animal-expansion.ts:298-345`), but the wizard never reads it; the slider is the only depth control.
- Feasibility is only a rejection: no chip pre-check names water right, pipe condition or saturation before the player commits (`field-work-irrigation-gates.ts:70-83`).
- The residual line in the Info desk is effectively dead: no record publishes `residualCents`, so the honest NAV sentence never renders (`info-desk.tsx:246-264`).
- The probe's confidence gauge on the Water desk uses a percentage with no band, no unit and no "what changed" sentence (`water-desk.tsx:1109-1125`).
- There is no empty state teaching "a probe narrows the moisture band", and no way to see an expired probe fall back to the default band.

## Proposed UX

- **Shop -> Sensors & Information** gains a real product card for the probe: icon, "Soil moisture probe", $240, "narrows moisture error to 62%", "1.5 owner hours", "4-year life", focus chip "soil moisture", and a details expander. Buy opens a confirm that names the field binding and the cash before posting once.
- **Install picker:** a searchable field list; each row shows crop, acres and any existing probe ("already has a probe, day 87"). The confirm previews cash, hours and the NAV note "worth at most what you pay"; duplicate and unbound cases are disabled with the reason, not rejected after the fact.
- **Field detail -> Sensors strip:** a probe chip with the latest moisture as `28% ± 4 · moist`, a sparkline of the last readings, the band painted around the line, and a text summary ("moisture fell from 34% to 28% over 6 days"). Expired probes show `default band` and a Replace button.
- **Irrigation card on the irrigated field:** the advised target (`Apply 18 mm`), the observed moisture and band it came from, expected moisture after, and four feasibility chips - water right, pipe, saturation, probe - each with pass/fail, a reason, and the enabling action ("Get water rights", "Repair the pivot").
- **Run preview:** millimetres, acres, litres, kWh, cost as an estimate with units, and the field moisture before -> after as a band. Confirm is the only commit; the receipt then posts water, energy and the moisture delta once.
- **Probe detail:** install day, field, age and lifetime left, last reading with band, drift or service status, and the "this probe changed your last N decisions" counter when the engine can publish it.
- Primary flow: field -> Sensors strip -> "Buy a probe" -> buy card -> field picker -> install receipt -> irrigation card shows a tighter band and a mm target -> chips -> run preview -> settled receipt.

## Data and server needs

- A `FieldSensorView` per installed device: sensor id, catalog name, kind, field, installed day, lifetime left, status, last reading, band, confidence word and the noise multiplier applied.
- An `IrrigationAdviceView` from the existing engine advice: `advisedMm`, `uncappedDeficitMm`, `observedMoistureMm`, `noiseMultiplier`, `confidencePct` (`sensor-irrigation.ts:197-226`), plus feasibility results per gate and the enabling tool.
- Publish the probe's contribution as a band delta, not a hidden value: default band versus probe band on the same read.
- A shop sensor section fed by `SENSOR_CATALOG` (`info-sensors.ts:34-93`) with the public catalog fields already loaded by `loadSensorCatalog` (`catalog/sensors.ts:9-13`).
- `residualCents` per installed sensor in the NAV projection so the Info desk's honest residual sentence can render (`info-desk.tsx:532-537`); the NAV bucket already exists (`observability.ts:1417`).
- Protocol: extend the info slice in `observe.ts:2444-2480` and the bounded `information` desk (`protocol.ts:943`); add field-level sensor rows to the field observability payload (`observability.ts:1181`).

## Accessibility

- Moisture is always a number with unit, a band and a word - colour is a fourth channel, never the first.
- Millimetres, kWh and dollars use tabular figures and explicit units in the slider readout, preview and receipt.
- The sparkline carries a text summary and an accessible table of its last readings.
- Feasibility chips are text plus icon plus colour, and each is focusable with its enabling action.
- The install dialog traps focus, returns focus to the strip, and announces the receipt through a polite live region.
- Reduced motion stops the gauge and sparkline draw; the band and final values still appear.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation applies water and costs energy, and that a field can hold water.
- **Likely misconception:** the probe reports exact moisture. Every reading must pair the number with a band and a confidence word, and the buying card should say "it narrows the error, it does not remove it".
- **First success:** buy, install on one field, and watch the irrigation target appear in millimetres with a visibly tighter band than the default.
- **Teaching order:** the band, the probe, the mm target, the gate chips, the settled receipt - one layer per visit.
- **Safe practice:** the install preview shows cost and hours, and the first irrigation is a preview with cost before the commit.

## Usability risks

- **Installing twice on one field** - prevention: the field picker shows the existing probe and disables the row; recovery: the duplicate sentence with the existing probe and no cash taken.
- **Treating the reading as exact** - prevention: number plus band plus word everywhere, including the slider advice; recovery: the band stays visible in the run preview and receipt.
- **Ignoring a failed gate** - prevention: the four chips are checked before the run button enables; recovery: each chip links to its enabling action.
- **Expecting the probe to be worth its price in NAV** - prevention: "worth at most what you pay" at purchase; recovery: an honest residual line in the NAV breakdown once published.

## Emotional experience and pacing

- **Before:** curiosity - a tool that turns a guess into a measurement.
- **During:** growing confidence as the band narrows and a real millimetre target appears.
- **After:** satisfaction when the target saves a pass or protects a crop, and calm when nothing is needed.
- **Peak and ending:** the first decision the probe changes is the peak; the season water-and-energy receipt is the ending. Remove false precision and the feeling that the probe is decoration.

## Juice and feedback moments

- **Install** (level 2): the probe glyph settles into the field strip and the sparkline draws its first band; reduced motion: the chip appears instantly; sound: a soft thunk, opt-in.
- **Advice band narrows** (level 1): the band contracts and the confidence word changes beside the mm target; reduced motion: same values without the tween; sound: none.
- **Irrigation settled** (level 2): the receipt posts millimetres, water, kWh and the moisture delta; reduced motion: final values only; sound: water, opt-in.

## Open questions

- Does a ± band actually change behaviour, or do students anchor on the central number?
- How many probe-bearing fields before the strip feels like a fleet instead of one purchase?
- Is "worth at most what you pay" the right way to explain NAV for a depreciating device?

## Acceptance criteria

- [ ] A student can buy, install and read a probe without reading JSON or a tool name.
- [ ] The probe's accuracy is shown as an error band and confidence word, never false precision.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] The irrigation advice gives a millimetre target and names every failed feasibility gate with its enabling action.
- [ ] Water and energy post once and appear in the journal.
- [ ] The probe persists through the year boundary and its residual appears at most once in NAV.
- [ ] An expired or missing probe falls back to the default band and says so.

## Core dependencies (out of scope)

- Hidden soil moisture, the noise draw, accuracy multipliers, feasibility rules, water rights, pivot condition and settlement are engine-owned; the UI may only display the published band and advice.
- The sensor catalog rows (price, accuracy, focuses, lifetime) are content; the UI reads them.
- Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - No probe card anywhere: the Shop never lists sensors, and `buy_sensor` arrives as one of dozens of "specialist" chores with a bare schema form (`action-catalog.ts:1250-1264`), so price, accuracy multiplier, install hours and lifetime are not in the player's language. - still open
  - The field is never the home of a sensor: the Info desk's "My sensors" table (`info-desk.tsx:471-537`) is the only list, and there is no Sensors strip on field detail. - still open
  - Moisture is never shown as number plus band plus word on a field: `readBands` is gated to the Info desk's selected record (`info-desk.tsx:265-269`), while the field card prints raw scalar hints. - still open
  - The engine already computes an advised millimetre target with the observed moisture, noise multiplier and confidence (`sensor-irrigation.ts:197-226`, exposed through `schedule_irrigation` in `crop-animal-expansion.ts:298-345`), but the wizard never reads it; the slider is the only depth control. - still open
  - Feasibility is only a rejection: no chip pre-check names water right, pipe condition or saturation before the player commits (`field-work-irrigation-gates.ts:70-83`). - still open
  - The residual line in the Info desk is effectively dead: no record publishes `residualCents`, so the honest NAV sentence never renders (`info-desk.tsx:246-264`). - still open
  - The probe's confidence gauge on the Water desk uses a percentage with no band, no unit and no "what changed" sentence (`water-desk.tsx:1109-1125`). - still open
  - There is no empty state teaching "a probe narrows the moisture band", and no way to see an expired probe fall back to the default band. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
