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

- **Forecast inputs:** target day is a bounded day picker (tomorrow to the season's last scored day), the point and the low/high are bounded numbers in the commodity's unit with the current close as the default point and ±10% as the default range, and low < point < high is enforced live with a one-tap fix.
- **Commodity:** a picker showing each commodity's unit and current close; the note is an optional short text field capped in length and folded under "More options".
- **Plan-sale link:** lot is a picker, quantity is bounded by the lot and defaults to the share the forecast covers, and the resulting order/reminder is a two-word choice.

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
- In-dialog receipt after submission: commodity, unit, target day, point, range and the "scored after day N's close" line, with `Do another` that keeps the commodity and resets the numbers.
- Deal before commitment: the confirmation shows the range width in percent, how the same range would have scored against the last three years, and the day it becomes Pending → Scored, so "pending" can never look like "scored".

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
- Keyboard path: Market desk → Forecast studio → commodity → target day → point → range → Submit → receipt, with the range settable entirely from numeric inputs, Escape closing with a discard guard and focus returning to the studio button.
- At 360 px the chart, range slider and numeric inputs stack with no horizontal overflow, slider handles and steppers keep 44 px targets, and axe is clean for serious/critical; the range bar's accessible name states low, point and high with the unit.

## Player mental model and learnability

- **Prerequisites:** the student can read a price chart and knows a commodity has a current close.
- **Likely misconception:** a narrow range is a better forecast, or the score judges luck. The range feedback must compare width with past moves and the calibration card must separate skill from luck.
- **First success:** submit a point forecast for one commodity and see it Pending with the day it will be scored.
- **Teaching order:** point forecast, then range, then the score explanation, then linking a forecast to a sale plan.
- **Safe practice:** forecasts are free to submit and cancel, and the form previews how the range would have scored against the last three years before submitting.

## Usability risks

- **Gaming the score with a huge range** - prevention: the range feedback shows width against historical moves and the calibration card reports range quality; recovery: the miss breakdown explains what a wider range gave up.
- **Submitting an unscorable forecast** - prevention: the commodity and unit are validated and the card shows the unit; recovery: an unscorable record is marked "not scored: no price" rather than guessed.
- **Reading a bad score as failure** - prevention: the verdict is neutral and instructive; recovery: a suggested adjustment (widen the range, review bias) appears with the score.
- **An unscorable forecast left pending with no price** - prevention: the row says "not scored: no price for this subject" and offers cancel or a new commodity; the score is never estimated from a guess; recovery: choosing a commodity with a recorded close re-enables scoring.
- **The range slider and the numbers disagreeing** - prevention: slider and numeric inputs are one state, both unit-labelled, and an out-of-order range blocks Submit with an inline reason; recovery: the one-tap fix reorders low/point/high without losing entries.

## Emotional experience and pacing

- **Before:** a small-stakes challenge - where do I think it goes?
- **During:** analysis with the band history and current close in view.
- **After:** anticipation while pending, then a fair, readable verdict.
- **Peak and ending:** the day the forecast is scored is the peak; the calibration card after several forecasts is the ending - skill should feel earned, not awarded.

## Juice and feedback moments

- **Forecast submitted** (level 1): the range bar settles with the pending badge; reduced motion: same; sound: none.
- **Forecast scored** (level 2): the realized close appears on the chart with the band and the miss; reduced motion: static markers; sound: none.
- **Calibration milestone** (level 3): the skill card updates its plain sentence and count after a scored set; reduced motion: text update; sound: one soft stamp, opt-in.

## Open questions

- Do students prefer a point forecast or a range first? The tutorial order assumes point.
- Does seeing a calibration card motivate practice or embarrass a student?
- What range width counts as honest for a first forecast - 5% or 10%?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A forecast always shows its commodity, unit, target day, point and range.
- [ ] Pending forecasts are never displayed as scored, and unscorable ones are labeled.
- [ ] The calibration card explains the score in plain language.
- [ ] A forecast can be turned into a sale plan or order only through a confirmed action.
- [ ] The same seed produces the same realized closes and the same scores.
- [ ] No raw tool name, JSON or commodity id appears on the forecast form, table or calibration card; each reads by its plain name and unit.
- [ ] Target day, point and range are bounded, unit-labelled and defaulted, and an invalid range blocks Submit with a local, actionable message.
- [ ] The confirmation shows range width versus history and the pending-to-scored day before submission, and a pending record never renders as scored.
- [ ] Submission ends in an in-dialog receipt, and `Do another` keeps the commodity while resetting the numbers.
- [ ] At 360 px the studio has no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Whether price is an available forecast variable at all; if variables are weather-only, the UI must offer weather forecasts honestly instead of implying price skill.
- The realized close recording and the calibration math.
- The marketing plan record and its evaluation rules.
- Forecast submission limits and retention.
