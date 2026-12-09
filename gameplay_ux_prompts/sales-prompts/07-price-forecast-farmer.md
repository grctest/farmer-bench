# Price forecast - gameplay UX prompt

> Adapted from `prompts/sales-prompts/07-price-forecast-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a market analyst with dirt on their boots: they make a call about where a price is going, put a range around it, and watch their own accuracy become a tool they can actually sell on.

## Goals

- Let the player make a price forecast for a commodity: a target day, a point estimate and a low–high range.
- Teach the value of an honest range: too wide is useless, too narrow is punished when wrong.
- Score the forecast against the realized close in plain terms (average miss, direction, bias).
- Connect the forecast to a decision: sell now, hold for the target, or place a working order.
- Make pending versus scored forecasts unmistakable, and never score a forecast against a guessed price.
- Reward calibration over luck: a well-calibrated forecaster is better than a lucky one.

## Where it appears

- **Guided Farm:** a Forecast card in the Market desk, a "Your forecast is due" item in the journal Deadline tab, and the calibration summary on the player profile.
- **Manual:** the forecast submission form, the marketing plan form, and Records → Markets → My forecasts.
- **AI cockpit:** a decision card showing the model's forecast, its reasoning summary and how the subsequent sale used it.

## Core loop

1. **Notice.** The Market desk shows "Make your forecast for soybeans by day 180" or a reminder that a target day is approaching.
2. **Analyze.** The player opens the commodity chart and the band history, and reads the current close and seasonal context.
3. **Forecast.** They pick the commodity, the target day, a point price and a low–high range, and write a short reason.
4. **Confirm.** The form validates date and range, previews how the range would have scored against the last three years, and submits.
5. **See.** The forecast sits as Pending with its target day; after the close it becomes Scored with the realized price and a miss breakdown.
6. **Do next.** The player adjusts a marketing plan or a working order based on the score.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the forecast studio | Market desk → Forecast | none | Commodity picker, chart, band history |
| Submit a forecast | Studio → Submit | commodity, target day, point, low, high, note | Pending forecast record |
| Revise a forecast | My forecasts → Revise | new point/range | New revision; old one kept in history |
| Cancel a forecast | My forecasts → Cancel | none | Cancelled, not scored |
| Read calibration | Profile → Forecast skill | variable, window | MAE, RMSE, bias in plain words |
| Link to a sale | Forecast → Plan sale | lot, quantity, timing | Plan-queue item or working order |
| Compare with market | Forecast detail → Chart | none | Your band versus realized close |

## Screens and panels

- **Forecast studio.** Commodity selector, a chart with the seasonal band, a draggable range slider with numeric inputs, a "what this range means" sentence, and a submit button.
- **Range feedback.** "Your range is 8% wide. The last three years' 30-day moves were 4–11%."
- **My forecasts.** A table: commodity, target day, point, range, status (pending/scored/cancelled), realized, miss, and a one-line verdict.
- **Calibration card.** Big plain numbers: "Average miss: $0.14/bu · You are usually 3% too low · 7 forecasts scored". With a "what this means" expander.
- **Forecast-to-plan card.** "Sell 40% of soybeans on day 182 if the price is at or above your forecast." With "create working order" and "create reminder".
- **Empty state.** "No forecasts yet. Make one to start building a skill score."

## Feedback and consequences

- Before submission: validation of date (not past), commodity (must exist), and range (low < point < high, within a sane band).
- After submission: the record is Pending and says "Scored after day N's close".
- After scoring: realized close, point miss, whether the close was inside the range, and a bias note.
- If a forecast is unscorable (no recorded close for that subject), it is marked "not scored: no price" rather than guessed.
- Mixing units is prevented: a forecast is per commodity and per unit, and the card shows the unit.

## Progression and unlocks

- First forecast: one commodity, point estimate only, with a tutorial.
- After the first score: the range control and the calibration card.
- After three scored forecasts: linking a forecast to a sale plan or working order.
- After five: forecast history comparison and a "calibration streak" badge.
- Later: forecasts for more commodities and products.

## Failure and recovery

- **Target day in the past:** "Choose a future day", with the next valid day offered.
- **Range out of order:** inline hint with a one-tap fix.
- **Wrong commodity or unit:** the selector shows the unit and refuses a mismatched subject.
- **Forecast pending forever:** the record explains what close it is waiting for and offers cancel.
- **Bad score:** the verdict is neutral and instructive ("You were 6% high on average; try widening the range"), never a scold.

## Workers and automation

- A market-analyst duty can suggest a forecast and a range; the player still owns the submission.
- An automation can create a reminder or working order from a forecast once the player confirms the rule.
- The Crew panel shows who produced a suggestion so credit and confusion are separated.

## Accessibility and comfort

- The range slider has numeric inputs and a text equivalent; it can be set entirely from the keyboard.
- Scores are given in words first ("usually a little low") and numbers second.
- Charts have a text summary and a data-table toggle.
- Colors for inside/outside the range are paired with labels.
- Plain-language mode defines MAE, RMSE and bias on first use.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A forecast always shows its commodity, unit, target day, point and range.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones are labeled.
- [ ] The calibration card explains the score in plain language.
- [ ] A forecast can be turned into a sale plan or order only through a confirmed action.
- [ ] The same seed produces the same realized closes and the same scores.

## Core dependencies (out of scope)

- Whether price is an available forecast variable at all; if variables are weather-only, the UI must offer weather forecasts honestly instead of implying price skill.
- The realized close recording and the calibration math.
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention.
