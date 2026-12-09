# Price forecast - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/07-price-forecast-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine accepts price forecasts for crops with a market quote and scores them against recorded closes with MAE, RMSE, bias and interval coverage, but the dashboard only offers the two tools as generic schema forms; there is no forecast studio, pending/scored list, calibration card or link to a sale plan.

## What the prompt asks for

- A price forecast with a target day, a point estimate and a low-high range.
- Teaching the value of an honest range: too wide is useless, too narrow is punished.
- Scoring against the realized close in plain terms (average miss, direction, bias).
- A link from the forecast to a decision: sell now, hold for the target, or place a working order.
- Pending versus scored forecasts unmistakable, and never scored against a guessed price.
- A Forecast card in the Market desk, a "forecast due" Deadline item, a calibration summary on the profile.
- A forecast studio with a chart and range feedback, a My forecasts table, a calibration card, a forecast-to-plan card and an empty state.
- Validation of date, commodity and range before submission, and unit consistency.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Submit a price forecast | no | partial | partial | `submit_forecast` (`tools/registry/info-economy.ts`) as a specialist action in `ToolIndexDialog` / `SchemaForm` / transcript. |
| See pending versus scored | no | no | no | No list reads `info.forecastSubmissions` or `state.forecasts`. |
| Calibration in plain language | no | partial | no | `get_forecast_calibration` returns MAE/RMSE/bias/coverage as Inbox text. |
| Chart with seasonal band | no | no | no | No market chart exists (`components/ui/chart.tsx` is unused in game screens). |
| Range feedback before submit | no | no | no | The form shows schema hints only. |
| Link forecast to sale or order | no | no | no | No forecast-aware action exists. |
| Deadline for a target day | no | no | no | `DeadlineList` shows engine deadlines only. |
| Cancel/revise a forecast | no | no | no | No UI reads or mutates submissions. |

## Gaps

- `submit_forecast` and `get_forecast_calibration` are buried as specialist tools with camelCase field names (`subjectId`, `horizonDays`, `p10`, `p90`) and no explanation of what a good range looks like.
- Nothing surfaces the list of valid price subjects (`priceForecastSubjects(market)`), so the player has to guess a crop id.
- Pending and scored states are only distinguishable by re-reading the calibration output; there is no per-forecast status.
- The calibration numbers (MAE, RMSE, bias, Brier, interval coverage) are jargon in a text blob with no plain-language translation.
- There is no chart of close history or of the forecast band against the realized close, so "your range" is abstract.
- No action connects a forecast to `set_marketing_plan`, `place_limit_order` or a sale reminder.
- The journal does not record forecasts, so a student cannot review what they called last week.

## Proposed UX

- **Forecast studio** in a new `MarketDeskDialog` → Forecast tab: commodity picker (only crops with a live quote), a close-history chart with the seasonal band, a range control with numeric low/point/high inputs, a live sentence ("Your range is 8% wide. The last three years' 30-day moves were 4–11%"), a target-day input with the next valid day offered, a short reason field and a `Submit forecast` button.
- **Range feedback** under the inputs, including the implied unit and a "too tight / reasonable / very wide" word.
- **My forecasts** table: commodity, unit, target day, point, range, status chip (Pending / Scored / Cancelled / Not scored: no price), realized close, miss and a one-line neutral verdict.
- **Calibration card** on the profile/summary: "Average miss: $0.14/bu · You are usually 3% too low · 7 forecasts scored", with a "What this means" expander that defines MAE, RMSE and bias.
- **Forecast-to-plan card**: "Sell 40% of soybeans on day 182 if the price is at or above your forecast" with `Create working order` and `Create reminder` buttons that open the existing order or plan flow with a confirmation.
- **Deadline item** for the target day in the Deadline tab, linking back to the forecast.
- Empty state: "No forecasts yet. Make one to start building a skill score."

Primary flow: open Forecast → pick soybeans → see chart and seasonal band → set point and range with numeric inputs → read range feedback → submit → see Pending with "Scored after day N's close" → return later to a Scored row and calibration change → create a reminder or order.

## Data and server needs

- Project forecast submissions into `TurnContext` (or a dedicated `GET /api/sessions/:id/forecasts` route): id, variable, subject, unit, target day, point, p10/p90, submitted day, status, realized close, error.
- Project the price-subject list and units from the market (`priceForecastSubjects`, `marketPriceUnit`).
- Project calibration (per variable and window) as structured numbers plus a plain-language summary.
- Expose close history (bounded) for the studio chart; the same market projection is needed by reports 01 and 04.
- Extend `protocol.ts` with `ForecastView`, `ForecastCalibrationView` and a `ForecastStatus` union.
- Add a route/tool to cancel or revise a forecast if the engine supports it; otherwise hide those verbs.
- Keep forecast scoring on the server; the client must not compute a score from a guessed price.

## Accessibility

- The range slider has numeric inputs and a text equivalent and can be set entirely by keyboard.
- Scores are given in words first ("usually a little low") and numbers second.
- Charts have a text summary and a data-table toggle.
- Colours for inside/outside the range are paired with labels.
- Plain-language mode defines MAE, RMSE and bias on first use.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forecast always shows its commodity, unit, target day, point and range.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones are labelled.
- [ ] The calibration card explains the score in plain language.
- [ ] A forecast can be turned into a sale plan or order only through a confirmed action.
- [ ] The same seed produces the same realized closes and scores.

## Core dependencies (out of scope)

- Whether price is an available forecast variable at all - it is in this engine (`submit_forecast` price path), so the UI must offer it honestly alongside weather.
- The realized close recording and the calibration math (`forecastCalibrationReport`).
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention (`FORECAST_SUBMISSION_LIMIT`).
