# Price forecast - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/07-price-forecast-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine accepts price forecasts with a point, an optional p10-p90 range and a target day, and scores them against recorded closes with MAE, RMSE, bias and interval coverage, but the dashboard reduces the loop to a generic form, four raw forecast rows and a count table: there is no studio, range coaching, per-forecast status, calibration card or link to a sale.

## What the prompt asks for

- A forecast for a commodity with a target day, a point estimate, a low-high range and a short reason.
- Range coaching: too wide is useless, too narrow is punished when wrong.
- Scoring against the realized close in plain terms: average miss, direction, bias.
- A bridge from forecast to decision: sell now, hold to target, or place a working order.
- Pending versus scored unmistakable; never scored against a guessed price; unscorable records labelled.
- Calibration over luck: a well-calibrated forecaster beats a lucky one.
- Guided Farm: a Forecast card in the Market desk, a "forecast due" Deadline item and a calibration summary on the profile.
- Manual: the submission form, the marketing plan form and Records → Markets → My forecasts.
- AI cockpit: a decision card with the model's forecast, its reasoning summary and how the later sale used it.
- A studio with chart, band history, range control and numeric inputs; a My forecasts table; a calibration card; a forecast-to-plan card; an empty state.
- Validation of date, commodity and range before submit, unit consistency, and neutral instructive verdicts.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Submit a forecast (point, range, target day, note) | partial | partial | partial | `Submit a price forecast` is a Market quick action (`action-catalog.ts:590-595`); `submit_forecast` accepts `subjectId`, `targetDay`, `value`, `p10`/`p90` (`info-economy.ts:1158-1326`) through the generic `ActionDialog` schema form. |
| Per-forecast pending vs scored | no | no | no | The Market desk repeats at most four rows as `id · topic · value over horizon · resolved/error` (`market-depth.tsx:526-541`); `ForecastView` has no target day, unit, range or status (`protocol.ts:762-770`). |
| Calibration in plain language | no | partial | no | `get_forecast_calibration` returns MAE, RMSE, bias, Brier and coverage (`info-economy.ts:1331-1373`); the Info desk audit lists only topic, counts and raw mean error (`info-desk.tsx:734-790`, `sensor-plan.ts:385-415`). |
| Honest range feedback before submit | no | no | no | No width-versus-history sentence; the form shows only the tool schema. |
| Chart of closes with band and realized close | no | no | no | The Season position card prints a text trend (`market-desk.tsx:309-321`, `market-teach.ts:118-150`); `components/ui/chart.tsx` is imported by no game screen. |
| Forecast due deadline for the target day | no | no | no | The Deadline tab renders engine deadlines only (`journal-panel.tsx:58-60`, `:364-388`); forecasts emit none. |
| Link forecast to sale plan, working order or reminder | no | no | no | No forecast-aware action; `read_marketing_plan` exists (`info-economy.ts:1140-1152`) but no UI path from a forecast. |
| Unscorable forecast labelled, never guessed | no | no | no | The calibration report silently skips a forecast whose close is missing (`marketing-plan.ts:481-489`); no row ever says "not scored: no price". |
| Unit shown with every forecast | no | no | no | The unit is stored at submission (`info-economy.ts:1298-1301`) but dropped by `ForecastView` (`protocol.ts:762-770`). |
| Same seed, same closes and scores | yes | yes | yes | The price resolver reads recorded closes with the run seed (`info-economy.ts:1280-1287`). |

## Gaps

- The quick action is labelled "Submit a price forecast" (`action-catalog.ts:592`) although the tool also accepts weather variables; there is no weather forecast path, so the label overpromises one kind and hides another.
- No subject picker: `priceForecastSubjects` (`marketing-plan.ts:84-94`) computes the valid crops and units but nothing shows them, so the player must know a crop id.
- The four-row marketing list truncates silently and shows no target day, range, unit or verdict; last week's forecast and today's look identical.
- Pending, scored and unscorable are indistinguishable because `FORECAST_KEYS` (`observation.ts:270-278`) has no status field.
- Calibration jargon lives in a tool envelope; the Info desk table shows a unitless mean error with no window and no "usually too low" sentence.
- No chart, so the player cannot see the forecast band against the realized close even though `recentCloses` is already projected (`observation.ts:1212`).
- No range coaching or preview: the form cannot say "your range is 8% wide; 30-day moves were 4-11%".
- No revise or cancel path exists in the engine either; the UI must not offer a verb the tools cannot perform.

## Proposed UX

- **Forecast card** in the Market desk above the record list: "Next forecast due day 180 · 2 pending · last miss $0.11/bu" with `Make a forecast` and `My forecasts`. Before the first forecast it is one sentence and the button.
- **Forecast studio** dialog with three zones. Subject: a commodity picker from the live price subjects, each row showing unit and current close. Call: a close-history strip (sparkline with min-max labels) and a target-day input that offers the next valid day and prints "day 180 · in 42 days". Range: low, point and high numeric inputs plus a bar; under it one sentence, "Your range is 8% wide. The last three years' 30-day moves were 4-11%, so this is tight." A `What this range would have scored` preview replays the range against stored closes and lists inside/outside per year. A note field and one `Submit forecast` button close the dialog.
- **My forecasts** table: commodity and unit, target day, point, range, status chip (`Pending until day N`, `Scored`, `Not scored: no price`), realized close, miss in cents and percent, and a one-line neutral verdict ("You were 6% high; try widening the range"). Row actions: `Plan sale` on a scored row, `Details` always.
- **Calibration card** on the profile/summary: "Average miss $0.14/bu · you are usually 3% too low · 7 scored · range covered 5 of 7". A `What this means` expander defines MAE, RMSE, bias and coverage with one example each.
- **Forecast-to-plan card**, only after three scored forecasts: "Sell 40% of soybeans on day 182 if the price is at or above $10.20" with `Create working order` and `Create reminder`; both open the existing order or plan form prefilled and keep its normal confirmation.
- Empty state: "No forecasts yet. Make one to start building a skill score."
- Primary flow: read the card → open the studio → pick soybeans → read the close strip → set a point → set the range and read the sentence → preview the range → submit → see Pending with its scoring day → return after the close → read the scored row and the calibration change → create a working order.

## Data and server needs

- Extend `ForecastView` (`protocol.ts:762-770`) with `variable`, `subjectId`, `unit`, `targetYearIndex`, `targetDay`, `submittedDay`, `p10`, `p90`, `status` (`pending` | `scored` | `unscorable`), `realizedValue` and `error`.
- Derive status server-side with the same resolver as `forecastCalibrationReport` (`marketing-plan.ts:465-540`): pending while the target is future, unscorable when the resolver returns null, scored otherwise. The client must never compute it.
- Project `priceForecastSubjects(state.market)` and `marketPriceUnit` (`marketing-plan.ts:84-94`) for the picker, and `recentCloses` for the strip (already in `MarketDeskView`, `protocol.ts:968-973`).
- Project the calibration summary per variable plus a server-generated plain-language string from `byVariable` (`marketing-plan.ts:446-459`), so the UI does not invent wording from raw numbers.
- Add a `forecastDue` deadline or Inbox line when a target day is near; forecasts are not in `state.scheduled` today, so this is a server projection (`observe-alerts.ts:471-490` shows the deadline shape).
- Cancellation or revision needs a new engine tool that removes a submission; until then the UI shows no cancel verb.
- For forecast-to-plan, reuse `set_marketing_plan` and `place_limit_order` with prefilled arguments rather than a new combined tool.

## Accessibility

- Range entry is three labelled numeric inputs with a text equivalent; the bar is decorative and every value is readable as text.
- Scores lead with words ("usually a little low") and follow with number and unit; inside/outside the range is written, never colour-only.
- The close strip has a text summary and a data-table toggle, so history is not chart-only.
- MAE, RMSE, bias and coverage get glossary entries on first use in plain-language mode.
- The studio is a focus-trapped dialog that returns focus to the Forecast card; the preview is an `aria-live="polite"` region.
- Target days print as a season day plus "in 42 days", so the number is not the only encoding.

## Player mental model and learnability

- **Prerequisites:** the student can read a commodity price and knows a close is recorded each night; otherwise "forecast" is only a form field.
- **Likely misconception:** a narrow range is a better forecast, or a good score is luck. The range sentence compares width with real moves, and the calibration card separates a pattern ("usually 3% low") from one result.
- **First success:** submit a point forecast for one commodity and see Pending with the exact day it will be scored - a legible commitment, not a correct call.
- **Teaching order:** point only → range after the first score → calibration card after a scored set → forecast-to-plan after three scores. Each layer stays hidden until a scored example can explain it.
- **Safe practice:** forecasts are free and the range preview is read-only; nothing is irreversible, and the only cost is the honesty of the score.

## Usability risks

- **Widening the range to game the score** - prevention: the range sentence shows width against historical moves and the calibration card reports coverage, not just miss; recovery: the miss row explains what the wider range gave up.
- **Submitting an unscorable forecast** - prevention: the picker offers only subjects with a live quote and prints the unit; recovery: an unscorable record is labelled "not scored: no price" with the missing close named, never a guessed value.
- **Reading a bad score as failure** - prevention: the verdict is neutral and instructive ("you were 6% high; try widening or reviewing your bias"); recovery: the suggested adjustment sits beside the score and the calibration card shows the trend.
- **Trust risk - pending read as scored** - prevention: a status chip is always visible and a realized value never renders before the close exists; recovery: the row names the day and unit it waits for, and `Details` reproduces the realized close and the formula.

## Emotional experience and pacing

- **Before:** a small-stakes challenge - where do I think it goes? The studio should feel like a notebook, not an exam.
- **During:** analysis with the close strip and band in view; the range sentence stays calm and numeric at juice level 1.
- **After:** anticipation while pending, then a fair, readable verdict with no slot-machine reveal.
- **Peak and ending:** the day the forecast is scored is the peak; the calibration card after several forecasts is the ending - skill should feel earned, not awarded. Remove the feeling of being graded by a machine.

## Juice and feedback moments

- **Forecast submitted** (level 1): the range bar settles and the row appears with its Pending chip and scoring day; reduced motion: same; sound: none.
- **Forecast scored** (level 2): the realized close lands on the strip inside or outside the band with the miss printed, once, when the row is first opened after the close; reduced motion: static marker and numbers; sound: none.
- **Calibration milestone** (level 3, earned after a scored set): the skill card's sentence and count update; reduced motion: text update only; sound: one soft stamp, opt-in.
- **AI cockpit forecast decision** (level 0-1): the model's submission, reasoning summary and later score appear as static rows with the `AI` autonomy label in the decision trace (`decision-trace-panel.tsx:163`); no celebration; sound: none.

## Open questions

- Do students prefer a point forecast or a range first? The teaching order assumes point, but nothing has tested it.
- Does a calibration card motivate practice or embarrass a student who scores badly in week one?
- What range width is honest for a first forecast - 5% or 10% - and should the studio default to the historical 30-day interquartile width?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forecast always shows its commodity, unit, target day, point and range.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones are labelled with the missing close.
- [ ] The calibration card explains the score in plain language with units and a sample count.
- [ ] A forecast can be turned into a sale plan or order only through a confirmed action.
- [ ] The range sentence compares the chosen width with the actual close history shown beside it.
- [ ] The same seed produces the same realized closes and the same scores.

## Core dependencies (out of scope)

- The realized close recording and the calibration math (`marketing-plan.ts:465+`); the UI reads them and never recomputes a score.
- Whether price stays an available forecast variable; it is today (`marketing-plan.ts:84-94`), so the UI must offer it honestly alongside weather.
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention (`FORECAST_SUBMISSION_LIMIT`, `marketing-plan.ts:41`).
- Cancel or revise verbs, if the product wants them: they need engine support that does not exist.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The quick action is labelled "Submit a price forecast" (`action-catalog.ts:592`) although the tool also accepts weather variables; there is no weather forecast path, so the label overpromises one kind and hides another.
  - No subject picker: `priceForecastSubjects` (`marketing-plan.ts:84-94`) computes the valid crops and units but nothing shows them, so the player must know a crop id.
  - The four-row marketing list truncates silently and shows no target day, range, unit or verdict; last week's forecast and today's look identical.
  - Pending, scored and unscorable are indistinguishable because `FORECAST_KEYS` (`observation.ts:270-278`) has no status field.
  - Calibration jargon lives in a tool envelope; the Info desk table shows a unitless mean error with no window and no "usually too low" sentence.
  - No chart, so the player cannot see the forecast band against the realized close even though `recentCloses` is already projected (`observation.ts:1212`).
  - No range coaching or preview: the form cannot say "your range is 8% wide; 30-day moves were 4-11%".
  - No revise or cancel path exists in the engine either; the UI must not offer a verb the tools cannot perform.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
