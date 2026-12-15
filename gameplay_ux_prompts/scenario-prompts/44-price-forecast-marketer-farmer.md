# Price-forecast marketer farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/44-price-forecast-marketer-farmer.md`. Focus: the Guided Farm experience of buying information, forecasting prices and timing sales.

## Player fantasy

You are the farmer who sells on purpose: you read the market, you pay for the good information, you write down your forecast before you know the answer, and you sell into strength instead of hoping. You want to feel your judgment get calibrated - a forecast you can score, a plan you can follow, a sale you can defend.

## Goals

- **Read the market honestly:** current prices, the seasonal and report context, noisy cash bids, weight-class advice, your inventory and delivery windows.
- **Buy information wisely:** advice with a known source bias and freshness, sensors and subscriptions that reduce noise for their cost, and a value-of-information estimate before spending.
- **Forecast and be scored:** submit dated price forecasts with bounded retention, and see MAE, RMSE and bias once the market closes - and know whether accuracy changes anything beyond a score.
- **Run a marketing plan:** record, revise and inspect a plan with crop, acres and share validated, and understand what the coherence grade actually measures.
- **Time sales on the market rhythm:** report days, seasonal steps, shocks and competitor effects - visible before the sale, not after.
- **Execute well:** graded-lot quotes, delivery bookings and windows, receivables and collections, missed-window standing and penalties, once-only settlement.
- **Reconcile the information bet:** did the sensor, subscription and advice pay for themselves in better timing, across accurate, inaccurate and no-information seasons?

## Where it appears

- **Guided Farm:** the Market desk with a "Timing" header (cash bid, report countdown, forecast score, plan progress), the information shop, the forecast card, the plan sheet, the report calendar and the sale wizard; the Settlement desk for receivables.
- **Manual:** the market-rhythm, info-advice, info-economy, info-value and markets tool groups - brief here.
- **AI cockpit:** a job view of information purchases, forecast submissions, report-day steps and sale calls with codes - brief here.

## Core loop

1. **Notice** the Timing header: a cash bid that moved, a report day approaching, a forecast due to close, a plan target unmet.
2. **Choose** the move: buy a sensor or subscription, read advice, submit a forecast, revise the plan, schedule a sale.
3. **Confirm** after a preview of cost, the information's expected effect and the sale's net.
4. **See** the result: noise reduced, forecast scored, plan progress updated, sale settled, receivable posted.
5. **Plan** the next report day and the next sale on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read prices | Timing header | Crop | Cash bid, seasonal context, weight-class advice |
| Read advice | Information shop > Advice | Topic | Advice with source, bias, freshness |
| Buy a sensor | Information shop > Sensors | Sensor type | Posts cost; noise multiplier improves on the field it covers |
| Subscribe | Information shop > Subscriptions | Service, term | Posts cost; reduces noise for its scope |
| Value information | Information shop > Value | Proposed purchase | Estimated value of information before buying |
| Submit a forecast | Forecast card > New | Variable, date, value | Records a dated forecast |
| View calibration | Forecast card > Calibration | - | MAE, RMSE, bias against closed reports |
| Record a marketing plan | Plan sheet | Crop, acres, share, targets | Saves the plan with revision history |
| Enable the market rhythm | Report calendar > Enable | - | Opts into report-day price steps |
| Sell spot | Sale wizard | Lot, outlet, quantity | Settles at the engine quote |
| Sign a forward | Sale wizard > Forward | Units, slot | Locks terms for later delivery |
| Schedule a delivery | Sale wizard > Delivery | Elevator, day | Books the window |
| Haul and settle | Sale wizard > Haul | Load | Posts freight and the settlement |

- **Forecast value:** a bounded number in the variable's unit (with its unit chip), a date bounded to the scoring window and defaulted to the next report close, and the variable chosen from a picker of published report variables - never a typed code. The form shows the current bid beside the field as the default.
- **Information purchase:** the sensor, subscription or advice topic comes from the shop's cards (name, scope, freshness, cost); term and quantity are bounded and defaulted, and cost plus cash after sit next to the button.
- **Sale lot and quantity:** the lot is a picker with head, grade and ready state; quantity is a bounded whole number defaulted to the saleable amount, with the outlet's net updating beside it.

## Screens and panels

- **Timing header:** cash bid with a change arrow, report countdown, your last forecast score, plan progress, inventory ready, receivables due.
- **Information shop:** cards for advice, sensors and subscriptions with cost, scope, expected noise reduction, owner hours, and a value-of-information chip - labeled an estimate.
- **Forecast card:** your open forecasts with subject, date, value; the calibration panel with error metrics and a small error chart with a table view.
- **Plan sheet:** crop, acres, share, monthly sales targets, actual sales, revisions with timestamps, and a one-line explanation of what the coherence grade measures.
- **Report calendar:** report days by crop, the remaining window, shocks in play, competitor effects, and a note if the rhythm is disabled.
- **Sale wizard:** lot selected, graded quote, outlet comparison, fees, net, delivery booking, and the settlement receipt.
- **Receivables tray:** amounts, due dates, collections.
- **Season review:** information spend, forecast accuracy, timing outcomes versus the plan and versus a no-information control.
- **Empty state:** "No information yet. The shop lists advice, sensors and subscriptions; a forecast costs nothing but your honesty."

## Feedback and consequences

- **Before commitment:** information cost and its estimated effect, forecast what it will be scored against, sale net with every fee.
- **After commitment:** noise multiplier changed, forecast recorded, plan revision saved, sale settled, receivable posted, and a journal line.
- **Warnings:** report day tomorrow, forecast closing, plan behind target, delivery window near, advice stale, subscription expiring.
- **Never hide:** that an advice source can be biased or stale, that a forecast never moves the market, that a value-of-information figure is an estimate, or that a bid is noisy.
- **In-dialog receipt:** every information purchase, forecast and sale ends on a receipt that stays until dismissed - what posted, the money line, the noise or score delta, the lesson and a "Do another" that returns to the same desk. No result collapses into a toast.
- **Deal visible before commitment:** the information card, forecast card and sale wizard each show the preview side by side with current state - cost or net, cash or inventory now, and the after state - and the receipt repeats exactly those numbers rather than a different one appearing after confirm.

## Progression and unlocks

- **New player:** one lot, one sale, one forecast - "Sell your first load" then "Write down what you expect".
- **Mid game:** the information shop, a sensor or subscription, a plan with targets, a report day.
- **Later:** comparing information spends across seasons, calibration over many forecasts, missed-window consequences, and a reconciled timing review.

## Failure and recovery

- "This forecast date is in the past; it will not be scored." -> show the valid range.
- "This information purchase is already covered by your subscription." -> show the overlap and the net value.
- "You missed the delivery window; standing dropped and a penalty posted." -> show the amount and the rebook path.
- "The advice source is stale for this topic." -> show its date and the fresher alternative.
- "This lot is not ready for sale; the moisture is above the limit." -> link to drying.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Delivery and haul work orders appear with truck, slot and queue; the desk shows scheduled, in transit, settled.
- Report-day price steps run at Night when enabled; the desk shows the step in the morning.
- Sensors and subscriptions are owned information assets - they appear with expiry and effect, never as a hidden buff.
- No automation trades for the player; the cockpit may suggest a timing, the player confirms.

## Accessibility and comfort

- Keyboard path: Market desk -> card -> dialog -> confirm; focus trapped and restored.
- No color-only price moves: arrow, sign and word.
- Units everywhere: $/bu, ¢/bu, %, bu, dates written out.
- Price and error charts have text summaries and table toggles.
- Reduced motion turns off ticking and count-ups; values appear final.
- 8th-grade copy; "basis", "report day", "noise", "calibration", "MAE" and "value of information" are explained on first use.
- At 360 px the Timing header, forecast card and sale wizard stack into one column with no horizontal overflow; date pickers, steppers and the unit toggle keep 44 px targets, and axe reports no serious/critical violations with each dialog open.
- Accessible names match the visible labels ("Submit forecast", "Buy sensor"), and the noisy or stale badge is part of the name as a word, not an icon or colour alone.

## Player mental model and learnability

- **Prerequisites:** prices move; better information can improve a decision; a prediction can be wrong and measured.
- **Likely misconception:** that the price board is the truth and advice is free, or that a good forecast makes money by itself. The shop must show source bias and freshness, the forecast card must separate a score from a sale, and the plan must show that only a sale earns money; the season review is the correction.
- **First success:** submitting one forecast and seeing it scored after the report.
- **Teaching order:** read a bid -> sell a load -> write a forecast -> see the score -> buy one piece of information -> run a plan through a report day.
- **Safe practice:** practice mode; information purchases previewed with their value; a forecast is free to be wrong; a sale is previewed before confirm.

## Usability risks

- **Advice is trusted as neutral truth** - prevention: every advice card names its source, bias hint and freshness; recovery: the calibration of your own forecasts shows the error.
- **A forecast is thought to affect the market** - prevention: the card is yours, visually distinct from engine prices, with a "does not move prices" note; recovery: the report-day step is shown separately.
- **Noise is underestimated in a single bid** - prevention: bids carry a noisy label and a range; recovery: a subscription or sensor visibly narrows it.
- **A missed window is only a toast** - prevention: the window countdown is on the sale card; recovery: a standing and penalty card with rebook.
- **The value-of-information figure is read as a promised return** - prevention: it carries an "estimate" label and its assumptions (noise, horizon) inline; recovery: the season review sets the estimate beside realized timing.
- **An open forecast is read as already scored** - prevention: the row says "closes on report day N" and the score stays empty until then; recovery: the calibration panel lists it as pending with its close date.

## Emotional experience and pacing

- **Before:** curiosity and a little humility - the market owes you nothing.
- **During:** the focus of reading signals, spending carefully and committing to a forecast.
- **After:** satisfaction when the score matches your sense; learning when it does not.
- **Peak and ending:** the first report day where your forecast and your sale both make sense is the peak; the season review that compares informed and uninformed timing is the ending. Remove the illusion of clairvoyance: the game rewards calibration, not luck.

## Juice and feedback moments

- **Forecast scored** (level 2): the error value settles onto the card with a small comparison to your average; reduced motion: final value; sound: a soft pencil tick, opt-in.
- **Report day step** (level 1): the bid ticks one notch with a neutral tone; reduced motion: static value with an arrow; sound: none.
- **Sale settled** (level 2): the ticket lines settle and the net counts to its value; reduced motion: final numbers; sound: soft coin, opt-in.
- **Information purchase** (level 1): the noise band visibly narrows; reduced motion: static narrower band; sound: none.

## Open questions

- Should a forecast ever earn a small reward, or is the score enough for learning?
- Is value of information useful to a beginner, or does it need a worked example first?
- Does a no-information control season teach more than a comparison chart?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every bid and advice item shows its source, freshness and a noisy/stale label.
- [ ] A forecast shows subject, date and value, and its score appears only after the report closes.
- [ ] The plan sheet validates crop, acres and share, keeps revision history, and explains what the coherence grade measures.
- [ ] Report-day steps are visible before a sale and tied to the crop.
- [ ] The sale ticket itemizes every fee and marks settled versus estimate.
- [ ] A missed delivery window shows the standing and penalty effect and a rebook path.
- [ ] The season review separates information spend, forecast accuracy and realized timing outcome.
- [ ] No raw tool name, JSON or market id appears on the Timing header, forecast card or sale wizard; every instrument is shown by name, scope and unit.
- [ ] Every information purchase and sale input is bounded and defaulted (term, quantity, lot) and shows cost or net, cash after and an estimate-labelled value of information before confirm.
- [ ] The forecast form defaults to the current bid, bounds the date to the scoring window and refuses an out-of-window date with the valid range in words.
- [ ] The sale preview and the settlement receipt show the same fee lines and net; a missed window shows standing, penalty and the rebook path.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the rule that a forecast never moves the market.

## Core dependencies (out of scope)

- Market prices, seasonal factors, report-day steps, supply shocks and competitor effects are engine simulation.
- Advice bias, freshness, sensor and subscription noise multipliers and their costs are engine/catalog rules.
- Forecast retention, deterministic close replay and calibration math are engine processes; forecasts never feed prices.
- Sale quotes, grade, moisture, fees, delivery penalties, standing and collections are engine settlement.
- Any value the engine does not publish (for example the future price) keeps an honest unavailable state instead of a UI estimate.
