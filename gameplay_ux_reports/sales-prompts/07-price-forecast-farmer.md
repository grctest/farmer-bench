# Price forecast - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/07-price-forecast-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `submit_forecast` already accepts a price forecast with a target day, a point value and an optional p10-p90 interval and scores it against the recorded nightly close, but the dashboard reduces the feature to a generic schema form, four forecast rows inside the marketing card and a count/mean-error table, with no studio, range feedback, calibration card or forecast-to-sale link.

## What the prompt asks for

- A forecast studio in the Market desk: commodity picker, price chart with the seasonal band, a draggable low-point-high range with numeric inputs and a "what this range means" sentence.
- A bounded form: target day from tomorrow to the season's last scored day, point defaulted to the current close, range defaulted to ±10%, `low < point < high` enforced live with a one-tap fix, and an optional capped note under "More options".
- A confirmation showing range width in percent, how the same range would have scored against the last three years, and the exact day the record moves from Pending to Scored.
- A My-forecasts table: commodity, target day, point, range, status (pending/scored/cancelled), realized close, miss and a one-line verdict.
- A calibration card in plain words: average miss, usual bias, number scored, with a "what this means" expander.
- Pending, scored and unscorable records visually distinct; an unscorable record marked "not scored: no price" and never scored against a guess.
- A forecast-to-plan card that turns a forecast into a reminder or working order only after a confirmed rule.
- An in-dialog receipt after submission with commodity, unit, target day, point, range and the scoring day, plus `Do another` that keeps the commodity.
- Staged unlocks: point-only first forecast, range and calibration after the first score, sale linking after three, history and a streak badge after five.
- Neutral, instructive language for a bad score ("6% high on average; try widening the range"), never a scold.
- Analyst-duty suggestions that the player still owns, with the producing crew named.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Submit a price forecast with a target day and point value | partial | partial | partial | `submit_forecast` is a catalog action (`action-catalog.ts:837-843`) rendered by the generic action dialog; the tool validates a crop subject with a positive quote, accepts `targetDay`/`value`, and scores after the nightly close (`info-economy.ts:1190-1320`). |
| Low-high range (p10/p90) | partial | partial | no | Both bounds are accepted together or not at all (`info-economy.ts:1268-1290`); the form shows two bare number fields and `ForecastView` carries them only when published (`protocol.ts:1213-1222`). |
| Range feedback against history | no | no | no | No width sentence or historical comparison exists; the seasonal band is buried in the price card's details (`market-desk.tsx:455-461`). |
| Studio with commodity picker, chart and band history | partial | partial | no | The Market desk lists commodities (`market-desk.tsx:827-907`) and a band in a details element (`:455-461`); there is no studio, picker or range slider. |
| Pending versus scored, unmistakable | partial | partial | no | Forecast rows print `open` or `error N` as trailing text (`market-depth.tsx:762-780`); no badge, target day or realized close is shown. |
| Unscorable marked "not scored: no price" | no | no | no | A price forecast whose realized close is missing is silently skipped (`marketing-plan.ts:489-493`); no surface labels it. |
| Calibration card (MAE, bias, count, plain words) | partial | partial | no | The engine computes MAE, RMSE, bias and Brier (`marketing-plan.ts:455-520`), but the desk shows only topic, counts and a raw mean error (`info-desk.tsx:2048-2117`, `sensor-plan.ts:546-588`). |
| Link a forecast to a sale plan or working order | no | no | no | The marketing plan is a separate generic tool (`info-value.ts:71`); `MarketingSignals` prints plan status and target count only (`market-depth.tsx:710-718`). |
| In-dialog receipt with `Do another` | yes | yes | n/a | The shared dialog's receipt stage shows money lines and `Do another` (`action-dialog.tsx:883-979`). |
| Deal preview before commitment | partial | partial | n/a | The dry-run preview appears only when the tool supports it (`action-dialog.tsx:467-505`); it shows engine details, not range width or history. |
| Staged unlocks and tutorial | no | no | no | Every forecast field is offered at once by the schema form; no tutorial or unlock state exists. |
| Same seed, same closes and scores | yes | yes | yes | Closes come from persisted market state and the resolver (`marketing-plan.ts:475-487`). |

## Gaps

- The forecast form is the generic schema form: no commodity picker with unit and close, no day picker bounded by the season, no range slider, no live `low < point < high` check and no one-tap fix (`action-inputs.tsx:23-60` renders labels, hints and number/select controls only).
- The point estimate is not defaulted from the current close; the player must read the price board (`market-desk.tsx:827-907`) and retype the number into a dialog that covers it.
- The range is optional and unexplained: nothing says a too-wide range is useless or a too-narrow one is punished, and nothing compares the width with past moves.
- There is no confirmation deal: the preview cannot show range width, backtest against the last three seasons or the pending-to-scored day, so "pending" can read as "scored".
- Forecast rows in `MarketingSignals` show an engine id in mono (`market-depth.tsx:763-764`), not the commodity's plain name, and cap at four rows (`:762`).
- `ForecastView` has `resolved` and `error` but no realized value, target day or scoring day (`protocol.ts:1213-1222`), so the table cannot print the miss breakdown the prompt asks for.
- The skill audit aggregates by topic with a raw mean error (`sensor-plan.ts:546-588`); bias, RMSE, interval coverage and a plain-language verdict exist in the engine but never reach the desk.
- No unscorable state: the engine drops those submissions from calibration (`marketing-plan.ts:489-493`), so the player sees a forecast vanish rather than "not scored: no price".
- No forecast history comparison, no calibration streak badge, and no way to revise or cancel a pending forecast from the dashboard.
- No link from a forecast to a marketing plan, reminder or working order; `set_marketing_plan` is a separate form (`info-value.ts:71`) with no forecast context.
- No analyst-duty suggestion is attached to the forecast; the Crew panel never names who proposed one.

## Proposed UX

- **Forecast studio** in the Market desk: a commodity strip (name, unit, current close, seasonal band), one large "your call" card and a footer with `Preview` and `Submit`.
- **Band history:** reuse the closes already in `context.desks.market.recentCloses` as a small chart with the current price line, the p10-p90 band and a text summary toggle; the table is the primary view, the chart supplementary.
- **Range control:** a two-handle bar over the same axis as the chart, paired numeric inputs with the commodity unit, and one sentence that updates live: `Your range is 8% wide. The last three seasons' 30-day moves were 4-11%.`
- **Point default:** prefill the current close; a `Reset to today's close` chip restores it after edits. Default range ±10% around the point.
- **Validation:** an inline block under the bar - `Low must be below your point` - with a `Fix order` button that reorders the three numbers without losing entries; Submit stays disabled until valid.
- **Confirmation card:** point, range, width, a backtest line (`A range this wide would have caught 2 of the last 3 seasons at this day`) and `Scored after day N's close`; `Pending` is a badge, never body text.
- **My forecasts table:** one row per forecast with commodity, target day, point, range, a status badge (Pending / Scored / Cancelled / Not scored), realized close, miss in the unit and a neutral verdict sentence; pending rows carry the scoring day and a cancel action.
- **Calibration card** on the profile and the Skill & value tab: `Average miss $0.14/bu · usually 3% low · 7 scored`, a small range-quality line and an expander that defines MAE, bias and coverage in one plain sentence each.
- **Forecast-to-plan card** in the forecast detail: `Sell 40% of soybeans on day 182 if the price is at or above your forecast`, with `Create reminder` and `Create working order` as a two-word choice; both open the existing tools prefilled and confirmed.
- **Empty state:** `No forecasts yet. Make one to start building a skill score.` with a single `Make a forecast` button.
- **Primary flow:** notice the Market desk prompt → open the studio → read the chart and band → set point and range → read the width sentence → preview the backtest → submit → read the receipt → find the pending row → return after the close to read the score.

## Data and server needs

- Project realized value, target day, scoring day and status per forecast into `ForecastView` (`protocol.ts:1213-1222`); today it carries only id, topic, subject, value, interval, horizon, resolved and error.
- Project the calibration report (`marketing-plan.ts:455-520`) into the information desk instead of exposing it only through `get_information_value` output (`info-value.ts:151-165`).
- An explicit `unscorable` reason on a forecast record when the subject has no recorded close, rather than dropping it (`marketing-plan.ts:489-493`).
- Range-width history per commodity and day, or the raw closes needed to compute it; `recentCloses` is already bounded in the desk projection (`observation.ts:3191-3202`).
- A cancel or revise path for a pending forecast in the engine, and its result on the record.
- Forecast-to-plan linkage: a persisted reference from a marketing plan or scheduled order to the forecast that suggested it.

## Accessibility

- The range bar has numeric inputs as the primary control, a full keyboard path (Tab to low, point, high; arrow keys adjust by a unit step) and an accessible name stating low, point and high with the unit.
- Width and backtest sentences are text, always visible beside the bar, not tooltips and not color-coded.
- Status badges pair a word with an icon; pending, scored and unscorable differ by text first.
- The chart has a text summary and a data-table toggle; the band is never conveyed by shading alone.
- Plain-language mode defines MAE, bias and coverage on first use, with the number after the sentence.
- At 360 px the chart, bar and inputs stack with no horizontal overflow; sliders and steppers keep 44 px targets; axe must be clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student can read a price line and knows a commodity has a current close and a unit.
- **Likely misconception:** a narrow range is a bolder, better forecast, and a lucky hit proves skill. The width sentence compares the range with past moves; the calibration card separates average miss from bias and says one good forecast proves nothing.
- **First success:** submit a point-only forecast for one commodity and see a Pending badge with the day it will be scored.
- **Teaching order:** point forecast, then range, then the score explanation, then linking a forecast to a sale plan.
- **Safe practice:** forecasts are free to submit and cancel; the studio backtests the current range against the last three seasons before commitment.

## Usability risks

- **Gaming the score with a huge range** - prevention: width is shown against historical moves and the calibration card reports range quality; recovery: the miss breakdown says what the wider range gave up.
- **Submitting an unscorable forecast** - prevention: the commodity picker shows only subjects with a positive quote and displays the unit; recovery: the record reads "not scored: no price" with a new-subject action, never a guessed score.
- **Reading a pending forecast as scored** - prevention: distinct badges, the scoring day on the row, and the confirmation line before submit; recovery: the row explains what close it waits for and offers cancel.
- **Trust risk - a slider and its numbers disagreeing** - prevention: both edit one state, both show the unit, and an out-of-order range blocks Submit with an inline reason; recovery: `Fix order` reorders without losing entries.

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
- [ ] The result is visible in the journal/inbox and inspectable.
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

- The realized-close resolver and the calibration math (`marketing-plan.ts:455-520`); the UI can only present what the engine scores.
- Whether price is a forecast variable at all for every commodity; the tool already restricts it to crops with a positive quote (`info-economy.ts:1209-1224`).
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention.
