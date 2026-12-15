# Paid-information-portfolio farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/110-paid-information-portfolio-farmer.md`. Focus: the Guided Farm experience of buying sensors and subscriptions, submitting forecasts and running strip trials so that information turns into better marketing and agronomy decisions.

## Player fantasy

You are the farm's analyst. Every dollar of information should buy a better decision, and you can feel the difference between a wider view and a sharper one. You want to build a small portfolio - a moisture sensor, a price feed, a trial strip - and watch a fuzzy number tighten just before it matters. The fantasy is disciplined curiosity: knowing what you know, what you paid for it, and what it changed.

## Goals

- **Buy and bind information**: sensors and feeds cost real cash, attach to a field or a source, and never take a price from the player.
- **Tighten only what you cover**: each asset narrows the band it owns and never discloses the hidden truth.
- **Test your forecasts**: submit a prediction and have it scored against what happened, with the horizon published.
- **Run a trial**: a strip trial returns a confidence interval you can use in a real input decision.
- **Mind freshness**: expired feeds and stale advice say so and point at the renewal.
- **Settle the cost**: information spending posts once and reconciles with NAV; any value-of-information figure is shown only if the engine can price it.

## Where it appears

- **Guided Farm:** an Information desk on the farmstead map with a portfolio table, a band-comparison card, a freshness strip, a forecast scorecard, a trial card, a decision ledger and an empty state; suggestion cards when a feed expires or a band is wide; journal and inbox lines for purchases and scores.
- **Manual:** the info-economy tool group - buy a sensor, subscribe, place a sensor, submit a forecast, start or read a trial - with field and source pickers instead of free-text ids; brief here.
- **AI cockpit:** an information view listing purchases, the multipliers in force, stale-feed refusals and every rejected call with its code; brief here.

## Core loop

1. **Notice** a wide band, a stale feed or a trial that finished.
2. **Choose** an asset, a forecast or a trial target.
3. **Confirm** the preview: cost, coverage, expected narrowing (an estimate), expiry and what decision it could inform.
4. **See** the band tighten, the score post or the trial interval appear - and the cash leave.
5. **Use it**: make the sale or input decision the information was bought for, and check the payoff in the ledger.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy a sensor | Information desk > Portfolio > Add | Sensor type, field | Posts cash and creates a bound asset with an id |
| Place a sensor | Field card or portfolio row | Field, position | Starts readings; coverage is shown per field |
| Subscribe to a feed | Portfolio > Add | Feed, term | Posts cash and a renewal date; advice carries a lag |
| Submit a forecast | Forecast card | Target, value, horizon | Records a prediction that will be scored |
| Start a strip trial | Trial card | Field, treatment, check strip | Creates a trial that returns a confidence interval |
| Read a trial | Trial card | - | Interval, confidence and the decision it can inform |
| Cancel a subscription | Portfolio row > Cancel | - | Stops renewal; advice ends at the paid-through date |
| Link to a decision | Decision ledger > Link | Asset, decision | Ties information to the sale or input it informed |

- **Sensor, forecast and trial controls:** sensor type is a picker grouped by what it covers, the field and source are pickers, the forecast value is a number bounded to its plausible range with a unit and a horizon select, and the trial treatment and check strip are pickers of real field passes; the subscription term defaults to the shortest renewal.

## Screens and panels

- **Portfolio table:** asset, type, what it covers, band before and after, cost, purchase date, freshness and expiry, with one row per active asset.
- **Band-comparison card:** the same field value as a wide band without the asset and a narrower band with it - both labelled estimates, neither claiming the true value.
- **Freshness strip:** green "fresh", amber "ageing", red "stale" as words plus an age in days, with a renew action.
- **Forecast scorecard:** each submitted forecast, its horizon, the realised outcome and a skill score with a plain explanation.
- **Trial card:** treatment versus check, the interval, whether it spans zero, and a "use in a decision" link.
- **Decision ledger:** information asset, decision it informed, date, and the realised result - the honest place for a payoff if the engine can price it.
- **Empty state:** "No information assets. A sensor on one field is the cheapest first purchase; a feed adds market context."

## Feedback and consequences

- **Before commitment:** cash cost, coverage, the expected band change (an estimate), the expiry date and the decisions it could inform.
- **After commitment:** the cash posting, the asset id, and the band or score change.
- **Warnings:** feed expired, duplicate active sensor on the same field, trial inconclusive, forecast horizon passed without scoring.
- **Never hide:** that a band is an estimate, that the hidden truth is never shown, or that a subscription renews on a date.
- **Always separate:** what was spent (settled) from what it was worth (estimated, or unavailable).

- **Deal before commitment:** the purchase preview shows the cash cost, the coverage, the expected narrowing (labelled an estimate), the expiry and the decisions it could inform, with cash after sitting beside the price.
- **In-dialog receipt:** after purchase the portfolio row appears in the dialog with the asset id, the band before and after and the renewal date, plus "Add another" and "Link to a decision".

## Progression and unlocks

- **New player:** one sensor on one field and a visible band.
- **First lesson:** the band narrows, and one decision uses it.
- **Mid game:** a subscription with lag, a forecast scored, a strip trial.
- **Late game:** a portfolio where each asset must justify its renewal, and a season review of information spend against decisions.
- **Complexity grows by portfolio size:** the same table handles one sensor or six.

## Failure and recovery

- "This subscription expired 3 days ago. Advice from it is stale." -> renew or ignore it with the stale label kept.
- "You already own an active soil-moisture sensor on this field." -> the existing row is highlighted.
- "This strip trial shows no significant difference; the interval spans zero." -> the card says so instead of implying a winner.
- "The forecast horizon has passed and the outcome is not yet scored." -> the row stays pending with a date.
- "Not enough cash for this sensor. Short by $180." -> reduce the portfolio or sell a stored lot.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Installing a sensor is a short work order: the desk shows the hours and whether the owner or a crew member is assigned.
- Reading a feed needs no labour, but the advice it produces is attributed to the source and its lag is shown.
- A strip trial needs field passes: the trial card links to the work orders for the treatment and the check strips.

## Accessibility and comfort

- Bands are drawn as ranges but always carry numbers and a sentence ("45-55% moisture, estimate").
- No color-only freshness: each state has a word and an age.
- Units everywhere: % moisture, $/bu, days, dollars, with tabular figures.
- Forecast and trial scores have a text explanation beside the number.
- Reduced motion removes the band easing; the new numbers appear at once.
- 8th-grade copy; "confidence interval", "fidelity" and "value of information" are explained on first use.

- At 360 px the portfolio table becomes one stacked row per asset with no horizontal overflow; bands are numbers plus a sentence, and the renew and cancel controls are 44 px targets.
- Axe reports no serious or critical violations with the Information desk and the purchase dialog open; freshness is a word plus an icon, and names match visible content ("Subscribe", not "Go").

## Player mental model and learnability

- **Prerequisites:** the student knows a measurement is not the truth, and that advice can be out of date.
- **Likely misconception:** that more information always means more profit, or that a sensor reveals the exact value. The band card and the decision ledger correct both: information narrows a range and only pays if a decision uses it.
- **First success:** seeing a band narrow and making one better-timed sale with it.
- **Teaching order:** one sensor, read the band, make a decision, then a feed with lag, then a forecast, then a trial.
- **Safe practice:** practice mode with a cheap sensor and a forgiving market; subscriptions can be cancelled before renewal.

## Usability risks

- **The band is read as the true value** - prevention: every band is labelled an estimate and the truth is never displayed; recovery: the explanation shows why a range remains.
- **A subscription renews unnoticed** - prevention: the expiry date is on the row and a renewal warning precedes it; recovery: cancel before the date.
- **A trial is over-read** - prevention: the interval and "spans zero" are shown in words; recovery: the trial explainer.
- **Trust risk - cost is settled but value is not** - prevention: the ledger separates spend from estimated value and shows "unavailable" when the engine cannot price it; recovery: the decision ledger lists what the information informed.

- **A stale feed keeps producing advice that looks fresh** - prevention: every advice line sourced from it carries the word "stale" and the age; recovery: the portfolio row offers renew beside it.
- **The expected narrowing is read as a promise** - prevention: "estimated narrowing" with the band drawn as a range, never a point; recovery: the portfolio table shows the actual band after purchase.

## Emotional experience and pacing

- **Before:** curiosity and a budget.
- **During:** analytical focus - each purchase is a small bet on a future decision.
- **After:** justification when a decision improves; buyer's remorse when a feed expires unused.
- **Peak and ending:** the peak is the first decision that visibly improves because of information; the ending is the season review of spend against outcomes. Remove spreadsheet fatigue: every row must lead to a decision.

## Juice and feedback moments

- **Band tightens** (level 1): the range shrinks to its new width with the numbers settling; reduced motion: final numbers; sound: none.
- **Forecast scores** (level 2): the score counts in and the outcome line appears; reduced motion: final score; sound: a soft tick, opt-in.
- **Trial concludes** (level 2): the interval draws once and the decision link lights; reduced motion: static interval; sound: one low confirming note, opt-in.
- **Subscription expires** (level 1): the row turns to stale with the age, no animation; reduced motion: same; sound: none.

## Open questions

- How many information assets can a student manage before the portfolio needs a filter?
- Should the game show a value-of-information number if the engine can only estimate it?
- Does a strip trial teach statistics better than a forecast score, or the other way round?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Purchases post real cash and create one bound asset with an id.
- [ ] The hidden truth is never displayed; only bands and their labels.
- [ ] An expired feed's advice is marked stale and points at renewal.
- [ ] A duplicate active sensor on the same field is refused.
- [ ] Information costs reconcile with NAV at the year boundary.
- [ ] A value-of-information readout appears only if the engine publishes it, otherwise "unavailable".
- [ ] A trial cannot be replayed for a second, different conclusion.

- [ ] No tool name, JSON or feed id on the desk; the asset reads "Soil moisture sensor - Field A".
- [ ] Every number is bounded and unit-labelled: cost in dollars, moisture %, $/bu and days, with the forecast value clamped to its range and the term defaulted.
- [ ] The deal is visible before commitment: cost, coverage, estimated narrowing, expiry and the decision it informs.
- [ ] The purchase ends in-dialog with the asset row and band change, and value of information shows "unavailable" when the engine cannot price it.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names that a duplicate sensor is refused at the field.

## Core dependencies (out of scope)

- Sensor, subscription and advice fidelity multipliers are engine rules; the UI shows the resulting bands and never the hidden truth.
- Purchase prices, renewal dates and lag are engine and catalog authority; the UI displays them.
- Forecast scoring and strip-trial statistics are engine models; the UI presents their published results.
- Information cost posting and NAV are engine authority; the UI reconciles the ledger.
