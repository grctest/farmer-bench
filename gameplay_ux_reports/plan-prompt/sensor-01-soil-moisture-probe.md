# Soil-moisture probe - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/sensor-01-soil-moisture-probe.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the probe is still a real catalog device that can be bought from a field card, and the engine still narrows moisture noise with it, publishes per-field soil water, a confidence gauge and an engine gate code; but the Shop cannot sell it, no moisture surface pairs a reading with both a band and a confidence word, and the engine's probe-derived millimetre advice (`sensor-irrigation.ts:239-268`) is consumed only by the `schedule_irrigation` tool (`crop-animal-expansion.ts:294-344`), which no dashboard card reads. The client seam is partly ready: `sensorRows` reads a `value`/`unit` pair when a record publishes one (`sensor-plan.ts:134-135`, `:158-159`), yet the field Sensors strip still renders only the last-read day (`field-desk.tsx:1607-1616`) and the installed record carries no reading at all (`info-state.ts:24-38`). The visible moisture surfaces are unbanded gauges: a Soil water gauge on the Field environment board (`field-desk.tsx:1233-1250`), soil-water columns in the Water planner (`water-desk.tsx:1498`, `:1696`), and a confidence gauge in the Water desk (`water-desk.tsx:1712-1769`). Nothing tracks whether a probe ever changed a decision.

## What the prompt asks for

- Discover, buy and install a probe on a real field, with price, accuracy, install time and lifetime visible in the Shop.
- One probe bound to one field with a unique identity; a duplicate or unbound install fails kindly without taking cash.
- An honest error band: the published accuracy shrinks the uncertainty shown, and a reading is never presented as exact.
- The reading becomes an actionable millimetre irrigation target the feasibility check can accept, with the gates (water right, burst pipe, saturated soil) explained.
- Water and energy settle once per run; the probe survives the year boundary and its residual counts in NAV at no more than what was paid.
- Teach that a sensor is a decision tool: if it changes no decision, the card says so.
- Guided Farm: an Irrigation card with a moisture gauge, probe status, a suggested mm target and a feasibility line, plus a buy-probe suggestion when moisture is unknown.
- Manual: Shop -> Sensors & Information, My sensors, the field Sensors strip, the irrigation advice panel and the water/energy receipt.
- AI cockpit: a trace of reading the probe, choosing a target, passing or failing feasibility, and settling once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop sensor catalog with price, accuracy, install, lifetime | no | no | no | The Shop tabs are seeds, inputs, animals, equipment, processing and people (`shop-dialog.tsx:17-32`); the catalog (`info-sensors.ts:34-95`) reaches the client only through the generic `get_sensors` tool form (`info-economy.ts:430-464`) |
| Buy probe, cash and owner hours posted once | partial | partial | no | Buy is offered only from a field or the selected-entity card (`field-desk.tsx:1653-1670`; `selected-entity.tsx:96-101`, `:181-190`); the engine checks cash and hours then charges once (`info-economy.ts:367-399`) |
| Install bound to one field with a unique id | partial | partial | no | The engine requires a field for a field device (`info-economy.ts:305-315`) and derives `SEN-...` (`:385-391`), but the purchase form is the install: there is no picker showing existing devices and no install receipt; the chip shows kind plus raw id (`field-desk.tsx:1597-1638`) |
| Duplicate refused without taking cash | partial | partial | no | The guard runs before `payCash` (`info-economy.ts:336-358`, `:393-398`); the copy is generic "One probe per field" (`language.ts:202`); the field choice does not list an existing probe first |
| Moisture reading with band and confidence word | partial | partial | no | Raw `value` + unit + "noise ×0.62" (`selected-entity.tsx:146-167`); confidence gauge only (`water-desk.tsx:1712-1769`); `readBands` (`sensor-plan.ts:444-492`) is applied only to a selected Info record (`info-desk.tsx:1196-1200`); the field strip renders no value (`field-desk.tsx:1607-1616`) |
| Feasibility gates named (right, pipe, saturated) | partial | partial | no | Gate line and engine refusal (`irrigation-pass-wizard.tsx:375-383`, `:485-517`); service readout (`water-plan.ts:956-1021`); burst-pipe alert (`water-desk.tsx:608-620`); `SOIL_SATURATED` (`water-rights.ts:771`) and `BELOW_WILTING_POINT` (`:788`) reach the wizard only as the engine's code plus reason, without their enabling action |
| Suggested mm target from the probe | no | no | no | Depth starts at 12 mm and is player-set (`irrigation-pass-wizard.tsx:123`, `:607-634`); the planner says the suggested depth is not published (`water-desk.tsx:1433-1437`); the engine computes `advisedMm`, `observedMoistureMm` and `confidencePct` (`sensor-irrigation.ts:239-268`) and `schedule_irrigation` consumes them (`crop-animal-expansion.ts:294-344`) but no dashboard surface references it |
| Irrigation estimate and settled receipt | partial | partial | no | Litres, kWh and cost estimate (`irrigation-pass-wizard.tsx:394-419`); settled ML, kWh, cost and passes (`water-plan.ts:252-280`) |
| Probe persists and ages across the year | partial | partial | no | `sensorRows` reads lifetime and expiry and computes days left against the clock (`sensor-plan.ts:84-161`); the strip says "expired - replace it" or days left (`field-desk.tsx:1622-1636`) |
| Residual value in NAV once | no | partial | no | The Info desk sums `residualCents` record fields (`info-desk.tsx:1177-1195`, `:1500-1505`); the engine values sensors in NAV (`scoring.ts:362-381`, bucket at `:78-79`); `get_sensors` publishes `residualBySensorId` (`info-economy.ts:449-460`) that the desk ignores |
| "The probe changed no decision" honesty | no | no | no | No counter, note or telemetry in `sensor-plan.ts`, the Water desk or the probe surfaces |
| Guided buy-probe suggestion when moisture is unknown | no | no | no | Suggestions cover harvest, planting, feed, pests, bins, herds, wildlife, apiary, ponds, sprayer, seed, market, crew and deadlines (`suggestions.ts:126-448`); weather entries are frost/heat only (`:183-197`) |
| AI trace of read -> mm -> gate -> settle | no | no | partial | Rounds group tool names and error codes (`decision-trace.ts:94-149`); the panel renders a per-domain tool/call/error table (`decision-trace-panel.tsx:348-409`); no probe reading, mm choice or gate context is carried |

Legend: **yes** = the flow exists and is legible end to end; **partial** = a generic or incomplete affordance exists; **no** = nothing in the dashboard.

## Gaps

- The Shop cannot sell a probe. There is no Sensors & Information tab (`shop-dialog.tsx:17-32`), so the catalog's price, accuracy, install hours and lifetime (`info-sensors.ts:34-95`) are invisible; the only entry points are a field button and the generic tool form.
- The buy form is generic. It shows no "reduces moisture-read error to 62% of default", no lifetime and no NAV note, even though the engine returns `noiseMultiplier`, the installed rows and `catalogAuthority` (`info-economy.ts:403-423`).
- Moisture is a bare number or an unbanded gauge. The Field environment board now draws a Soil water gauge with a mm value, a field-capacity target and a wilting-point minimum (`field-desk.tsx:1233-1250`), and the Water desk draws a confidence gauge (`water-desk.tsx:1712-1769`); neither pairs a number with ± band and a confidence word, and neither attributes the value to a probe.
- `readBands` can read low/high siblings from a record (`sensor-plan.ts:444-492`) but is never applied to the field moisture strip, and the installed record carries no reading (`info-state.ts:24-38`).
- There is no suggested millimetre target even though the engine computes one (`sensor-irrigation.ts:239-268`); the wizard asks the player to type a depth (`irrigation-pass-wizard.tsx:607-634`) and the planner explicitly declines to guess (`water-desk.tsx:1433-1437`).
- Feasibility is a list of lines, not chips with enabling actions: `enablingTool` is printed as a raw tool name when the action is not in the phase (`irrigation-pass-wizard.tsx:497-503`), and the saturation refusal is not singled out from any other code (`:871-875`).
- The duplicate message is written for a probe and applied to every device (`language.ts:202`); the field choice shows no existing sensor, so the player learns by failing.
- An expired probe's fallback to the default band is not stated on the advice card; the strip says "expired" but the wizard's numbers keep their labels (`field-desk.tsx:1629-1635`; `irrigation-pass-wizard.tsx:375-419`).
- Sensor detail is spread across the field strip, My sensors and the confidence card; there is no one place with install day, age, status, accuracy and a replace action.
- Nothing tracks whether a probe ever changed a depth or a gate outcome, so the "decision tool, not decoration" promise cannot be evaluated.
- (new) The Water desk confidence list names each device by raw record id and shows only a confidence gauge (`water-desk.tsx:1722-1759`); it does not say which field the probe serves or which advice it tightened, so the player cannot connect a reading to a decision.

## Proposed UX

- **Shop -> Sensors & Information tab:** product cards per device with an icon, name, price, a one-line accuracy sentence ("reduces moisture-read error to 62% of default"), focus chips, install hours, lifetime and a details expander; farm-wide devices say "covers the whole farm - no field needed" and install in one click.
- **Buy/install dialog for a probe:** price, cash before -> after, owner hours from the crew budget, a field picker that lists any existing device on each field with its install day, and the NAV note "worth at most what you pay". Confirm posts once; the receipt stays on the card with the probe id, field, hours, lifetime end day and residual.
- **Duplicate path:** choosing a field that already has a probe shows "This field already has a soil-moisture probe (installed day X)" with the existing row and a Replace verb; no cash is taken.
- **Field -> Sensors strip:** a probe chip reading "Soil moisture 28% ±4 · moist · read day 88" plus a text sparkline summary ("fell from 34% to 28% over 6 days"); an expired chip reads "expired - using the default band" with Replace.
- **Irrigation advice card:** current moisture with band and word, a target card ("Apply 18 mm - brings the root zone to 65% of capacity" or an honest "no target published; enter a depth"), expected moisture after, cost estimate, and feasibility chips - Water right, Pivot/pipe, Saturated soil, Probe - each pass/fail with a reason and an enabling action.
- **Run and settle:** the Irrigate button stays visible and disabled with the failing chip's reason; after the run a receipt shows mm applied, ML, kWh, cost and the moisture delta, with one journal line.
- **Sensor detail drawer:** field, install day, age/lifetime bar, status, catalog accuracy, last readings and Replace; Remove or reassign is absent with one line saying why unless the engine supports it.
- **Decision honesty line:** "This probe has not changed a decision yet" flips to "Saved 6 mm on day 88" once a reading changes the chosen depth.
- **Primary flow:** moisture card says "unknown - default band" -> suggestion opens the probe card -> field picker -> install receipt -> irrigation card shows the tighter band and a mm target -> chips pass -> run -> receipt -> the probe chip updates in place.

## Data and server needs

- Expose `SENSOR_CATALOG` (`info-sensors.ts:34-95`) to the Shop through a catalog route or the information desk projection; today only the raw tool payload carries it (`info-economy.ts:430-464`).
- Publish a field-level sensor read (value, unit, band, confidence word) onto `FieldSensorTile` (`view-model.ts:46-59`); the installed record has no reading (`info-state.ts:24-38`) and the field strip drops `value` even though the tile type and `sensorRows` now allow it (`view-model.ts:52-53`; `sensor-plan.ts:134-135`, `:158-159`; `field-desk.tsx:1607-1616`).
- Publish the probe-derived advice (`advisedMm`, `uncappedDeficitMm`, `observedMoistureMm`, `noiseMultiplier`, `confidencePct`) from `sensorIrrigationAdvice` (`sensor-irrigation.ts:239-268`) to the irrigation card, or wire the existing `schedule_irrigation` tool (`crop-animal-expansion.ts:294-344`) into the wizard.
- Surface `nextRejectionCode`, `nextRejectionReason` and `enablingTool` as chips, including `SOIL_SATURATED` and `BELOW_WILTING_POINT` (`water-rights.ts:711-712`, `:771`, `:788`), rather than one code line (`water-plan.ts:956-1021`).
- Join the sensor residual to the finance NAV bucket (`scoring.ts:362-381`) instead of summing record fields in the Info desk (`info-desk.tsx:1177-1195`), or read the published `residualBySensorId` (`info-economy.ts:449-460`).
- A decision-impact counter (probe reading -> chosen mm) is in no projection and needs engine or telemetry fields.
- Type `DeskViews.information` (`protocol.ts:2788` is `unknown`) so the probe card can be built without re-sniffing raw records.

## Accessibility

- Moisture is always number + band + word ("28% ±4 · moist"), never colour or a gauge alone; the band uses a plus/minus sign, not a dash that reads as a date.
- Millimetres, kWh, dollars and days carry units and tabular figures in the chip, the target card and the receipt.
- The sparkline has a text summary and the feasibility chips are text + icon + colour; a failing chip is focusable and its enabling action is a real button.
- The install dialog traps focus, Escape closes it with a discard guard, and focus returns to the Sensors strip; the receipt is announced through a polite live region.
- At 360 px the advice chips wrap without horizontal overflow and every control is at least 44 px; Tab order is shop card -> field picker -> confirm.
- The shop and irrigation surfaces are axe-clean for serious/critical violations, and the moisture gauge's accessible name includes the band ("Moisture 28%, ±4%, moist").
- Reduced motion disables the gauge and band tweens; the number, band and word remain.

## Player mental model and learnability

- **Prerequisites:** the student knows irrigation applies water and costs energy, and that a sensor is something bought and placed on a field.
- **Likely misconception:** the probe gives an exact moisture number. Every surface must pair the number with a band and a confidence word, and the buy card must explain what the accuracy means.
- **First success:** buy a probe, install it on one field, and see the irrigation card's band narrow and a millimetre target appear where there was only a slider.
- **Teaching order:** the moisture band, the probe, the mm target, the feasibility chips, then settlement.
- **Safe practice:** the catalog card shows install hours and lifetime before purchase, the first irrigation previews water and energy cost, and the probe is cheap relative to a wasted pass.

## Usability risks

- **Installing twice on one field** - prevention: the field picker lists the existing probe and disables that row; recovery: the duplicate message names it and takes no cash.
- **Treating the reading as exact** - prevention: number + band + word everywhere; recovery: the band stays visible in the advice card and an expired fallback is labelled as the default band.
- **Ignoring a failed gate** - prevention: chips for water right, pipe, saturation and probe; recovery: each chip links to its enabling action instead of printing a tool id.
- **Expecting the probe to be worth its price in NAV** - prevention: "worth at most what you pay" on the buy card; recovery: the residual line in NAV shows the honest value and zero after expiry.
- **A missing reading read as dry** - prevention: "moisture unknown - default band", never 0%; recovery: the buy-probe suggestion and the fallback band.

## Emotional experience and pacing

- **Before:** curiosity - a tool that turns a guess into a measurement.
- **During:** growing confidence as the band narrows and a millimetre target appears where the player used to type 12.
- **After:** satisfaction when the target saves a pass or protects a crop before a stress alert.
- **Peak and ending:** the first decision the probe changes is the peak; the season water receipt is the ending. Remove false precision and "sensor as decoration".

## Juice and feedback moments

- **Install** (level 2, Guided): the probe glyph plants into the field row and the moisture sparkline starts; reduced motion: the chip appears instantly; sound: a soft thunk, opt-in.
- **Reading update** (level 1): the band narrows and the confidence word changes; reduced motion: same; sound: none.
- **Irrigation settled** (level 2, Guided; level 1 in Manual): the receipt posts millimetres, water and kWh; reduced motion: final values; sound: water, opt-in. The AI cockpit stays at level 0 with the trace only.

## Open questions

- Does a ± band actually change behaviour, or do students anchor on the number regardless?
- How many fields before probes feel like a fleet rather than a single purchase?
- Is "worth at most what you pay" the right way to talk about NAV to a student?

## Acceptance criteria

- [ ] A student can buy, install and read a probe without reading JSON or a tool name.
- [ ] The probe's accuracy is shown as an error band with a confidence word, not false precision.
- [ ] A duplicate install is refused without taking cash, and the existing probe is shown first.
- [ ] The advice gives a millimetre target and names every failed feasibility gate with an enabling action.
- [ ] Irrigation water and energy post once and appear in the journal.
- [ ] The probe persists through the year boundary and its residual value is counted in NAV at most once.
- [ ] An expired or missing probe falls back to the default band and says so on the advice card.
- [ ] No raw tool name, JSON or sensor id appears on the shop, field or advice surface; the device is named "Soil-moisture probe".
- [ ] Moisture is always a number with a band and a word; a missing reading is stated, not zero.
- [ ] A test names the band behaviour: the displayed band comes from published accuracy and never from hidden moisture.

## Core dependencies (out of scope)

- Hidden soil moisture, noise draws, accuracy multipliers, feasibility rules, water rights, pivot condition and pass settlement are engine-owned; the UI displays what is published.
- Sensor catalog rows (price, accuracy, focuses, lifetime) are content; the UI reads them.
- Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists.
- The moisture band itself is engine-owned: the UI can render a band only when the record publishes one.
