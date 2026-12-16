# Forecast-skill auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already scores weather and price forecasts with MAE, RMSE, bias, Brier and interval coverage, but the dashboard shows only a client-side mean-error table built from records that never carry a resolved value, the weather strip prints a single temperature band, and the one forecast entry is labelled "Submit a price forecast" even though the form accepts all five variables.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/08-forecast-skill-auditor-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every forecast shows its source, confidence and age | gap holds | gap: the weather strip prints one temperature band per day but no source chip, confidence word or age chip, and the forecast audit has no per-forecast row with those fields [assertion: Error: expect(locator).toBeVisible() failed] |
| Weather and price forecasts can both be submitted wherever the docs promise them | gap holds | gap: the forecast entry is labelled "Submit a price forecast" while its variable select mixes weather and price (parseForecastVariable accepts tMaxC, tMinC, precipMm, rainProbability and price), and there is no grouped weather/price picker with units [assertion: Error: expect(locator).toBeVisible() failed] |
| The calibration report scores every variable the form accepts, or states the gap… | gap holds | gap: the audit lists only topics that already have forecasts and never compares the accepted variable set with the scored set, so it cannot state a scoring gap; FC-02 adds that resolved/actual/error are never written to the forecast records the table reads [assertion: Error: expect(locator).toBeVisible() failed] |
| A forecast used in a decision is cited on the resulting work order | gap holds | gap: no work order records which forecast informed it - there is no "forecast cited" line on any order card [assertion: Error: expect(locator).toBeVisible() failed] |
| No variable code, day id or raw tool name appears on the strip, form or report;… | gap holds | gap: the audit table carries a topic word but no unit, and no forecast form publishes farmer words with units [assertion: Error: expect(locator).toBeVisible() failed] |
| Low and high are bounded, unit-labelled and defaulted from the current interval, and… | gap holds | gap: the forecast entry opens a generic schema form - low/high are not grouped, unit-chipped, bounded or defaulted from the published interval, and no claimed-interval preview is shown [assertion: Error: expect(locator).toBeVisible() failed] |
| The calibration report lists every accepted variable with either a score or an honest… | gap holds | gap: there is no report row for an accepted-but-unscored variable - the audit omits variables with no forecasts instead of listing them as "not scored" [assertion: Error: expect(locator).toBeVisible() failed] |
| A submission after the day started is kept as a note, not scored, and the form says so… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--689d6-form-says-so-before-Submit-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-029/extra-prompts-information--689d6-form-says-so-before-Submit-/error-context.md) |
| At 360 px the strip and form have no horizontal overflow, targets are 44 px, and axe is… | gap holds | gap: the dock controls are 26-32 px tall, below the 44 px target, and no forecast form exists to open [assertion: Error: every target is at least 44 px tall] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A submission after the day started is kept as a note, not scored, and the form says so…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements:.



### Notes

- Strict-mode ambiguity in 1 test: `getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions')` resolved to 2 elements - the "Quick actions" card title and the paragraph "No specialist consultations on the books. Book one from the quick actions below." (matches "quick actions" mid-sentence).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Every forecast shows its range, source, confidence and age.
- Weather and price can both be submitted through the same documented form.
- The calibration report covers every variable the form accepts, or states the gap honestly.
- A per-variable skill summary says whether the player runs wide, narrow, high or low.
- A forecast can change a planting, spraying or selling choice, with the reason visible.
- A weather strip with today, three-day and week bands, each a labelled range with source and age.
- A market forecast card with a price range and a thin-market/wide-range note.
- A forecast form with variable picker, low/high inputs with units, target day and an interval preview.
- A calibration report with hits, average miss, width trend and a plain verdict ("you run narrow on rain").
- Interval-width and low-sample warnings, a pending chip, empty and unavailable states.
- Brief Manual and AI-cockpit forms that show each call's interval and scored result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Interval with range, source, confidence, age | no | no | no | `weather-strip.tsx:37-64` draws only the `tMinC` band; `WeatherView.today` is `unknown` (`protocol.ts:3201-3203`), so `forecastOutlook`, `uncertaintyLabel` and `basis` are read as loose records at best (`observe-alerts.ts:2030-2088`) |
| Submit weather and price | partial | partial | partial | `action-catalog.ts:837-843` labels the entry "Submit a price forecast"; `action-fields.ts:266-272` offers all five variables and `submit_forecast` accepts weather too (`info-economy.ts:1190-1258`) |
| Calibration covers every accepted variable | no | partial | no | `info-desk.tsx:2048-2118` renders `forecastSkill` (`sensor-plan.ts:539-588`); the engine report has `byVariable` for every scored variable (`marketing-plan.ts:436-450,465-625`) |
| Per-variable skill direction (wide/narrow/high/low) | no | no | no | `sensor-plan.ts:539-588` computes count, resolved and mean absolute error only; engine `bias` (`marketing-plan.ts:557-566`) is never read |
| Forecast cited in a decision | no | no | no | No forecast id is carried on a work order or journal row; `decision-trace.ts:173-260` groups tool calls, not forecast reasons |
| Honest gap for unscored variables | partial | no | no | A row can print "not scored" (`info-desk.tsx:2100-2107`), but accepted variables are never compared with scored ones |
| Weather strip with labelled bands | no | no | no | `weather-strip.tsx:50-54` shows one band; the day rows already carry `tMaxC` and `precipMm` bands (`sessions/observation.ts:4755-4800`) |
| Market forecast card with price range | partial | no | partial | `market-depth.tsx:762-778` lists id, topic, value, horizon and p10-p90; no unit, no thin-market note |
| Forecast form with interval preview | partial | partial | no | The Review step shows `describeChoice` text only (`action-dialog.tsx:451-500`); `observe` tools cannot dry-run (`registry.ts:234-246`) |
| Calibration with hits, miss size, width trend | no | partial | no | Mean-error table only (`info-desk.tsx:2056-2117`); no hit rate, no width trend |
| Interval and low-sample warnings | no | no | no | Ordering errors exist in the form (`action-catalog.ts:2540-2553`); only a static footnote (`info-desk.tsx:2112-2115`) |
| Pending chip until scored | no | no | no | `ForecastSubmission` holds the target day (`info-state.ts:136-153`), but `toForecastRecordState` publishes no `resolved`/`actual`/`error` (`info-records.ts:146-177`) |
| Filter variables in the report | no | no | no | No report filter exists |
| Empty and unavailable states | partial | partial | no | `info-desk.tsx:2050-2053` empty text; no unavailable state for an unscored family |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The weather strip reads `WeatherView.today` through `asRecord` (`weather-strip.tsx:75`) because the wire type is `unknown` (`protocol.ts:3201-3203`), even though the server projects the three-day `forecastOutlook` bands into `WeatherView.days` (`sessions/observation.ts:4725-4800`) and each band carries `uncertaintyLabel`, `basis: 'advisory-forecast'` and `settlementInput: false` (`observe-alerts.ts:2030-2088`).
- `DayCell` prints only `band.tMinC` (`weather-strip.tsx:50-54`); the same row objects carry `tMaxC` and `precipMm` bands that are silently dropped, and the strip text is `text-[10px]` throughout (`weather-strip.tsx:40-62,161-178`), below the 12 px play minimum.
- `forecastSkill` (`sensor-plan.ts:539-588`) averages `|error|` from record fields, but the only writer of forecast state records is `toForecastRecordState` (`info-records.ts:146-177`), which never sets `resolvedYearIndex`, `resolvedDay`, `realizedValue` or `error` even though `ForecastRecordState` declares them (`sensing-state.ts:88-103`). The table therefore can never show a resolved row or a miss size.
- `get_forecast_calibration` (`info-economy.ts:1360-1406`) returns `byVariable`, interval coverage and bounded errors, and no frontend file references it; the player's only path to it is the raw inbox text of a specialist action.
- The form's price/weather split is misleading: the catalogue entry says "Submit a price forecast" (`action-catalog.ts:837-843`) while the variable select mixes weather and price (`action-fields.ts:266-272`), the target day has no default (`action-fields.ts:729-739`), and the crop subject is free text with `allowCustom` rather than a picker of quoted crops.
- No interval warning, no low-sample badge, no pending chip and no variable filter exist anywhere in the report.
- `forecastSkillPct` is published per difficulty (`difficulty.ts:31,48,59,71`) and stored in the run config (`run-config.ts:298`), but no engine or UI code reads it, so forecast skill is not an explained lever.

## Proposed UX

- **Weather strip** on the farm map: today's row shows each variable as a short band with labelled ends ("rain 2-7 mm"), a source chip ("engine forecast · issued day 22"), a confidence word from `uncertaintyLabel`, and an age chip ("today"). The three-day bands sit one layer down behind "Next 3 days"; the week grid stays as the coarse view.
- **Band detail popover**: opened by click or Enter on any band; one row per variable with p10/p50/p90, unit, and the fixed line "Estimate, not a settled value - the weather is decided when the day resolves."
- **Market forecast card** at the sale desk: the next sale day's price range per commodity with units, a "wide range" note when the interval exceeds the published share, and a "thin market" state when the spread is wide.
- **Forecast form**: variable picker grouped Weather (Rainfall, Rain chance, High, Low) and Price (commodity), each with its unit; value plus optional low/high that default to the published interval; target day defaulting to the next unresolved day; a live preview "You claim 4-9 mm for day 22"; an unavailable variable stays in the list marked "not scored this season" with the reason.
- **Calibration report** in the season journal (Skill & value): filter chips All/Weather/Price; one row per accepted variable with verified samples, interval hits, mean miss with its unit, a bias arrow ("you run high"), a width trend ("narrower than last month") and a plain verdict; rows below the sample threshold carry a "provisional" word; accepted-but-unscored variables print "not scored yet - no realized prices were recorded".
- **Pending section** above the table: "Rain 4-9 mm · waiting for day 22" chips with the day it will be judged.
- **Primary flow:** notice a band -> open its detail -> submit a claim -> act on a field or sale with the forecast cited -> wait for the day -> read the scored row beside the realized marker.
- **Empty state:** "No forecasts scored yet. Submit a call and come back after the day resolves." **Unavailable state:** "Price forecasts are not scored in this season. Weather forecasts are still accepted."

## Data and server needs

- Type `WeatherView.today` (`protocol.ts:3201-3203`) as a `WeatherTodayView` projecting `forecastOutlook`, `forecastBand`, `uncertaintyLabel`, `basis`, `settlementInput` and the issuing day, instead of leaving it `unknown`.
- Publish `resolved`, `actual`, `error` and `intervalCovered` on `ForecastRecordState` at settlement (`sensing-state.ts:88-103`), or expose `get_forecast_calibration` as a bounded read inside `desks.information`.
- Include `byVariable`, `intervalCoverage` and the accepted-variable set with a scored/unscored flag in that read (`marketing-plan.ts:465-625,627-752`).
- Carry a `forecastId` on the work order or journal row when an action cites one, so the citation can be inspected.
- Give the price subject a crop picker with the current market quote and unit (`info-economy.ts:1219-1232` already returns `allowed` on a bad subject).
- Consume or remove `forecastSkillPct` (`run-config.ts:298`) so the difficulty lever is either real or not advertised.

## Accessibility

- Bands are text first ("6 to 11 mm, likely") with the drawn band as decoration; every range carries its unit in both form and report.
- Hit and miss use words plus an icon, never red/green alone; "provisional" is a word, not a faded row.
- The form groups low and high in a fieldset with per-field error text tied by `aria-describedby`; a rejected submission never clears the entry, and focus moves to the first invalid field.
- The calibration table is a real table with row and column headers and a caption; numbers are tabular and right-aligned.
- Reduced motion: the interval does not animate onto the realized marker; the hit/miss tick appears statically.
- "Calibration" is explained once as "whether your ranges matched what actually happened", and a glossary entry is added beside the four existing information terms (`glossary.ts:924-955`).
- At 360 px the strip and form stack in one column with no horizontal overflow; low/high steppers and Submit are 44 px targets; axe reports no serious or critical violations with the form open.

## Player mental model and learnability

- **Prerequisites:** a forecast is a range of possibilities, not a promise, and the day's weather is only settled when it resolves.
- **Likely misconception:** "A narrower forecast is a better forecast." The report shows narrow calls that were confident and wrong, so calibration is about coverage, not width.
- **First success:** submitting one rain forecast and seeing it scored the next day.
- **Teaching order:** read a band -> submit a band -> see it scored -> read the skill summary -> adjust the next call.
- **Safe practice:** Practice mode with a compressed week and unlimited free forecasts (`PlayScreen.tsx:398-405`).

## Usability risks

- **A band is read as an exact prediction** - prevention: the band is drawn as a range and labelled estimate; recovery: the detail shows the last five outcomes.
- **A skill score is trusted after two samples** - prevention: the sample count sits beside every score; recovery: low-sample rows are marked provisional.
- **The report silently omits a promised variable** - prevention: the report lists every accepted variable with an honest not-scored state; recovery: the form and the report link to each other.
- **Trust risk: the player assumes price forecasts are scored because they can be typed** - prevention: the form disables or labels an unscored variable; recovery: the report states the gap plainly.
- **A missing realized value is read as a perfect hit** - prevention: an unresolved day shows "not scored yet", never a hit tick or a zero miss; recovery: the row fills when the day resolves.

## Emotional experience and pacing

- **Before:** the competitive itch of a call to make.
- **During:** weighing a range - too wide feels cowardly, too narrow feels bold.
- **After:** the small sting or glow of a scored guess.
- **Peak and ending:** the peak is a bold interval that lands; the ending is a skill summary that reads like a personal almanac. Remove the feeling that the game scores some variables and quietly ignores others.

## Juice and feedback moments

- **Forecast scored** (level 2): the interval collapses onto the realized marker with a hit or miss tick; reduced motion: static marker; sound: a soft tick, opt-in.
- **Skill milestone** (level 3): five scored calls in a variable earn a small almanac badge; reduced motion: static badge; sound: a short chime, opt-in.
- **Wide-range warning** (level 1): the band ends pulse once when the range is unusually wide; reduced motion: a static note; sound: none.

## Open questions

- Should students submit intervals or pick from preset bands?
- How many scored samples before a skill label stops being provisional?
- Is price forecast skill best shown beside the sale desk or in the season report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every forecast shows its source, confidence and age.
- [ ] Weather and price forecasts can both be submitted wherever the docs promise them.
- [ ] The calibration report scores every variable the form accepts, or states the gap honestly.
- [ ] A forecast used in a decision is cited on the resulting work order.
- [ ] No variable code, day id or raw tool name appears on the strip, form or report; variables read as farmer words with units.
- [ ] Low and high are bounded, unit-labelled and defaulted from the current interval, and the claimed interval is previewed before submission.
- [ ] A submission after the day started is kept as a note, not scored, and the form says so before Submit.
- [ ] At 360 px the strip and form have no horizontal overflow, targets are 44 px, and axe is clean with the form open.

## Core dependencies (out of scope)

- Forecast intervals, calibration scoring and the accepted variable set are engine-owned (`marketing-plan.ts`, `observe-alerts.ts`); the UI displays them and never computes its own skill score.
- If the engine does not score price forecasts, the UI shows an honest gap rather than a fabricated score.
- Resolving persisted forecast records at settlement (or exposing the calibration report) is engine/server work.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
