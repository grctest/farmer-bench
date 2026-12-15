# Farm weather station - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-02-farm-weather-station.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the weather strip already shows a temperature band, seeded-estimate labels and today's spray/harvest/outdoor windows, and the Info desk has a forecast-skill audit, but no surface is station-backed, the Shop cannot sell a station, and the work-window reasons, enabling actions and any future-day verdict are dropped before the player sees them.

## What the prompt asks for

- Buy and install one farm-wide station - no field picker - with price, accuracy, install hours and lifetime visible.
- Tighten the published weather and forecast error band from the station's accuracy, and label every affected read as station-backed.
- Change at least one real decision: work-window flags, forecast-skill review, scouting timing or irrigation timing.
- Post the purchase once, persist the station through the year boundary, count its residual in NAV once, and show the enabling tool when it is absent.
- Refuse duplicate installs kindly and explain that one station covers the farm.
- Guided Farm: a Weather card with a station-backed chip and forecast confidence, spray/bale/irrigate chips, and a "Buy a weather station" suggestion when forecasts are default quality.
- Manual: Shop -> Sensors & Information, My sensors, a Weather panel with forecast, confidence and skill audit, and work forms that read the flags.
- AI cockpit: a trace of reading the forecast, noting the confidence band and choosing a work window or deferring.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with price, accuracy, install hours, lifetime | no | no | no | No Sensors tab (`shop-dialog.tsx:8-23`); the station row exists only in the engine catalog (`info-sensors.ts:72-83`) and the raw `get_sensors` payload (`info-economy.ts:429-465`) |
| Buy and install farm-wide, no field picker | partial | partial | no | Buy is reached from a field or selected entity (`field-desk.tsx:1383-1391`; `selected-entity.tsx:87-92`); the engine ignores a field for a farm-wide device (`info-economy.ts:322-334`) but no one-click farm-wide flow exists |
| Station-backed chip on affected reads | no | no | no | No station label in `weather-strip.tsx` or `info-desk.tsx`; `WeatherView` carries no station or confidence field (`protocol.ts:3234-3237`) |
| Tightened band from station accuracy | partial | partial | no | 7-day outlook shows a temperature p10-p90 band and "estimate · seeded" (`weather-strip.tsx:50-54`, `:161-173`); the station multiplier is applied to advice (`info-sensors.ts:252-256`; `info-advice.ts:544-550`) and published as `marketSensorMultiplier` (`info-advice.ts:770-785`) but never shown |
| Work-window flags for spray / bale / irrigate | partial | partial | no | Only spray, harvest and outdoor are projected, today only (`observe-views.ts:2306-2315`; `weather-strip.tsx:143-158`); the engine assesses exactly those three (`work-windows.ts:189-194`) |
| Work-window reasons and next good window | partial | no | no | The engine produces reasons, codes and `enablingTool` (`work-windows.ts:235-292`); the projection keeps only status and code (`observe-views.ts:2306-2315`); the strip states no future-day verdict is published (`weather-strip.tsx:155-157`) |
| Forecast-skill audit | no | partial | no | Info desk Skill tab shows forecasts, resolved and mean error per topic with a small-sample note (`info-desk.tsx:2049-2117`; `sensor-plan.ts:539-588`); no link from the weather surface |
| My sensors row for a farm-wide device | no | partial | no | The Field column reads "farm-wide" (`info-desk.tsx:1464-1496`); the field desk lists farm-wide devices separately (`field-desk.tsx:1640-1650`) |
| Empty state with the enabling purchase | no | no | no | The strip returns null when weather is absent (`weather-strip.tsx:73-74`); no "no station" card exists |
| Duplicate refusal explaining one covers the farm | no | partial | no | The engine guard refuses before cash (`info-economy.ts:335-358`); the copy is "That field already carries this device. One probe per field" (`language.ts:195-196`), wrong for a farm-wide station |
| Persist, age, residual in NAV once | partial | partial | no | `sensorRows` computes expiry and days left (`sensor-plan.ts:82-160`); residual is summed in the Info desk (`info-desk.tsx:1176-1194`, `:1499-1504`); the NAV bucket is engine-side (`scoring.ts:384-403`); no weather link |
| AI trace of forecast -> confidence -> window | no | no | partial | Rounds group tool names and error codes (`decision-trace.ts:76-160`; `decision-trace-panel.tsx:165-247`); no confidence or work-window context |

Legend: **yes** = the flow exists and is legible end to end; **partial** = a generic or incomplete affordance exists; **no** = nothing in the dashboard.

## Gaps

- The station cannot be discovered or bought deliberately. There is no Sensors & Information shop tab (`shop-dialog.tsx:8-23`) and no farm-wide install entry; a player must open a field's sensor button and find the station in a picker.
- Nothing is station-backed. The weather strip does not know a station exists, and `WeatherView` has no station or confidence field (`protocol.ts:3234-3237`), so the chip cannot be rendered honestly yet.
- The station's real effect is invisible: it multiplies weather and market advice noise (`info-sensors.ts:252-256`; `info-advice.ts:544-550`) and the advice result publishes the multiplier and, for price only, before/after bands (`info-advice.ts:770-800`), but no advice panel shows them.
- Work windows are thin: spray, harvest and outdoor, today only (`weather-strip.tsx:143-158`). Reasons and enabling tools exist in the engine (`work-windows.ts:235-292`) but are stripped by the projection (`observe-views.ts:2306-2315`); baling and irrigation have no flag at all.
- The 7-day outlook publishes precipitation bands on the wire (`protocol.ts:3224-3233`) but renders only the temperature band (`weather-strip.tsx:50-54`); rain uncertainty is dropped.
- `WeatherView.today` is `unknown` (`protocol.ts:3235`) and the strip parses it by convention (`weather-strip.tsx:75-85`); every field is defensive.
- The skill audit exists but is buried in the Info desk and is not linked from the weather surface; it also aggregates forecast records rather than showing the station's own effect.
- The duplicate message is written for a field probe (`language.ts:195-196`), contradicting the farm-wide mental model.
- An expired station has no visible consequence on the weather panel; the field strip says "expired" but the forecast does not say it fell back to the default band.
- There is no empty state naming the purchase as the next action, and no Guided suggestion when forecasts are default quality (`suggestions.ts:100-269`).
- The residual NAV note is a record-field sum in the Info desk (`info-desk.tsx:1176-1194`) with no link to the finance NAV panel.

## Proposed UX

- **Weather card** in the farm summary beside the existing strip: a confidence chip ("station-backed" or "default band"), the run regime and hazard chips already present (`weather-strip.tsx:97-141`), and three work-window chips - Spray, Bale, Irrigate - each with a word (good / marginal / blocked), a reason sentence and a next-good-window line when the engine publishes one. With no station, one suggestion: "Buy a weather station - $650 sharpens every forecast."
- **Weather panel (Manual):** today and the next days with temperature, rain chance and amount, wind and humidity, each with its band or "uncertainty not published", a station-backed badge on affected values, and a link to the skill audit.
- **Work-window card:** one row per operation with flag, reason ("wind 7 m/s - too high for spraying"), next good window, and a footer that says "today only" when no future verdict exists.
- **Shop -> Sensors & Information:** the station card with price, accuracy ("weather and forecast error ×0.5"), install hours, lifetime, "covers the whole farm", and a details expander. Buy opens a one-click install with a receipt (cash before/after, 4 owner hours, lifetime end day, NAV note).
- **Duplicate path:** "You already have a farm weather station (installed day X). One covers the whole farm." with a link to My sensors; no cash is taken.
- **My sensors:** the station row with install date, lifetime, status and "farm-wide", plus Replace when expired.
- **Expired state:** the weather card shows "default band - station expired" with Replace; the band visibly widens rather than silently changing.
- **Empty state:** "No weather station. Forecasts use the default band; a station costs $650 and sharpens them."
- **Primary flow:** notice a flip-flopping window -> suggestion opens the station card -> one-click install -> receipt -> the band narrows and the station chip appears -> the next window decision cites the station -> the skill audit shows whether it helped.

## Data and server needs

- `WeatherView` (`protocol.ts:3234-3237`) needs a station-backed or confidence field, or the panel must read installed sensor rows and the published multiplier separately; `today` should be typed instead of `unknown`.
- Publish work-window reasons and `enablingTool` (`work-windows.ts:235-292`) alongside status and code (`observe-views.ts:2306-2315`); a future-day or next-good-window verdict is engine-owned.
- Surface `errorBandBeforeSensor`, `errorBandAfterSensor` and `marketSensorMultiplier` (`info-advice.ts:770-800`) in the advice panel, and publish before/after bands for weather topics, not just price.
- Expose `SENSOR_CATALOG` (`info-sensors.ts:34-91`) to the Shop projection.
- Render the already-published precipitation and humidity bands (`protocol.ts:3224-3233`); no server change is needed for those.
- Join the residual NAV value to the finance NAV bucket (`scoring.ts:384-403`) instead of summing record fields (`info-desk.tsx:1176-1194`).
- Type `DeskViews.information` (`protocol.ts:2438` is `unknown`) so the weather and skill cards stop re-sniffing raw records.

## Accessibility

- Forecast values are numbers with units and bands ("12-18 °C, 80% band"), never colour-only; missing uncertainty is the words "not published", not a blank.
- Work-window flags use text + icon + colour, and the reason is always a full sentence, not a code.
- The skill-audit table has a caption and a text summary ("mean absolute error 1.8 °C over 12 resolved forecasts - small sample").
- The purchase dialog traps focus, Escape closes it, and focus returns to the station card; the receipt is announced politely.
- At 360 px the forecast rows and the skill table stack without horizontal overflow and every target is 44 px; Tab order is station card -> confirm -> receipt.
- The weather panel is axe-clean for serious/critical violations, and each work-window chip's accessible name matches its visible text plus reason ("Spraying blocked - wind 24 km/h").
- Reduced motion disables weather-icon animation; the numbers, bands and station chip remain.

## Player mental model and learnability

- **Prerequisites:** the student knows weather gates spraying, baling and irrigation, and that a forecast is not a measurement.
- **Likely misconception:** the station reveals exact weather. It only narrows the band, so the confidence word must stay beside every value.
- **First success:** install the station and watch one work-window flag stabilize or flip with a station-backed chip.
- **Teaching order:** the forecast band, the station, the work-window flags, then the forecast-skill audit.
- **Safe practice:** there is no field binding, the purchase preview shows the NAV note, and install is one click with a receipt.

## Usability risks

- **Trying to install per field** - prevention: "farm-wide - no field needed" on the card; recovery: the install has no field picker at all.
- **Buying a second station** - prevention: My sensors shows the existing one; recovery: the duplicate message links to it and takes no cash.
- **Mistaking the band for certainty** - prevention: band plus confidence word; recovery: the skill audit shows past forecast error.
- **A missing forecast value read as zero rain** - prevention: "not published" outside the horizon, never 0 mm; recovery: the best available outlook is offered.
- **Ignoring the skill audit** - prevention: a link from the weather panel with the latest mean error; recovery: a summary with an honest small-sample note.

## Emotional experience and pacing

- **Before:** mild curiosity about sharper forecasts.
- **During:** satisfaction as the band narrows and the flags stop flip-flopping.
- **After:** confidence in the day's work-window choices, and humility from the audit.
- **Peak and ending:** the first changed work-window decision is the peak; the season's skill audit is the ending. Remove decision fatigue and false certainty.

## Juice and feedback moments

- **Station installed** (level 2, Guided): the weather band narrows and the station-backed chip appears; reduced motion: instant; sound: none. Manual stays level 1, the chip with no tween.
- **Work-window flag changes** (level 1): the flag flips with its reason line; reduced motion: same; sound: none.
- **Forecast confirmed by rain** (level 3, earned milestone in Guided): the panel matches forecast against actual; reduced motion: the final comparison; sound: rain, opt-in. The AI cockpit stays level 0.

## Open questions

- Does one station per farm feel like a real decision, or too automatic?
- What makes a student open the skill audit without being told?
- Is the default band wide enough to make the purchase feel worth it?

## Acceptance criteria

- [ ] A student can buy and install a farm-wide station without picking a field, and without reading JSON or a tool name.
- [ ] The tightened error band and station-backed label appear on affected reads.
- [ ] At least one real decision (work window, timing or audit) visibly changes.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The station persists through the year boundary and is counted once in NAV.
- [ ] The forecast never exposes hidden weather truth.
- [ ] No raw tool name, JSON or station id appears on the shop or weather surface; the device is named "Farm weather station".
- [ ] Every forecast value carries a unit and a band; a missing value is "not published", not zero.
- [ ] The work-window flag shows its reason and the next good window before an operation is planned.
- [ ] A test names the honesty behaviour: the station narrows the published band and never exposes the hidden weather draw.

## Core dependencies (out of scope)

- Hidden weather, forecast generation, noise draws and accuracy multipliers are engine-owned; the UI displays the published band and flags.
- Sensor catalog rows are content; the UI reads them.
- The exact effect of the station on each downstream decision is a core rule; the UI shows which decisions cite it.
- Future work-window verdicts and a next-good-window need engine support; the UI says so until they exist.
