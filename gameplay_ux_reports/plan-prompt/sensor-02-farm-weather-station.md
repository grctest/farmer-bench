# Farm weather station - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-02-farm-weather-station.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Manual Weather card already renders a forecast band and spray/harvest/outdoor chips, and the Info desk aggregates forecast skill, but nothing is labelled station-backed, the Guided Farm shows one weather line, and no work-window decision is visibly traced to an instrument.

## What the prompt asks for

- Buy and install one farm-wide weather station - no field picker - with price, accuracy, install hours and lifetime visible.
- Tighten the published weather and forecast band from the station's accuracy, and label every affected read as station-backed.
- Change at least one real decision: work-window flags, forecast-skill review, scouting timing or irrigation timing.
- Post the expense once, persist the station through the year boundary, count residual in NAV once, and show the enabling tool when absent.
- Refuse a duplicate install kindly and explain that one station covers the farm.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Station in a shop with price, accuracy, install hours, lifetime | no | no | no | No sensors tab in the shop (`shop-dialog.tsx:8-33`); `buy_sensor` is a humanised specialist form (`action-catalog.ts:1250-1264`) |
| Farm-wide install, no field picker | partial | yes | partial | Farm-wide devices skip the field requirement (`info-economy.ts:305-311`), but the form neither says "farm-wide" nor explains why no field is asked |
| Duplicate station refused kindly | partial | partial | no | `DUPLICATE_SENSOR` is returned by the engine (`info-economy.ts:325-340`); the player sees a bare code sentence in the outcome banner |
| Tightened band and station-backed label on affected reads | no | partial | no | The Weather card renders a single `forecastBand.band` chip (`weather-card.tsx:109-113`) with no source, before/after or "station-backed" wording |
| Work-window flags with reasons | no | partial | no | Spray/harvest/outdoor chips with a `code` tooltip (`weather-card.tsx:136-154`); no baling flag and no next-good-window line |
| Forecast-skill audit | partial | partial | no | Info desk table of forecasts, resolved and mean error per topic with a small-sample note (`info-desk.tsx:734-791`, `sensor-plan.ts:385-426`) |
| Empty state offering the station | no | no | no | No weather empty state exists; the Guided Farm summary simply omits weather when undefined (`farm-summary.tsx:83-87`) |
| Persist through the year and count once in NAV | partial | partial | no | Sensors persist in `info.sensors`; a `sensors` NAV bucket exists (`observability.ts:1417`) but no residual is published to the UI (`info-desk.tsx:246-264`) |
| Visible decision change | no | partial | no | The chips exist, but no before/after or "this changed because of the station" is recorded anywhere |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The only real Weather card lives in Manual (`PlayScreen.tsx:522`); the Guided Farm reduces weather to `high/low · rain · today` (`farm-summary.tsx:83-87`), so the mode that teaches never shows the forecast band or the work windows.
- `WeatherView.today` is typed `unknown` (`protocol.ts:1163-1166`), so the component digs into `forecastBand` and `workWindow` with `asRecord` (`weather-card.tsx:73-75`); the band exists but has no unit, source or interval semantics.
- Nothing distinguishes a station-backed read from a default read: the station's `noiseMultiplier` is applied in `weatherSensorMultiplier` (`info-sensors.ts:234-240`) and in the weather tool's interval tightening (`observe.ts:536-568`), but the UI cannot say so.
- No work-window reason is shown beyond a tooltip code (`weather-card.tsx:143-147`), and there is no "next good window in N days" line, so the flag can flip without the player knowing why.
- The station is not connected to any suggestion: the Shop suggestions and plan queue have no weather-instrument card, and `suggestions.ts` only maps frost/heat alerts to spray/irrigate.
- The forecast-skill audit is buried in the Info desk and has no entry point from the Weather card; it also cannot say whether the station improved the forecast it audits.
- No empty state explains the default band or names `buy_sensor` as the enabling tool, though the engine publishes exactly that kind of pointer elsewhere (`observe.ts:616`).
- The baling work window is missing from the chip trio (`weather-card.tsx:137`), although the prompt names baling explicitly.

## Proposed UX

- **Guided Farm Weather card** in the header/plan queue: today with icon, temperature, rain chance and amount, wind; an error band per value (`18 °C ± 2`); a `station-backed` or `default band` chip; and three work-window rows for spray / bale / irrigate with a flag word, a reason sentence and the next good window.
- **Station empty state:** "Forecasts use the broad default band. A farm weather station ($650, 4 owner hours) sharpens them." with Buy and Details; after purchase the chip flips and the band visibly narrows with a one-line before -> after.
- **Work-window card:** each operation as `good / marginal / blocked`, its reason in plain words ("wind 7 m/s is too high for spraying"), and the day the window reopens. A changed flag after install gets a one-time "changed by the station" marker.
- **Forecast-skill audit** reachable from the Weather card: forecast versus actual per day, bias and mean error, a confidence word, and an honest "small sample" note; a station-backed audit row says the band came from the station.
- **Shop card:** "Farm weather station - covers the whole farm, no field needed", price, band improvement, install hours, lifetime, and the NAV note. Install is one click with a receipt.
- Primary flow: Weather card -> empty state -> station card -> one-click install -> band narrows -> a work-window flag changes with its reason -> the audit confirms over the season.

## Data and server needs

- A typed `WeatherView` today payload: temperature, rain chance and amount, wind, each with value, unit, band and source (`default` or `station`), plus `workWindow` entries with status, reason and next-good day (`protocol.ts:1163-1166`).
- A `WeatherStationView` on the info slice: installed station, install day, lifetime left, noise multiplier and the reads it affects (`observe.ts:2444-2480`).
- Forecast-skill rows that carry the band source, so the audit can separate station-backed and default forecasts (`sensor-plan.ts:385-426`).
- `residualCents` for the station in the NAV projection so the Info desk residual line is real (`info-desk.tsx:532-537`).
- Protocol: extend the weather view and the bounded `information` desk (`protocol.ts:943`); no new engine rules are needed.

## Accessibility

- Every weather value is a number with unit and band, and the source is a word plus icon, not a colour.
- Work-window flags are text plus icon plus colour, with the reason as visible copy rather than a `title` tooltip.
- The skill-audit table keeps its caption and gets a text summary; the band comparison is not shown only as a chart.
- Reduced motion disables weather icon animation and band tweens; the final values are identical.
- Purchase receipt is announced politely and focus returns to the Weather card.

## Player mental model and learnability

- **Prerequisites:** the student knows weather gates spraying, baling and irrigation, and that forecasts are guesses.
- **Likely misconception:** the station reveals exact weather. Every read keeps its band and a confidence word, and the audit is the proof that forecasts can be wrong.
- **First success:** install the station, then see one work-window flag change with a reason and a station-backed chip.
- **Teaching order:** the band, the station, the work-window flags, then the skill audit.
- **Safe practice:** no field binding, a one-click install, and the band comparison shown before cash is committed.

## Usability risks

- **Trying to install per field** - prevention: "covers the whole farm - no field needed" on the card and in the confirm; recovery: there is no field picker at all.
- **Buying a second station** - prevention: the Weather card shows the installed station and its chip; recovery: the duplicate sentence with a link and no cash taken.
- **Mistaking the band for certainty** - prevention: band plus confidence word beside every value; recovery: the skill audit shows past forecast error.
- **Ignoring the audit** - prevention: a "How good is the forecast?" link on the Weather card; recovery: a summary with an honest small-sample note.

## Emotional experience and pacing

- **Before:** mild curiosity - the band looks wide and the flags flip.
- **During:** satisfaction as the band narrows and the work windows stop flip-flopping.
- **After:** confidence in the day's spray/bale/irrigate choice, tempered by the audit.
- **Peak and ending:** the first changed work-window decision is the peak; the season's skill audit is the ending. Remove decision fatigue and the feeling that the station is a trophy.

## Juice and feedback moments

- **Station installed** (level 2): the band contracts and the station-backed chip appears; reduced motion: instant new values; sound: none.
- **Work-window flag changes** (level 1): the flag flips with its reason line and a brief highlight; reduced motion: same text, no highlight; sound: none.
- **Forecast matched by rain** (level 3, first occurrence per season only): the panel sets forecast beside actual; reduced motion: static comparison; sound: rain, opt-in.

## Open questions

- Does one station per farm feel like a real decision, or too automatic?
- What makes a student open the skill audit without being told?
- Is the default band wide enough that the purchase feels worth its price?

## Acceptance criteria

- [ ] A student can buy and install a farm-wide station without picking a field, and without reading JSON or a tool name.
- [ ] The tightened band and a station-backed label appear on affected reads.
- [ ] At least one work window, timing or audit decision visibly changes.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The station persists through the year boundary and is counted once in NAV.
- [ ] The forecast never exposes hidden weather truth.

## Core dependencies (out of scope)

- Hidden weather, forecast generation, noise draws and accuracy multipliers are engine-owned; the UI displays only the published band and flags.
- Sensor catalog rows are content; the UI reads them.
- The exact effect of the station on each downstream decision is a core rule; the UI only shows which decisions cite it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The only real Weather card lives in Manual (`PlayScreen.tsx:522`); the Guided Farm reduces weather to `high/low · rain · today` (`farm-summary.tsx:83-87`), so the mode that teaches never shows the forecast band or the work windows. - still open
  - `WeatherView.today` is typed `unknown` (`protocol.ts:1163-1166`), so the component digs into `forecastBand` and `workWindow` with `asRecord` (`weather-card.tsx:73-75`); the band exists but has no unit, source or interval semantics. - still open
  - Nothing distinguishes a station-backed read from a default read: the station's `noiseMultiplier` is applied in `weatherSensorMultiplier` (`info-sensors.ts:234-240`) and in the weather tool's interval tightening (`observe.ts:536-568`), but the UI cannot say so. - still open
  - No work-window reason is shown beyond a tooltip code (`weather-card.tsx:143-147`), and there is no "next good window in N days" line, so the flag can flip without the player knowing why. - still open
  - The station is not connected to any suggestion: the Shop suggestions and plan queue have no weather-instrument card, and `suggestions.ts` only maps frost/heat alerts to spray/irrigate. - still open
  - The forecast-skill audit is buried in the Info desk and has no entry point from the Weather card; it also cannot say whether the station improved the forecast it audits. - still open
  - No empty state explains the default band or names `buy_sensor` as the enabling tool, though the engine publishes exactly that kind of pointer elsewhere (`observe.ts:616`). - still open
  - The baling work window is missing from the chip trio (`weather-card.tsx:137`), although the prompt names baling explicitly. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
