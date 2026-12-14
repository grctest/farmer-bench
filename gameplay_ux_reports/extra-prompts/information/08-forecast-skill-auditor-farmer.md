# Forecast-skill auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine scores weather and price forecasts with MAE, bias, Brier and interval coverage, but the dashboard shows only a client-side mean-error table; the weather strip exposes a wet/dry regime chip and a point-value 7-day grid with no interval ends, source, confidence or age, and there is no market forecast card or pending chip.

## What the prompt asks for

- Every forecast shows its range, its source, its confidence and its age.
- The player can submit weather and price forecasts through the same documented form.
- The calibration report covers every variable the forecast form accepts.
- A short per-variable skill summary says whether the player runs wide, narrow, high or low.
- A forecast can change a planting, spraying or selling choice, with the reason visible on the result.
- A variable that cannot be submitted or scored is named honestly instead of being silently omitted.
- A weather strip with today, three-day and week bands, each drawn as a labelled range with source and age.
- A market forecast card with a price range and a "thin market"/"wide range" note.
- A forecast form with variable picker, value and low/high inputs with units, target day, and a preview of the claimed interval.
- A calibration report with hit count, average miss, width trend and a plain verdict such as "you run narrow on rain".
- Empty, unavailable, interval-warning and low-sample states, and a pending chip until a call resolves.
- Manual brief forms and an AI-cockpit brief that shows each call's interval and scored result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Interval with range, source, confidence, age | no | no | no | `weather-card.tsx:91-114` shows point chips plus one regime chip; `observe-views.ts:1872-1895` publishes 80% bands with `uncertaintyLabel` but the card ignores them |
| Submit both weather and price | partial | partial | partial | `action-catalog.ts:588-596` labels the only entry "Submit a price forecast" while `submit_forecast` accepts weather too (`info-economy.ts:1158-1170`) |
| Calibration covers every accepted variable | no | partial | no | `info-desk.tsx:734-791` renders a client-side subset; the engine report covers `byVariable` for weather and price (`marketing-plan.ts:465-540`) |
| Per-variable skill direction (wide/narrow/high/low) | no | no | no | `sensor-plan.ts:385-426` computes only count, resolved and mean absolute error |
| Forecast cited in a decision | no | no | no | No forecast id appears on a work order; `decision-trace.ts:166-241` groups tool calls, not forecast reasons |
| Honest gap for unscored variables | partial | no | no | A row can print "not scored" (`info-desk.tsx:780`), but accepted variables are never compared with scored ones |
| Weather strip with bands | no | no | no | `weather-card.tsx:116-134` is a 7-day point grid (`tMaxC`/`tMinC`/`precipMm`), no low/high band |
| Market forecast card with price range | no | no | no | `market-depth.tsx:526-540` lists topic, value, horizon and error; no interval or thin-market note |
| Forecast form with interval preview | no | partial | no | Generic `ActionDialog` from the tool schema; `p10`/`p90` are optional engine fields (`info-state.ts:136-153`) with no preview |
| Calibration with hits, miss size, width trend | no | partial | no | Mean-error table only (`info-desk.tsx:741-785`) |
| Interval and low-sample warnings | no | no | no | Only a static footnote (`info-desk.tsx:786-789`) |
| Pending chip until scored | no | no | no | `ForecastSubmission` holds the target day (`info-state.ts:136-153`); no UI lists pending calls |
| Empty and unavailable states | partial | partial | no | `info-desk.tsx:735-738` empty text; no unavailable state for an unscored family |
| Filter variables in the report | no | no | no | No report filter exists |

Legend: yes = the surface fully supports it; partial = some support or only in one mode; no = absent. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- `weather-card.tsx:71-114` receives `WeatherView.today` as `unknown` (`protocol.ts:1163-1166`) and reads only `forecastBand.band`; the published `forecastOutlook` bands, `uncertaintyLabel`, `basis: 'advisory-forecast'` and `settlementInput: false` never reach the player.
- `field-stand-card.tsx:72-93,133-150` is the only surface that prints a band ("rain 4-9 mm · estimate · ..."), proving the data path works, but it has no source, age or confidence, and it lives away from the weather card.
- `info-desk.tsx:244,734-791` uses `forecastSkill` from `sensor-plan.ts:385-426`: it averages `|error|` found in record fields, so it can print a number that disagrees with the engine's `forecastCalibrationReport` and it cannot show bias, Brier or coverage.
- `get_forecast_calibration` (`info-economy.ts:1331-1380`) is never referenced by any frontend file; there is no dashboard read path for the authoritative report.
- `toForecastRecordState` (`info-records.ts:142-180`) publishes `p10`/`p90`, `horizonDays` and `unit` but no `resolved`, `actual` or `error`, so the client table depends on untyped record fields (`sensor-plan.ts:396-400`).
- `action-catalog.ts:588-596` promises only a price forecast; the shared weather/price form the prompt asks for has no entry point, and the label actively misleads.
- No surface shows a forecast's age or source; the weather card's own 7-day grid is described as "derived from the run seed" (`weather-card.tsx:86-88`), which reads as fact rather than a seeded estimate.
- No pending state, no interval warning, no filter and no citation on a work order.

## Proposed UX

- **Weather strip** on the farm map: today's row shows each variable as a short band with labelled ends ("rain 2-7 mm"), a source chip ("engine forecast"), an age chip ("issued today · day 22") and a confidence word from `uncertaintyLabel`; the three-day outlook sits one layer down behind "Next 3 days", and the week grid stays as the coarse view.
- **Band detail popover**: opened by click or Enter on a band; one row per variable with p10/p50/p90, unit, and a fixed line "Estimate, not a settled value - the farm's weather is decided when the day resolves."
- **Market forecast card** at the sale desk: the next sale day's price range per commodity with units, a "wide range" note when the interval exceeds a published share, and an explicit "thin market" state when `marketReport` spread is wide.
- **Forecast form**: variable picker grouped Weather (`tMaxC`, `tMinC`, `precipMm`, `rainProbability`) and Price (commodity); value plus optional low/high; target day; a live preview "You claim 4-9 mm for day 22; last five outcomes ..."; unavailable variables are listed with a reason, never dropped.
- **Calibration report** in the season journal: filter chips All/Weather/Price; one row per accepted variable with verified samples, hit rate for intervals, mean miss with units, bias arrow ("you run high"), width trend ("narrower than last month") and a plain verdict; rows under the sample threshold carry a "provisional" badge; accepted-but-unscored variables show "not scored yet - no realized prices were recorded".
- **Primary flow:** notice a band -> open its detail -> submit a claim -> act on a field or sale with the forecast cited -> wait for resolution -> read the scored row with the realized marker.
- **Pending chip** in the report and on the submitted forecast record: "Rain 4-9 mm · waiting for day 22".
- **Empty state:** "No forecasts scored yet. Submit a call and come back after the day resolves." **Unavailable state:** "Price forecasts are not scored in this season. Weather forecasts are still accepted."

## Data and server needs

- Type `WeatherView.today` (`protocol.ts:1163-1166`) so `forecastOutlook`, `forecastBand`, `uncertaintyLabel` and `source` are projected explicitly instead of living in `unknown`.
- Publish `resolved`, `actual`, `error` and `intervalCovered` in `ForecastRecordState` (`info-records.ts:142-180`), or expose `get_forecast_calibration` as a bounded read included in `desks.information`.
- Include `byVariable`, `intervalCoverage` and the accepted-variable set with a scored/unscored flag in that read (`marketing-plan.ts:465-540,627`).
- Add a forecast subject list and unit per commodity to the market view (`observe.ts:610-617` already carries subjects, count and spread).
- Carry a `forecastId` on the work order or journal entry when an action cites one, so the citation can be inspected.
- Surface the `p10`/`p90` unit for price forecasts (`toForecastRecordState` already takes `priceUnit` from `info-economy.ts:1296-1300`).

## Accessibility

- Bands are text first ("6 to 11 mm, likely") with the drawn band as decoration; every range has a unit in both form and report.
- Hit and miss use words plus an icon, never red/green alone; "provisional" is a word, not a faded row.
- The form groups low and high inputs as a fieldset with per-field error text tied by `aria-describedby`; rejecting a submission never clears the entry.
- The calibration table keeps row and column headers, a caption naming the season, and tabular figures so widths align.
- Reduced motion: the realized marker appears in place; the band does not animate between days.
- "Calibration" is explained once in the glossary as "whether your ranges matched what actually happened".

## Player mental model and learnability

- **Prerequisites:** a forecast is a range of possibilities, not a promise, and a price forecast is scored in the commodity's own unit.
- **Likely misconception:** "A narrower forecast is a better forecast." The report must pair width with coverage so a bold miss reads as a miss, not as skill.
- **First success:** submit one rain interval and see it scored the next day with a realized marker.
- **Teaching order:** read a band -> submit a band -> see it scored -> read the per-variable summary -> adjust the next call.
- **Safe practice:** Manual mode's practice checkbox (`PlayScreen.tsx:400`) is the only practice path today; Guided Farm's start form (`GameScreen.tsx:640-690`) has none, so a practice week with free forecasts is a proposed unlock, not an existing one.

## Usability risks

- **A band is read as an exact prediction** - prevention: draw it as a range with labelled ends and the word "estimate"; recovery: the detail shows the last five outcomes.
- **A skill score is trusted after two samples** - prevention: sample count beside every score and a "provisional" badge; recovery: the row expands to the raw scored calls.
- **The report silently omits a promised variable** - prevention: list every accepted variable with a scored/not-scored state; recovery: the form and report link to each other.
- **Trust risk: price forecasts are typed but never scored** - prevention: disable or label an unscored variable in the picker; recovery: the report states the gap in plain words.

## Emotional experience and pacing

- **Before:** the competitive itch of a call to make, with a band already on screen.
- **During:** weighing width against confidence - too wide feels cowardly, too narrow feels bold.
- **After:** the small sting or glow of a scored guess, then a summary that reads like a personal almanac.
- **Peak and ending:** the peak is a bold interval that lands; the ending is the season summary. Remove the feeling that some variables are scored and others quietly ignored.

## Juice and feedback moments

- **Forecast scored** (level 2): the interval collapses onto the realized marker with a hit or miss tick; reduced motion: static marker; sound: a soft tick, opt-in.
- **Skill milestone** (level 3): five scored calls in one variable earn a small almanac badge in the journal; reduced motion: static badge; sound: a short chime, opt-in.
- **Wide-range warning** (level 1): the band ends pulse once when the range is unusually wide; reduced motion: a static note; sound: none.

## Open questions

- Should students submit explicit intervals, or pick from three preset bands (tight/typical/wide) that the engine maps to p10/p90?
- How many verified samples should a variable need before its skill verdict stops being "provisional"?
- Is price skill best shown beside the sale desk where the decision happens, or in the season report where the evidence accumulates?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every forecast shows its source, confidence label and age.
- [ ] Weather and price forecasts can both be submitted from the same form wherever the docs promise them.
- [ ] The calibration report scores every accepted variable, or states the gap honestly.
- [ ] A forecast used in a decision is cited on the resulting work order.
- [ ] Low-sample rows and interval misses are labelled in words, not colour.

## Core dependencies (out of scope)

- Forecast intervals, calibration scoring and the accepted variable set are engine-owned (`marketing-plan.ts`, `info-state.ts`); the UI displays them and never computes its own skill score.
- Whether a purchase or forecast changes a real decision is an engine-path question; the UI can only show the citation the engine actually recorded.
- If the engine does not score price forecasts in a season, the UI shows an honest gap rather than a fabricated score.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - `weather-card.tsx:71-114` receives `WeatherView.today` as `unknown` (`protocol.ts:1163-1166`) and reads only `forecastBand.band`; the published `forecastOutlook` bands, `uncertaintyLabel`, `basis: 'advisory-forecast'` and `settlementInput: false` never reach the player.
  - `field-stand-card.tsx:72-93,133-150` is the only surface that prints a band ("rain 4-9 mm · estimate · ..."), proving the data path works, but it has no source, age or confidence, and it lives away from the weather card.
  - `info-desk.tsx:244,734-791` uses `forecastSkill` from `sensor-plan.ts:385-426`: it averages `|error|` found in record fields, so it can print a number that disagrees with the engine's `forecastCalibrationReport` and it cannot show bias, Brier or coverage.
  - `get_forecast_calibration` (`info-economy.ts:1331-1380`) is never referenced by any frontend file; there is no dashboard read path for the authoritative report.
  - `toForecastRecordState` (`info-records.ts:142-180`) publishes `p10`/`p90`, `horizonDays` and `unit` but no `resolved`, `actual` or `error`, so the client table depends on untyped record fields (`sensor-plan.ts:396-400`).
  - `action-catalog.ts:588-596` promises only a price forecast; the shared weather/price form the prompt asks for has no entry point, and the label actively misleads.
  - No surface shows a forecast's age or source; the weather card's own 7-day grid is described as "derived from the run seed" (`weather-card.tsx:86-88`), which reads as fact rather than a seeded estimate.
  - No pending state, no interval warning, no filter and no citation on a work order.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
