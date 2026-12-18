# Price forecast - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/07-price-forecast-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `submit_forecast` accepts a price forecast with a target day, a point value and an optional p10-p90 interval and scores it against the recorded nightly close (`info-economy.ts:1188-1358`), and the shared dialog now blocks a `low > point > high` mistake inline (`action-catalog.ts:2563-2588`), but there is still no forecast studio, no range-width or backtest feedback, and no usable forecast table. The desk shows four raw rows (`market-depth.tsx:1070-1088`) and a topic/count/mean-error table whose last column is a mislabelled MAE (`info-desk.tsx:2050-2117`); the full calibration report exists on `get_forecast_calibration` (`info-economy.ts:1361-1406`) but is reachable only through the generic tool index, and `MarketDeskView.forecastCalibration` is projected and rendered nowhere (`protocol.ts:3257-3266`, `observation.ts:5368-5390`).

## What the prompt asks for

- A Market-desk forecast studio: commodity picker, price chart with the seasonal band, a draggable low-point-high range with numeric inputs, and a "what this range means" sentence.
- A bounded form: target day from tomorrow to the season's last scored day, point defaulted to the current close, range defaulted to ±10%, ordered bounds enforced live with a one-tap fix, and an optional capped note under "More options".
- A confirmation that shows range width in percent, how the same range would have scored in past seasons, and the exact day the record moves Pending to Scored.
- A My-forecasts table: commodity, unit, target day, point, range, status (pending/scored/cancelled), realized close, miss and a one-line verdict.
- A calibration card in plain words (average miss, usual bias, number scored) with a "what this means" expander.
- Pending, scored and unscorable records visually distinct; unscorable is labelled "not scored: no price" and never scored against a guess.
- A forecast-to-plan card that turns a forecast into a reminder or working order only after a confirmed rule.
- An in-dialog receipt with commodity, unit, target day, point, range and the scoring day, plus `Do another` that keeps the commodity and resets the numbers.
- Staged unlocks: point-only first forecast, range and calibration after the first score, sale linking after three, history and a streak badge after five.
- Neutral, instructive language for a bad score, and analyst-duty suggestions the player still owns, with the producing crew named.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Submit a price forecast with a target day and point value | partial | partial | partial | `submit_forecast` is a catalog action (`action-catalog.ts:841-847`) rendered by the shared schema dialog; fields are variable, crop, target day 1-365, value, p10, p90 (`action-fields.ts:765-775`, `:393-396`); the engine requires a crop with a positive quote and scores after the Night close (`info-economy.ts:1196-1234`, `:1315-1357`). |
| Low-high range (p10/p90) | partial | partial | no | Both bounds are accepted together or not at all (`info-economy.ts:1266-1288`); the dialog blocks low > high and point outside the bounds when both are filled (`action-catalog.ts:2563-2588`); the view carries them only when published (`protocol.ts:1320-1331`). |
| Range feedback against history | no | no | no | No width sentence or historical comparison exists; the only band is the seasonal p10-p90 in a collapsed price detail (`market-desk.tsx:424-458`). |
| Studio with commodity picker, chart and band history | partial | partial | no | The Market desk lists prices with a sparkline and band in a `details` (`market-desk.tsx:353-460`, `:464-519`); the forecast form is a dialog over that desk with no chart, picker or slider. |
| Pending versus scored, unmistakable | partial | partial | no | Forecast rows print `open` or `error N` as trailing text with a raw id (`market-depth.tsx:1070-1088`); no badge, target day, unit or realized close is shown. |
| Unscorable marked "not scored: no price" | no | no | no | A price forecast whose realized close is missing is silently skipped (`marketing-plan.ts:483-489`) and still counted in `pending` (`:583`); nothing labels it. |
| Calibration card (MAE, bias, count, plain words) | partial | partial | no | The engine computes MAE, RMSE, bias, Brier and interval coverage (`marketing-plan.ts:466-626`, `:628-649`); the desk shows topic, counts and a raw mean absolute error mislabelled "Mean error" (`info-desk.tsx:2050-2117`, `sensor-plan.ts:539-588`). |
| Link a forecast to a sale plan or working order | no | no | no | `set_marketing_plan` is a separate tool reachable only from the tool index (`info-value.ts:68-76`); `MarketingSignals` prints plan status and target count only (`market-depth.tsx:1018-1026`). |
| In-dialog receipt with `Do another` | yes | yes | n/a | The shared receipt shows settlement-shaped lines and `Do another` (`action-dialog.tsx:1043-1133`); for a forecast the lines are empty because only settlement keys render (`settlement-preview.ts:37-50`, `:143-164`). |
| Deal preview before commitment | partial | partial | n/a | The dry-run preview appears when the tool accepts one (`action-dialog.tsx:506-560`); it shows engine details and a state hash, not range width, a backtest or the scoring day. |
| Staged unlocks and tutorial | no | no | no | Every forecast field is offered at once by the schema form; no tutorial or unlock state exists. |
| Same seed, same closes and scores | yes | yes | yes | Closes come from persisted market state and the same resolver the engine scores with (`marketing-plan.ts:475-489`). |

## Gaps

- The forecast form is still the generic schema form (`action-inputs.tsx:270-352`): no commodity picker with unit and close, no bounded day picker, no range slider, no one-tap fix, and no note field at all - `submit_forecast` reads only variable, subject, target day, value, p10 and p90 (`info-economy.ts:1197-1264`).
- The point estimate is not defaulted from the current close, and the price board is behind the dialog, so the player must memorise and retype a number (`market-desk.tsx:632-701`, `:829`).
- The range is optional and unexplained: nothing says a too-wide range is useless or a too-narrow one is punished, and nothing compares the width with past moves.
- An incomplete pair (only p10 or only p90) passes the client check because it only runs when both are present (`action-catalog.ts:2563-2568`) and fails at the engine (`info-economy.ts:1271-1288`) - a server error after Review rather than an inline block.
- Target day is a bare 1-365 number with no date or year label and no past-day check; the engine rejects a past date with a generic RangeError (`marketing-plan.ts:355-359`).
- The crop subject is free text with a datalist (`action-fields.ts:767-770`); the allowed subjects only appear in the server error payload (`info-economy.ts:1225-1233`) and the dialog does not render that list.
- `ForecastView` drops the unit, target day, realized value and scoring day that the record holds (`protocol.ts:1320-1331`, `observation.ts:481-491`, `sensing-state.ts:88-103`, `info-records.ts:146-177`), so the table cannot show the miss breakdown and a weather row and a price row read as bare numbers.
- The forecast list is capped twice: the engine keeps four rows sorted by id string (`observe-views.ts:1979-1983`, `SALES_SLICE_LIMIT` in `observe-views-slices.ts:41`) and the desk slices four again (`market-depth.tsx:1070`); with up to 400 submissions (`marketing-plan.ts:41`) most forecasts never appear and "latest" is not guaranteed.
- Submissions over the 400 cap silently evict the oldest (`info-economy.ts:1309-1312`), with no warning or archive.
- The projected `forecastCalibration` (count, resolved, spread) is unrendered (`protocol.ts:3257-3266`, `observation.ts:3596-3616`, `:5368-5390`); `get_forecast_calibration` exists (`info-economy.ts:1361-1406`) but has no catalog entry, so it is reachable only through the generic tool index (`action-catalog.ts:2694-2716`).
- No cancel or revise path exists for a forecast; a forecast past its horizon only raises an alert that names the raw id and points at calibration (`observe-alerts.ts:3283-3301`).
- No forecast deadline reaches the journal Deadline tab: `namedDeadlines` covers contracts, options, futures, loans and insurance, not forecasts (`observe-alerts.ts:590-709`).
- No analyst-duty suggestion is attached to forecasts, so there is no producing crew to credit.
- `Do another` returns to the form but keeps every value, rather than keeping the commodity and resetting the numbers (`action-dialog.tsx:498-504`).

## Proposed UX

- **Forecast studio** in the Market desk: a commodity strip (name, unit, current close, seasonal band), one large "your call" card and a footer with `Preview` and `Submit`.
- **Band history:** reuse the closes already in `context.desks.market.recentCloses` as a small chart with the current price line, the p10-p90 band and a text-summary toggle; the table is the primary view, the chart supplementary.
- **Range control:** a two-handle bar over the same axis as the chart, paired numeric inputs with the commodity unit, and one live sentence: `Your range is 8% wide. The last three seasons' 30-day moves were 4-11%.`
- **Point default:** prefill the current close; a `Reset to today's close` chip restores it. Default range ±10% around the point.
- **Validation:** an inline block under the bar - `Low must be below your point` - with a `Fix order` button that reorders the three numbers without losing entries; Submit stays disabled until valid, including when only one bound is filled.
- **Confirmation card:** point, range, width, a backtest line (`A range this wide would have caught 2 of the last 3 seasons at this day`) and `Scored after day N's close`; `Pending` is a badge, never body text.
- **My forecasts table:** one row per forecast with commodity, unit, target day, point, range, a status badge (Pending / Scored / Cancelled / Not scored), realized close, miss in the unit and a neutral verdict sentence; pending rows carry the scoring day and a cancel action.
- **Calibration card** on the Skill & value tab: `Average miss $0.14/bu · usually 3% low · 7 scored`, a range-quality line and an expander defining MAE, bias and coverage in one plain sentence each.
- **Forecast-to-plan card** in the forecast detail: `Sell 40% of soybeans on day 182 if the price is at or above your forecast`, with `Create reminder` and `Create working order` opening the existing tools prefilled and confirmed.
- **Empty state:** `No forecasts yet. Make one to start building a skill score.` with a single `Make a forecast` button.
- **Primary flow:** notice the Market-desk prompt → open the studio → read the chart and band → set point and range → read the width sentence → preview the backtest → submit → read the receipt → find the pending row → return after the close to read the score.

## Data and server needs

- Project unit, target day, target year, realized value, scoring day and status into `ForecastView` (`protocol.ts:1320-1331`); the submission record already carries target year/day (`marketing-plan.ts:332-421`) and the public forecast record carries unit, realized value and resolved day (`sensing-state.ts:88-103`).
- Project the calibration report (MAE, RMSE, bias, Brier, interval coverage) into the information desk or render the existing `forecastCalibration` slice (`protocol.ts:3272-3281`), instead of exposing it only through `get_forecast_calibration`.
- An explicit `unscorable` reason on a forecast when the subject has no recorded close, instead of dropping it (`marketing-plan.ts:483-489`).
- Range-width history per commodity and day, or the raw closes needed to compute it; `recentCloses` is already bounded in the desk projection (`observation.ts:5392`).
- A cancel or revise path in the engine and its result on the record, plus a forecast deadline row in the deadlines projection.
- A persisted reference from a marketing plan or scheduled order to the forecast that suggested it.
- A non-evicting retention story, or an explicit "oldest forecast retired" notice at the 400 cap.

## Accessibility

- The range bar has numeric inputs as the primary control, a full keyboard path (Tab to low, point, high; arrows adjust by a unit step) and an accessible name stating low, point and high with the unit.
- Width and backtest sentences are always-visible text beside the bar, not tooltips and not colour-coded.
- Status badges pair a word with an icon; pending, scored and unscorable differ by text first.
- The chart has a text summary and a data-table toggle; the band is never conveyed by shading alone.
- Plain-language mode defines MAE, bias and coverage on first use, with the number after the sentence.
- The shared number stepper buttons are 40 px (`size-10`) on mobile (`action-inputs.tsx:733-780`), below the prompt's 44 px target; at 360 px the fields are full width, but axe has not been run and cannot be claimed clean.

## Player mental model and learnability

- **Prerequisites:** the student can read a price line and knows a commodity has a current close and a unit.
- **Likely misconception:** a narrow range is a bolder, better forecast, and a lucky hit proves skill. The width sentence compares the range with past moves; the calibration card separates average miss from bias and says one good forecast proves nothing.
- **First success:** submit a point-only forecast for one commodity and see a Pending badge with the day it will be scored.
- **Teaching order:** point forecast, then range, then the score explanation, then linking a forecast to a sale plan.
- **Safe practice:** forecasts are free to submit and cancel; the studio backtests the current range against past seasons before commitment.

## Usability risks

- **Gaming the score with a huge range** - prevention: width is shown against historical moves and the calibration card reports range quality; recovery: the miss breakdown says what the wider range gave up.
- **Submitting an unscorable forecast** - prevention: the subject picker shows only crops with a positive quote and displays the unit; recovery: the record reads "not scored: no price" with a new-subject action, never a guessed score.
- **Reading a pending forecast as scored** - prevention: distinct badges, the scoring day on the row, and the confirmation line before submit; recovery: the row explains what close it waits for and offers cancel.
- **Trust risk - a range that silently disappears** - prevention: a partial interval is blocked inline and the unit is shown on every bound; recovery: the engine's error names the missing bound and the entered values stay in the form.
- **Losing a forecast to the cap** - prevention: the record count and the retention rule are visible; recovery: an archived list or an explicit retirement notice.

## Emotional experience and pacing

- **Before:** a small-stakes challenge - where do I think it goes?
- **During:** analysis with the band history and current close in view, then a deliberate range decision.
- **After:** anticipation while pending, then a fair, readable verdict that explains the miss without blame.
- **Peak and ending:** the day the forecast scores is the peak; the calibration card after several forecasts is the ending, where skill must feel earned rather than awarded.

## Juice and feedback moments

- **Forecast submitted** (level 1): the range bar settles and the Pending badge stamps in with the scoring day; reduced motion: badge appears instantly; sound: none.
- **Forecast scored** (level 2): the realized close marker lands on the chart with the band and the miss line, and the row's verdict sentence rises; reduced motion: static markers and the final numbers; sound: none.
- **Calibration milestone** (level 3, milestone only): after a scored set the card rewrites its plain sentence and count with a single soft stamp; reduced motion: text update; sound: one soft stamp, opt-in.

## Open questions

- Do students prefer a point forecast or a range first? The proposed order assumes point.
- Does a calibration card motivate practice or embarrass a student when the sample is small?
- What range width counts as honest for a first forecast - 5% or 10% - and does the backtest line teach that better than a rule?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A forecast always shows its commodity, unit, target day, point and range.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones are labelled.
- [ ] The calibration card explains the score in plain language.
- [ ] A forecast can become a sale plan or order only through a confirmed action.
- [ ] The same seed produces the same realized closes and scores.
- [ ] No raw tool name, JSON or commodity id appears on the form, table or calibration card.
- [ ] Target day, point and range are bounded, unit-labelled and defaulted, and an invalid range blocks Submit with a local, actionable message.
- [ ] The confirmation shows range width versus history and the scoring day, and a pending record never renders as scored.
- [ ] Submission ends in an in-dialog receipt, and `Do another` keeps the commodity while resetting the numbers.
- [ ] At 360 px the studio has no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The realized-close resolver and the calibration math (`marketing-plan.ts:466-626`, `:628-649`); the UI can only present what the engine scores.
- Whether price is a forecast variable for every commodity; the tool restricts it to crops with a positive quote (`info-economy.ts:1220-1234`).
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention (`marketing-plan.ts:41`).
