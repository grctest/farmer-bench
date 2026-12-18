# Forecast-skill auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported, and the half that matters most is missing. The player can submit a forecast and can read the engine's weather estimate, but nothing in the dashboard lets them audit it: the weather strip shows only the minimum-temperature band with no per-day source, confidence or age chip, the one forecast entry is still labelled "Submit a price forecast" while offering weather variables too, and the Forecast-skill audit is built from persisted forecast records that the engine never resolves - so its "Resolved" column is always 0 and its "Mean error" always "not scored", while the engine's real calibration report (MAE, RMSE, bias, Brier, interval coverage by variable) is computed on demand and never surfaced. That is precisely the rigged-exam feeling the prompt warns about.

## What the prompt asks for

- Every forecast shows its range, source, confidence and age.
- Weather and price forecasts can both be submitted through the same documented form.
- The calibration report covers every variable the form accepts, or states the gap honestly.
- A per-variable skill summary says whether the player runs wide, narrow, high or low.
- A forecast can change a planting, spraying or selling choice, with the reason visible.
- A weather strip with today, a three-day band and a week band, each a labelled range with source and age chips.
- A market forecast card with a price range for the next sale day and a thin-market / wide-range note.
- A forecast form with a variable picker (farmer words plus units), bounded low/high inputs defaulted from the published interval, a bounded target day defaulting to the next unresolved day, and a preview of the claimed interval.
- A calibration report with hit counts, average miss, width trend and a plain verdict ("you run narrow on rain").
- Interval-width and low-sample warnings, a pending chip, an empty state and an unavailable state.
- Brief Manual and AI-cockpit surfaces showing each call's interval and its scored result at settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Interval with range, source, confidence and age | no | no | no | `weather-strip.tsx:43-68` prints only `band.tMinC`; `WeatherDayView` carries `basis`/`estimate` but no uncertainty label, issuing day or horizon (`protocol.ts:3685-3707`); the HUD shows point values only (`view-model.ts:342-355`) |
| Submit weather and price through one documented form | partial | partial | no | All five variables are offered (`action-fields.ts:270-276,765-775`) but the entry is labelled "Submit a price forecast" (`action-catalog.ts:842-847`); no units, no per-variable bounds, no defaults |
| Calibration covers every accepted variable | no | partial | no | The audit groups entity records by topic (`sensor-plan.ts:539-588`, `info-desk.tsx:2050-2118`); the engine report has `byVariable` (`marketing-plan.ts:530-579`) but is only reachable as raw tool output (`info-economy.ts:1364-1406`) |
| Per-variable skill direction (wide/narrow/high/low) | no | no | no | The audit computes count/resolved/mean error only (`sensor-plan.ts:547-588`); engine `bias` (`marketing-plan.ts:558-567`) is never shown |
| Forecast cited in a decision | no | no | no | `WorkOrderView` has no forecast field (`protocol.ts:4624-4673`); the existing `forecastIds` basis disclosure (`protocol.ts:4696-4704`, `observation.ts:3982-4044`) is not rendered anywhere in `_astro` |
| Honest gap when a variable cannot be submitted or scored | partial | no | no | The strip footnote says days without a band have uncertainty not published (`weather-strip.tsx:181-184`); the form and report never say which variables are scored |
| Weather strip: today, 3-day and week bands with source and age | partial | no | no | 7-day grid with a band only for the 3 engine-outlook days (`weather-strip.tsx:154-180`, `observation.ts:5728-5735`); no source chip, no age chip, no per-day confidence |
| Market forecast card: next sale-day price range, thin-market note | partial | partial | no | Forecast rows print id/topic/value/p10-p90 with no unit (`market-depth.tsx:1070-1088`, `protocol.ts:1320-1331`); the futures board is a point-quote table with raw crop ids (`market-depth.tsx:1762-1831`); the only engine p10-p90 price band is historical and explicitly "never a forecast" (`market-desk.tsx:451-457`, `market-teach.ts:217-244`) |
| Forecast form: units, bounded/defaulted low/high, target day, interval preview | partial | partial | no | `action-fields.ts:765-775` (target day 1-365 only, no units/defaults); low/high sit under "More options" (`action-fields.ts:393-396`, `action-dialog.tsx:637-646`); preview is the joined field list (`action-dialog.tsx:508-515`); no dry run for observe tools (`registry.ts:235-253`) |
| Calibration report: hits, average miss, width trend, plain verdict | no | partial | no | Topic/count/resolved/mean-error table only (`info-desk.tsx:2056-2118`); the tool output exposes MAE/RMSE/bias/Brier/coverage but no width trend or verdict (`info-economy.ts:1385-1404`) |
| Narrow-interval and low-sample warnings | no | no | no | No warning path exists; only a static footnote that a small sample is noisy (`info-desk.tsx:2113-2115`) |
| Pending chip until scored | no | no | no | No pending surface in `info-desk.tsx`; `ForecastView.resolved` is always false (`observe-views.ts:1998-2010`) |
| Filter report by Weather/Price | no | no | no | No filter in `info-desk.tsx:2050-2118` |
| Empty state | partial | no | no | "No forecasts submitted yet." (`info-desk.tsx:2051-2054`) - not the prompt's fuller state, and no unavailable state for an unscored family |
| Unavailable state ("not scored this season") | no | no | no | No "not scored this season" text exists in `_astro`; the variable picker has no disabled or annotated entries (`action-fields.ts:270-276`) |
| In-dialog receipt: variable, interval, day, when scored, Submit another | partial | partial | no | The generic receipt repeats the field summary with no units or scoring day and offers "Do another" (`action-dialog.tsx:1043-1134`); the journal line is `submit_forecast: Done.` (`GameScreen.tsx:541-553`, `language.ts:8`) |
| Realized value and miss in units on the calibration row | no | no | no | No resolved row can exist: `toForecastRecordState` never writes `realizedValue`/`error` (`info-records.ts:145-177`, `sensing-state.ts:87-103`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: the crop subject is no longer bare free text - `submit_forecast` now gets a picker of the farm's crops with their names (`action-catalog.ts:2001-2012`), though `allowCustom` stays on (`action-fields.ts:767-770`). The week rows are no longer read blindly through `today`: `WeatherDayView` is typed with `band`, `basis` and `estimate` (`protocol.ts:3685-3707`), and each row now prints est./settled from the engine's own basis (`weather-strip.tsx:59-65`, `observation.ts:5792-5797`). Forecast records now carry the variable's unit (`info-records.ts:169-175`). And the calibration summary now reaches the wire as `ForecastCalibrationView` on the market desk (`protocol.ts:3264-3281`, `observation.ts:3595-3616,5368-5390`) - the UI still ignores it. Everything else the last report raised still holds.

- [Critical] **The Forecast-skill audit is a dead table.** It groups `context.records` by topic and averages an `error` field (`sensor-plan.ts:539-588`, `info-desk.tsx:1175,2050-2118`), but the only production writer of forecast records is `toForecastRecordState`, which never sets `resolvedYearIndex`, `resolvedDay`, `realizedValue` or `error` (`info-records.ts:145-177`) even though `ForecastRecordState` declares them (`sensing-state.ts:87-103`). Nothing in the engine ever resolves them - only a unit-test fixture constructs a resolved record (grep `realizedValue:` finds no production writer). So the player sees "Forecasts 3 · Resolved 0 · Mean error not scored" forever, while `get_forecast_calibration` would score those same submissions against the seeded weather record and recorded market closes (`marketing-plan.ts:466-626`, `info-economy.ts:1364-1406`). The UI chose to build its own report from unresolved records instead of reading the engine's report - that is frontend work, even though resolving the persisted records is engine work.

- [High] **The forecast form is mislabelled and hides the interval.** The entry is "Submit a price forecast" (`action-catalog.ts:844`) while the variable select mixes weather and price (`action-fields.ts:270-276`); the value and p10/p90 inputs carry no unit chip, no variable-specific bounds and no default from the published interval (`action-fields.ts:765-775`); p10/p90 are optional fields buried under "More options" (`action-fields.ts:393-396`, `action-dialog.tsx:637-646`); and the Review step is only a joined string of the entered fields (`action-dialog.tsx:508-515`). There is no "You claim 4-9 mm for day 22" preview, no width warning, and no statement of when it will be judged. The engine already enforces the ranges the form omits (temperature -80..70 °C, rain 0..500 mm, rain chance 0..100, positive price interval: `marketing-plan.ts:363-408`).

- [High] **The calibration report cannot cover the accepted variable set, and cannot say so.** The form accepts five variables (`action-fields.ts:270-276`) while the audit lists only topics that already have records, with no row for an accepted-but-unscored variable and no gap statement (`info-desk.tsx:2050-2118`). The engine's `byVariable` map is keyed by the variables that actually verified (`marketing-plan.ts:528-579`), and `mixedUnits` exists to warn that MAE across variables is meaningless (`marketing-plan.ts:622`) - neither reaches the player. A player who submitted only price calls sees a single "price" row with no unit and no sense of which weather variables were never scored.

- [High] **The weather strip drops two thirds of the published bands and all provenance.** The server already projects `tMinC`, `tMaxC` and `precipMm` bands, `basis` and `estimate` for each day (`protocol.ts:3698-3706`, `observation.ts:5759-5810`), but `DayCell` renders only `band.tMinC` (`weather-strip.tsx:50-58`). The engine publishes seven banded variables (`observe-alerts.ts:2066-2079`) of which the wire forwards three. The only provenance is the section label "estimate · seeded" and a `title` attribute "Engine 80% band" (`weather-strip.tsx:54,172-175`); no visible source chip, no confidence word (`uncertaintyLabel` is dropped by the projection) and no age chip appear on any day. The strip also lives inside the collapsed "Run details" popover (`farm-summary.tsx:267-271,364-366`) rather than on the farm surface, while the HUD shows point high/low/rain with no band or estimate label (`view-model.ts:342-355`, `farm-summary.tsx:229-238`).

- [High] **No forecast is ever cited in a decision.** No work order or journal row carries a forecast id (`WorkOrderView`, `protocol.ts:4624-4673`), and the settlement-basis `forecastIds` list the server already publishes (`protocol.ts:4696-4704`, `observation.ts:4000-4023`) is not rendered by any `_astro` component (grep finds no `context.basis` consumer). The closest surfaces are the field stand outlook line (`field-stand-card.tsx:275-292,572-574`) and the flood-watch rain basis (`security-desk.tsx:440-444,465-487`) - both show weather context, neither cites a forecast the player acted on.

- [Medium] **The market side has no forecast range, only point quotes and history.** `ForecastView` has no unit field (`protocol.ts:1320-1331`), so `MarketingSignals` prints `forecastValue over 12d · p10-p90 4-9` with no unit and no thin-market note (`market-depth.tsx:1070-1088`); the futures board prints raw `cropId` and point quotes (`market-depth.tsx:1762-1831`); the only price interval is the seasonal p10-p90 band, honestly labelled as descriptive history, not a forecast (`market-desk.tsx:379-382,451-457`, `market-teach.ts:217-244`). Price rows show a source badge and the quote day (`market-desk.tsx:648-656,682-684`) but the published `confidence` (`protocol.ts:3442-3445`) is never shown.

- [Medium] **Player surfaces still print raw codes and raw tool names.** Forecast records persist `subjectId: 'tMaxC'` and `topic: 'weather'` (`info-records.ts:156-175`), and the Info notebook renders field labels and values verbatim (`info-desk.tsx:79-97,1342-1347`), so the record detail reads "Subject id: tMaxC". The journal line for a submission is `submit_forecast: Done.` - a raw tool name with no variable, interval or target day (`GameScreen.tsx:541-553`, `language.ts:8`). The market forecast row leads with the raw record id in mono (`market-depth.tsx:1070-1072`). The audit table's row header is the topic word, never the farmer word or a unit (`info-desk.tsx:2092-2108`).

- [Medium] **The strip and the form are below the accessibility floor.** The strip uses `text-[10px]` for its chips, day cells, labels and footnote (`weather-strip.tsx:8,46,105,154,172,181,186`), under the 12 px play minimum. The number steppers are 40 px on touch and 28 px from `sm` up, the numeric input is `min-h-10`, and the Review/Do it buttons are `size="sm"` (`action-inputs.tsx:737,749,775`, `game-flows.tsx:302-317`). Field errors are `role="alert"` paragraphs but are not tied to the input by `aria-describedby` (`action-inputs.tsx:125-147,743-781`), and focus goes to the first `[data-field]` on open, not to the first invalid field after a failed Review (`action-dialog.tsx:282-285`). The 7-column grid at 360 px leaves roughly 40 px per cell for text like `100°/-5°` with no truncation guard (`weather-strip.tsx:176-179`) - overflow is unverified static.

- [Medium] **No pending, provisional, filter or unavailable states exist.** The audit has no pending chip, no "provisional" marker below a sample threshold, no Weather/Price filter, and no "not scored this season" row or message; the only state is the empty line (`info-desk.tsx:2050-2118`). A variable that can never resolve is indistinguishable from one that is merely waiting.

- [Low] **"Calibration" is never explained.** There is no glossary entry matching forecast or calibration (grep over `glossary.ts` finds none), no lesson registered for the forecast action (`action-catalog.ts:842-847` has no lesson/hint content of its own), and the audit's only explanation is the footnote "A small sample is noisy" (`info-desk.tsx:2113-2115`).

- [Low] **The Manual weather card shows point values with no estimate label or band.** `weather-card.tsx:92-135` prints today's low/high/rain/wind/humidity chips and 7-day point rows; only the card description mentions the seed. A player in Manual never sees the interval that the Guided strip at least partially shows.

- [Low] **The unit the record now carries is never displayed.** `toForecastRecordState` writes `mm`, `pct`, `C` or `cents/<unit>` (`info-records.ts:169-175`), but the audit table (`sensor-plan.ts:539-588`) and the market forecast rows (`market-depth.tsx:1070-1088`) show no unit.

## Proposed UX

- **Weather strip on the HUD, not in Run details:** today's line as three short labelled bands - "rain 2-7 mm", "high 18-24 °C", "low 6-11 °C" - each with a source chip ("engine outlook · issued today"), the confidence word from the engine's `uncertaintyLabel`, and an "estimate" word. Below it, a "Next 3 days" row and the week grid. Clicking or pressing Enter on a band opens a detail popover with all seven published variables, the p10/p50/p90 of each, the horizon and the fixed line "Estimate, not a settled value - the weather is decided when the day resolves."
- **Market forecast card at the sale desk:** the next sale day's forward quotes per commodity with their unit (`¢/bu`), the seasonal p10-p90 band explicitly captioned "past years, not a forecast", a "thin market" note when a curve has fewer than two deferred points, and the published quote source/day/confidence beside each price row.
- **Forecast form:** a variable picker grouped Weather (Rainfall, Rain chance, High, Low) and Price (crop), each option carrying its unit; value, low and high side by side in one fieldset with unit chips and steppers; low/high default to the published interval for the chosen variable and day; bounds mirror the engine's accepted ranges; the target day defaults to tomorrow with a day picker. A live preview above Review reads "You claim rain 4-9 mm for day 22 - judged after day 22 resolves", with a width warning when the claimed band is narrower than the published band. The crop subject appears only for Price. After submission the receipt keeps variable, interval, target day, when it will be scored, and a "Submit another" action.
- **Calibration report in Info → Skill & value:** read the engine's calibration report instead of the records; filter chips All/Weather/Price; one row per accepted variable with verified samples, interval hits, mean miss with its unit, a bias arrow ("you run high"), coverage against the nominal 80%, and a plain verdict ("you run narrow on rain"). Rows under the sample threshold say "provisional"; variables with no verified sample say "not scored yet - no recorded close (or no day resolved)". Pending submissions sit above the table as "Rain 4-9 mm · waiting for day 22" chips.
- **Decision citation:** when a planting, spraying or selling action is opened while a forecast exists for its horizon, show the forecast chip (variable, interval, source, age) and write its id into the order note; the work-order card then shows "planned on forecast FC-2-22-1", linking back to the report.

## Data and server needs

- Forward the engine's per-day `uncertaintyLabel`, `horizonDays` and issuing day, plus the `et0Mm`, `windMs` and `relativeHumidityPct` bands, on `WeatherDayView` (`protocol.ts:3685-3707`, `observation.ts:5749-5813`; engine rows at `observe-alerts.ts:2066-2079`).
- Add the variable's `unit` to `ForecastView` (`protocol.ts:1320-1331`); `ForecastRecordState.unit` already exists (`info-records.ts:169-175`).
- Surface the engine calibration report through a bounded desk read - per-variable MAE/RMSE/bias/Brier, interval coverage, `mixedUnits`, verified and pending counts - or widen `ForecastCalibrationView` (currently only `subjects`, `count`, `resolvedCount`, `spreadPct`: `protocol.ts:3268-3281`, `observation.ts:3595-3616`). The engine already returns it (`info-economy.ts:1364-1406`, `marketing-plan.ts:466-690`).
- Include each submitted interval in `ForecastErrorRecord` (`marketing-plan.ts:424-435` currently has forecast and actual but no p10/p90) so a row can show interval hits and a width trend without the UI re-scoring.
- Publish the accepted variable set with a scored/unscored flag and a reason, so the report can print an honest row for every variable the form offers.
- Resolve persisted `ForecastRecordState` records at settlement - or stop using them for the audit - so `resolved`, `realizedValue` and `error` are never silently absent (`sensing-state.ts:87-103`, `info-records.ts:145-177`, `observe-alerts.ts:3393-3424` reads fields nothing writes).
- Carry a `forecastId` on the work order or journal row when an action cites one (`WorkOrderView`, `protocol.ts:4624-4673`), or render the existing settlement-basis `forecastIds` (`protocol.ts:4696-4704`).
- Publish the form's per-variable unit and accepted range in the tool schema so the dialog can show units and bound low/high before the server rejects the call (`info-economy.ts:1191-1358` enforces them only after submission).

## Accessibility

- Text first: each band reads "6 to 11 mm, likely" with the drawn band as decoration; the strip moves from `text-[10px]` to at least 12 px (`weather-strip.tsx:8,46,105,154,172,181,186`).
- Hit and miss use words plus an icon, never red/green alone; "provisional" is a word, not a faded row.
- Low and high are grouped in one fieldset with unit chips and per-field error text tied by `aria-describedby`; a rejected submission keeps every entered value, and focus moves to the first invalid field (`action-inputs.tsx:125-147,695-824`, `action-dialog.tsx:282-285`).
- Steppers, day picker and Submit are at least 44 px on touch (`action-inputs.tsx:737,749,775`, `game-flows.tsx:302-317`).
- The calibration table keeps its caption and row/column headers (`info-desk.tsx:2057-2112`) and adds a unit column; numbers stay tabular and right-aligned.
- Reduced motion: the interval does not animate onto the realized marker; the hit/miss tick appears statically.
- "Calibration" is explained once as "whether your ranges matched what actually happened", with a glossary entry beside the existing terms (`glossary.ts` has none today).
- At 360 px the strip stacks in one column instead of a 7-column grid and the form stays one column with no horizontal overflow; axe-clean with the form open is unverified static.

## Player mental model and learnability

- **Prerequisites:** the player must already believe a forecast is a range of possibilities, and that the day's weather is settled only when it resolves. The HUD's point values (`view-model.ts:342-355`) teach the opposite, so the band has to be the first thing they read.
- **Likely misconception:** "A narrower forecast is a better forecast." The current audit reinforces it - its only skill number is a mean error per topic, which rewards narrow calls and never shows coverage (`sensor-plan.ts:539-588`). The report should show a narrow call that was confident and missed beside a wide call that covered.
- **First success:** submitting one rain call and seeing it scored the next day. Today this cannot happen: the audit stays at zero resolved rows (`info-records.ts:145-177`).
- **Teaching order:** read a band (only one band is shown today) -> submit a band (no preview) -> see it scored (impossible) -> read the skill summary (no summary) -> adjust the next call (no feedback). Every step after the first is missing.
- **Safe practice:** Practice mode exists as an unranked session (`farm-summary.tsx:297-301`) and forecasts already cost nothing (the `submit_forecast` invoke touches no cash: `info-economy.ts:1197-1357`), but nothing in it teaches calibration - no sample report, no preset bands, no retry.

## Usability risks

- **A band is read as an exact prediction** - prevention: the band is drawn as a range with labelled ends and the word "estimate"; recovery: the detail shows the last five outcomes for that variable. Today the HUD shows only points and the strip's band is 10 px, so prevention is weak (`farm-summary.tsx:229-238`, `weather-strip.tsx:54-58`).
- **A skill score is trusted after two samples** - prevention: the verified sample count sits beside every score; recovery: low-sample rows are marked "provisional". The audit shows a count but has no provisional rule (`info-desk.tsx:2072-2108`).
- **The report silently omits a promised variable** - prevention: the report lists every accepted variable with a score or an honest "not scored"; recovery: the form and the report link to each other. Today the report lists only topics present (`info-desk.tsx:2050-2118`).
- **Trust risk: the player assumes price forecasts are scored because they can be typed** - prevention: the form labels or disables an unscored variable; recovery: the report states the gap in words. Today the form says "Submit a price forecast" for a form that also takes weather (`action-catalog.ts:844`), and the report never mentions price.
- **A missing realized value is read as a perfect hit** - prevention: an unresolved row says "not scored yet", never a hit tick or a zero miss; recovery: the row fills when the day resolves. Today `Resolved 0` with `Mean error not scored` is honest per cell but never explains itself (`info-desk.tsx:2098-2108`).
- **A call made after the day started is silently scored** - the form says nothing, and `createForecastSubmission` only rejects a target day in the past (`marketing-plan.ts:355-359`), so a same-day call looks like foresight.

## Emotional experience and pacing

- **Before:** the competitive itch of a call to make - currently dulled because the form is a generic field list with no sense of a stake or a deadline.
- **During:** weighing a range - too wide feels cowardly, too narrow bold. The current form shows neither the published interval nor the width, so there is nothing to weigh against.
- **After:** the small sting or glow of a scored guess - never arrives: no call in the UI can be scored (`info-records.ts:145-177`).
- **Peak and ending:** the peak should be a bold interval that lands, and the ending a skill summary that reads like a personal almanac. Today the audit is a two-row table of topics and counts, which is the opposite - it makes the game feel like it scores some variables and quietly ignores others, exactly the feeling the prompt asks to remove.

## Juice and feedback moments

- **Forecast scored** (level 2): the interval collapses onto the realized marker with a hit or miss tick and the miss in units; reduced motion: a static marker; sound: a soft tick, opt-in. No surface exists today - the realized marker is never published.
- **Skill milestone** (level 3): five scored calls in one variable earn a small almanac badge; reduced motion: a static badge; sound: a short chime, opt-in. No badge or milestone logic exists in the audit.
- **Wide-range warning** (level 1): the band's ends pulse once when the claimed range is unusually wide; reduced motion: a static note; sound: none. No width warning exists in the form.

## Open questions

- Should the guided form submit a point value with an optional interval (what the engine accepts today), or preset bands (what a student can reason about more easily)?
- How many verified samples before a per-variable skill label stops being "provisional" - and is the engine's verified count the right number, given it counts distinct target days rather than calls?
- Should price skill live beside the sale desk (where the forecast rows already are) or in the Info report with the weather variables?
- Given that persisted forecast records are never resolved, should the audit be re-pointed at the on-demand calibration report now, or wait for a settlement pass that resolves the records?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. Evidence: the forecast entry is a farmer-ish label (`action-catalog.ts:844`) but calibration is only reachable as "Get forecast calibration" (`action-catalog.ts:2703`) and its output is raw camelCase key/value text (`manager.ts:310-335`). Unmet.
- [ ] Every expensive or irreversible action has a preview and a confirmation. Evidence: the wizard has Review and Do it (`game-flows.tsx:223-321`) and a summary of entered fields (`action-dialog.tsx:508-515`), but for `submit_forecast` no dry run exists (`registry.ts:235-253`), so Review shows no consequence beyond the field list - and there is no edit or withdraw tool for a submitted forecast. Partial.
- [x] The result is visible in the journal/inbox and can be inspected. Evidence: a receipt and journal entry are written (`action-dialog.tsx:1043-1134`, `GameScreen.tsx:527-580`) and inbox entries keep the tool text and details (`manager.ts:318-351`, `protocol.ts:3731-3749`). The journal line is only `submit_forecast: Done.` with no variable, interval or day (`language.ts:8`). Met, minimally.
- [ ] Every forecast shows its source, confidence and age. Evidence: the strip shows only `band.tMinC` and est./settled (`weather-strip.tsx:43-68`); no confidence or age is on the wire for a day (`protocol.ts:3685-3707`). Unmet.
- [ ] Weather and price forecasts can both be submitted wherever the docs promise them. Evidence: all five variables are in the form (`action-fields.ts:270-276`) and the engine accepts them (`info-economy.ts:1197-1357`), but the label says price only (`action-catalog.ts:844`) and units/bounds are absent. Partial.
- [ ] The calibration report scores every variable the form accepts, or states the gap honestly. Evidence: the audit only groups records by topic (`sensor-plan.ts:547-588`) and never compares accepted with scored (`info-desk.tsx:2050-2118`); `byVariable` and `mixedUnits` exist in the engine (`marketing-plan.ts:528-579,622`) and are not shown. Unmet.
- [ ] A forecast used in a decision is cited on the resulting work order. Evidence: no forecast field on `WorkOrderView` (`protocol.ts:4624-4673`); the basis `forecastIds` are not rendered (`protocol.ts:4696-4704`, no `_astro` consumer). Unmet.
- [ ] No variable code, day id or raw tool name appears on the strip, form or report; variables read as farmer words with units. Evidence: the form's variable select uses farmer words (`action-fields.ts:270-276`), but the record detail shows `tMaxC` (`info-desk.tsx:79-97`, `info-records.ts:156-175`), the journal shows `submit_forecast` (`GameScreen.tsx:541-553`), and the audit has no unit column (`info-desk.tsx:2056-2112`). Partial.
- [ ] Low and high are bounded, unit-labelled and defaulted from the current interval, and the claimed interval is previewed before submission. Evidence: no unit, bound or default on p10/p90 (`action-fields.ts:765-775`), hidden under More options (`action-dialog.tsx:637-646`), preview is the field summary (`action-dialog.tsx:508-515`). Unmet.
- [ ] The calibration report lists every accepted variable with either a score or an honest "not scored" state. Evidence: no accepted-variable list in the audit; only topics present in records (`info-desk.tsx:2050-2118`). Unmet.
- [ ] A submission after the day started is kept as a note, not scored, and the form says so before Submit. Evidence: no warning in the form; the engine accepts and later scores a same-day target (`marketing-plan.ts:355-359,477-480`). Unmet.
- [ ] At 360 px the strip and form have no horizontal overflow, targets are 44 px, and axe is clean with the form open. Evidence: steppers are 40 px (28 px from `sm`), inputs `min-h-10`, buttons `size="sm"` (`action-inputs.tsx:737,749,775`, `game-flows.tsx:302-317`); the 7-column strip grid at `weather-strip.tsx:176-179` is unverified static for overflow; axe unverified static. Unmet on target size.

## Core dependencies (out of scope)

- Forecast intervals, calibration scoring and the accepted variable set are engine-owned (`marketing-plan.ts:466-690`, `observe-alerts.ts:2066-2149`); the UI displays them and must never compute its own skill score.
- Resolving persisted `ForecastRecordState` records at settlement is engine work (`sensing-state.ts:87-103`, `info-records.ts:145-177`); if the engine does not score a variable, the UI shows an honest gap rather than a fabricated score.
- `forecastSkillPct` is stored per difficulty and in the run config (`difficulty.ts:31,48,59,71`, `run-config.ts:290`, `advanced-systems-state.ts:50`) but no engine code consumes it, so forecast skill is not an explained lever yet.
- Same-day submission acceptance is engine validation (`marketing-plan.ts:355-359`); if a call made after the day started should be a note only, the engine has to say so.
- There is no tool to edit or withdraw a submitted forecast - only `submit_forecast` and `get_forecast_calibration` exist - so the prompt's "change a forecast before the day resolves" needs a new engine tool.
- The three-day outlook horizon is fixed in the engine projection (`observe-views.ts:2350-2368`); the UI can only show the days it is given.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
