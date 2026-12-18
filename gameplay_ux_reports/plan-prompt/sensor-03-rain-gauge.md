# Rain gauge - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/sensor-03-rain-gauge.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the gauge is a real catalog device that already tightens scouting noise and appears as a sensor chip in the Field and Info desks, but no surface names it, shows a field-local rainfall number or explains what it is not - and the engine still files it as a moisture sensor, which contradicts the card's honesty promise. The client seam can read a `value`/`unit` pair from a record (`sensor-plan.ts:134-135`, `:158-159`), but `InstalledSensor` publishes no reading (`info-state.ts:24-38`) and the field strip renders none (`field-desk.tsx:1607-1616`). The gauge and the yield monitor also share the same public kind, `field_sensor`, so any scouting improvement they cause is indistinguishable (`info-sensors.ts:60-70`, `:230-232`; `info-records.ts:36-38`).

## What the prompt asks for

- Buy and install a field-bound gauge with price, accuracy, focus scope, install hours and lifetime visible before cash moves.
- Bind one gauge to one real field with a unique id; refuse a duplicate or unbound install without taking cash.
- Say plainly what it covers (pest, weed and stand scouting) and what it does not (soil moisture, weather forecast).
- Show a local rainfall reading with an error band on the field, and a scouting read labelled "local gauge" versus "farm estimate".
- Make a reading change at least one real scouting or intervention decision, not just a prompt string.
- Price the device honestly in NAV, keep it through the year boundary, and post the purchase once.
- Guided Farm: a Field sensors strip, a scouting card, and a Shop suggestion before the first scouting visit.
- Manual: Shop -> Sensors & Information, My sensors, field -> Sensors, the scouting form and history, the NAV breakdown.
- AI cockpit: a trace of the model reading the gauge and citing a field-local rainfall number.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gauge discoverable with price, accuracy, scope, install hours, lifetime | no | partial | no | The Shop has no sensors tab (`shop-dialog.tsx:17-32`); the catalog row (`info-sensors.ts:35-46`) reaches the client only through the generic `get_sensors` form (`info-economy.ts:430-464`) |
| Buy posts cash and hours once | partial | partial | no | Buy is offered only from a field or selected entity (`field-desk.tsx:1653-1670`; `selected-entity.tsx:96-101`, `:181-190`); the engine charges once (`info-economy.ts:367-399`) |
| Install bound to one field with a unique id | partial | partial | no | Field devices require `field_id` (`info-economy.ts:305-315`) and get a `SEN-...` id (`:385-391`); the chip shows kind plus raw id (`field-desk.tsx:1597-1638`) and there is no install receipt |
| Duplicate or unbound install refused without cash | partial | partial | no | Guards run before `payCash` (`info-economy.ts:305-315`, `:336-358`, `:393-398`); copy is generic "One probe per field" (`language.ts:202`); the field choice lists no existing gauge first |
| Local rainfall reading with an error band | no | no | no | `InstalledSensor` carries no reading (`info-state.ts:24-38`); only farm-wide rain exists (`farm-summary.tsx:235-237`) and a season-rain estimate against a regional average (`field-desk.tsx:1270-1284`) |
| Scouting read labelled gauge-backed versus farm estimate | no | no | no | The gauge tightens scouting noise (`info-sensors.ts:237-249`; `field-work.ts:844-859`) but no card names the source or shows a before/after band |
| Coverage explainer - what it does and does not cover | no | no | no | The coverage matrix lists sensor kinds per field only (`info-desk.tsx:1506-1549`); no moisture/forecast exclusion text and no link to the probe or station |
| Scope honesty - never a moisture or forecast number | no | no | no | `toSensorState` maps `rain_gauge` to `soil_moisture` (`info-records.ts:36-38`) and `moistureNoiseMultiplier` consumes it for irrigation advice (`sensor-irrigation.ts:189-236`, kinds at `:197-203`); `field_sensor` is also a moisture scouting kind (`info-sensors.ts:227-229`) |
| A reading changes a visible decision | partial | partial | no | The scouting noise effect is real (`info-sensors.ts:237-249`) but invisible; no suggestion or hint mentions the gauge (`suggestions.ts:126-448`) |
| Persists, expires, counts once in NAV | partial | partial | no | Days-left and expired chip (`field-desk.tsx:1622-1636`); NAV bucket is engine-side (`scoring.ts:362-381`); the Info desk residual line sums record fields (`info-desk.tsx:1177-1195`, `:1500-1505`) |
| AI trace cites the gauge read | no | no | no | Trace entries carry tool names and error codes only (`decision-trace.ts:94-149`; `decision-trace-panel.tsx:348-409`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No gauge identity in the player's language: every sensor surface prints the record kind and id (`field-desk.tsx:1602-1603`, `:1599`; `info-desk.tsx:1474-1477`), never "Tipping-bucket rain gauge" or its scope, even though `sensorRows` already reads `sensorId` (`sensor-plan.ts:92`).
- The derived "Sensor id" choices are installed sensor records (`entity-options.ts:415-445`, compound aliases at `:466-474`), while the engine expects catalog ids such as `rain_gauge` (`info-economy.ts:282-296`); a player can pick an id the engine rejects.
- The gauge is filed as a moisture sensor: `toSensorState` maps `rain_gauge` to `soil_moisture` (`info-records.ts:36-38`), `moistureNoiseMultiplier` accepts `soil_moisture` (`sensor-irrigation.ts:197-203`), and `field_sensor` counts toward moisture scouting (`info-sensors.ts:227-229`). The gauge therefore tightens moisture advice - exactly the confusion the prompt says the UI must prevent.
- The catalog promises "Field rainfall and canopy-wetness observations" (`info-sensors.ts:44-45`), but no engine consumer reads the gauge for canopy wetness; the only `rain_gauge` references are the catalog, the residual map and the moisture-kind mapping (`info-sensors.ts:272-284`; `info-records.ts:36`).
- No field-local rainfall number exists to display: installed sensors store no reading (`info-state.ts:24-38`), and field rain is a weather-wide value with no band (`farm-summary.tsx:235-237`).
- No scouting card and no source label: the effect exists (`info-sensors.ts:237-249`; `field-work.ts:844-859`) but the UI never says "source: rain gauge on this field" versus "source: farm estimate", and there is no before/after band.
- The coverage story is a kind list, not a scope explainer (`info-desk.tsx:1506-1549`): no "does not measure soil moisture or forecast" line and no link to the probe or station.
- The residual sentence is effectively dead: `get_sensors` already publishes `residualBySensorId` (`info-economy.ts:449-460`), but the Info desk sums `residualCents` record fields (`info-desk.tsx:1177-1195`, `:1500-1505`) and the NAV bucket is engine-owned (`scoring.ts:362-381`).
- Expiry is visible but mute: an expired chip says "expired - replace it" (`field-desk.tsx:1629-1635`) without saying the scouting band reverted to the farm estimate.
- No "what it is not" path: a player who wants moisture has no wrong-device message pointing at the probe, and one who wants a forecast has none pointing at the station.
- (new) The gauge and the yield monitor both map to `field_sensor`, and that kind tightens pest, weed and stand scouting identically (`info-sensors.ts:60-70`, `:230-232`; `info-records.ts:36-38`), so no scouting result can be attributed to the gauge rather than the monitor.

## Proposed UX

- **Shop -> Sensors & Information** gains a real product card: gauge icon, "Tipping-bucket rain gauge", $180, "narrows scouting error to 72%", "1 owner hour", "80 ac per unit", "5-year life", a focus chip "pest · weed · stand scouting", and a "what it is not" line linking the probe and station.
- **Install confirm:** the field picker lists crop, acres and any existing gauge ("already has a gauge, installed day 87 - pick another field"); the confirm previews cash, owner hours and the NAV note "worth at most what you pay"; there is no dry run for observe tools, so this confirm is the only preview.
- **Field detail -> Sensors strip:** a gauge chip reading "Rain gauge · 12.4 mm ± 1.8 · last rain 3 days ago · field-local", with a text alternative and an "expired - band reverted to farm estimate" state.
- **Scouting card:** "Scout this field" with two source lines - "Farm estimate · band ± 9.1" and "Rain gauge on this field · band ± 6.6" - and the supported verb (Scout, Spray or Defer) each band implies.
- **Coverage explainer:** a three-row table - this gauge: pest, weed, stand scouting; soil probe: root-zone moisture; weather station: farm-wide forecast - each row with its glyph and a link.
- **Gauge detail:** install day, field, life left, last reading, and a "this gauge narrowed N scouting reads" counter once the engine publishes it.
- **NAV line:** "Sensor residual in NAV: $180 - a device is worth at most what you paid", fed by the published residual map, with an expired device at its honest value.
- **Empty state:** "No gauge on this field. Rain is currently a farm-wide estimate - a gauge makes it field-local; it does not measure soil moisture."
- **Primary flow:** field -> Sensors strip -> Buy a gauge -> field picker -> install receipt -> scouting card shows the narrower band -> scout -> the receipt names the gauge as the source.

## Data and server needs

- A typed sensor catalog in `TurnContext` (id, name, kind, cost, install hours, coverage acres, lifetime, noise, description) instead of only the `get_sensors` payload (`info-sensors.ts:34-95`; `info-economy.ts:430-464`).
- A field-level sensor read projection (sensor id, catalog id, field, installed day, life left, status, last reading, band, confidence word) on `FieldSensorTile` (`view-model.ts:46-59`), which has no reading or band fields today.
- Fix the `SensorState` kind mapping so a rain gauge is not published as `soil_moisture` (`info-records.ts:28-55`), or document it and stop feeding moisture advice from it (`sensor-irrigation.ts:189-236`).
- Carry the scouting noise source (sensor id, multiplier, band before/after) onto the scouting record instead of a bare multiplier; the tool already returns `sensorMultiplier` and `subscriptionMultiplier` (`info-economy.ts:780-784`).
- Publish `residualCents` per installed sensor into the NAV projection; the value exists in `get_sensors` (`info-economy.ts:449-460`) and the sensors NAV bucket exists (`scoring.ts:362-381`).
- Type `DeskViews.information` (`protocol.ts:2788` is `unknown`) so the gauge card can be built without re-sniffing raw records.

## Accessibility

- Rainfall always reads as a number, a unit (mm), a band and a word ("field-local"); colour is a fourth channel, never the first.
- The gauge, probe and station are text + icon + colour chips, and the coverage explainer is a real table with headers, not a legend.
- The install dialog traps focus, returns focus to the Sensors strip, and announces the receipt through a polite live region.
- Millimetres, dollars and days use tabular figures and explicit units in the confirm, the chip and the NAV line.
- At 360 px the coverage table reflows to stacked rows without horizontal overflow and every target is 44 px; Tab order is shop card -> field picker -> confirm.
- The shop and scouting surfaces are axe-clean for serious/critical violations, and the gauge chip's accessible name matches its visible read ("Rain 18 mm ±3, field-local").
- Reduced motion stops the gauge-tip animation and the band tween; the final millimetres and band still appear.

## Player mental model and learnability

- **Prerequisites:** the student knows rain helps a crop, that scouting follows rain, and that a field is a specific place.
- **Likely misconception:** a rain gauge measures soil moisture or predicts weather - currently reinforced by the engine's own `soil_moisture` mapping (`info-records.ts:36-38`). The coverage card must say what it does not do.
- **First success:** install on one field, scout it, and see the read labelled "source: rain gauge on this field" with a visibly narrower band.
- **Teaching order:** local rainfall, scouting scope, what the gauge is not, then NAV.
- **Safe practice:** it is a cheap one-field device, the confirm shows cash and hours, and the band comparison is visible before the scouting charge.

## Usability risks

- **Picking an installed sensor id from the "Sensor id" select** - prevention: replace the instance-id options with catalog product cards; recovery: `UNKNOWN_ID` names the available catalog ids (`info-economy.ts:282-296`).
- **Installing a second gauge on one field** - prevention: the field picker shows the existing gauge and disables the row; recovery: the duplicate refusal keeps cash untouched (`info-economy.ts:336-358`) and must name the gauge, not "probe" (`language.ts:202`).
- **Asking the gauge for moisture** - prevention: the coverage explainer links the probe; recovery: a wrong-device message with the right device and no purchase.
- **Over-trusting one field's rain as farm-wide** - prevention: the "field-local" label on every read; recovery: compare with the weather station's farm-wide context.
- **A missing rainfall value read as 0 mm** - prevention: "no rain recorded yet" is distinguished from a real 0, with days since install; recovery: the farm estimate is shown beside it.

## Emotional experience and pacing

- **Before:** a small, practical curiosity - "how much rain actually fell here?"
- **During:** quick and local - one field, one number, one scouting decision.
- **After:** confidence in a scouting call, and calm when the band says "not worth a visit".
- **Peak and ending:** the first scouting read that changes a decision is the peak; the season NAV line is the ending. Remove the feeling that the gauge is a toy.

## Juice and feedback moments

- **Install** (level 1): the gauge chip settles onto the field's Sensors strip with its field-local tag; reduced motion: the chip appears instantly; sound: none.
- **Rain event** (level 2, Guided): the gauge tips and the millimetres tick up beside the band; reduced motion: the final number appears; sound: rain patter, opt-in.
- **Scouting band narrows** (level 1): the before and after bands show with the source label; reduced motion: same values without the tween; sound: none. The AI cockpit stays level 0 with the trace only.

## Open questions

- Is a single-field gauge worth its price before the first scouting payoff, or should the first one be a tutorial gift?
- After one purchase, can students tell the gauge, the probe and the station apart in one sentence?
- Should the chip show days since rain, or only the last amount, to avoid implying a forecast?

## Acceptance criteria

- [ ] A student can buy, install and use a gauge without reading JSON or a tool name.
- [ ] The gauge's scope is explicit: scouting covered; moisture and forecast not covered.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] A reading visibly improves at least one scouting or intervention decision, labelled with its source.
- [ ] The purchase posts once, persists through the year boundary, and is counted once in NAV.
- [ ] The gauge never publishes hidden field truth and never renders a moisture or forecast number.
- [ ] No raw tool name, JSON or sensor id appears on the shop, field or scouting surface; the device is named "Rain gauge".
- [ ] Rainfall is a number with a band, a unit and a field-local label; a missing value is not 0 mm.
- [ ] The scouting card shows the before/after band and its source before the visit is planned.
- [ ] A test names the scope behaviour: the gauge never renders a moisture or forecast number and points to the probe or station instead.

## Core dependencies (out of scope)

- Hidden rainfall draws, noise multipliers, scouting math and residual valuation are engine-owned; the UI displays the published band and scope.
- Sensor catalog rows (price, accuracy, coverage, life) are content; the UI reads them.
- Moisture and forecast truth belong to the probe and station; this prompt only points at them.
- Whether a field device can be resold or moved is a core capability; the UI exposes it only if it exists.
