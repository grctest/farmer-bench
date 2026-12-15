# Weather spray stops and breaches - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md`. Focus: the Guided Farm experience of obeying rain and wind spray stops mid-job, understanding breach pricing and drift, and judging rainfast windows.

## Player fantasy

The sprayer is half down the paddock and the wind shifts. You want to feel the responsibility of the label: a live gauge, a clear stop rule, a real price on continuing, and a drift picture that makes the buffer physical. Obeying the stop should feel like good farming, not like losing a turn.

## Goals

- **See the terms**: the spray ticket with its stop rules (rain, wind), the buffer, the drift terms and the rainfast interval.
- **Stop in time**: a mid-job stop when wind or rain crosses the rule, with the job held rather than failed.
- **Understand the breach**: if the player continues, the penalty is priced before the choice, not after.
- **See drift**: deposition downwind shown as a factor and a buffer, so a violation has a physical cause.
- **Respect rainfast**: rain inside the interval revokes efficacy and forces rework, shown as a countdown.
- **Settle the job**: the spray receipt shows product used, hours, any breach and the crop protection result.
- **Learn the discipline**: the season recap compares stopped and breached jobs.

## Where it appears

- **Guided Farm:** the spray job card with the live gauge, the stop dialog, the breach confirmation, the drift panel and the rainfast countdown.
- **Manual:** spray ticket and application forms with field, product and window inputs; stop and breach states in the job view - brief.
- **AI cockpit:** the job view with conditions, the stop decision, the breach price and the calls made - brief.

## Core loop

1. **Notice** the gauge and the ticket's stop rules before starting.
2. **Choose** to start, wait, or pick a calmer window.
3. **Confirm** the spray with the buffer, drift and rainfast in view.
4. **Respond** mid-job: stop when the rule trips, or continue and accept the breach price.
5. **See** the receipt and the crop result; plan rework if rainfast was missed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the ticket | Spray desk > Ticket | - | Product, rate, buffer, stop rules, drift terms |
| Check conditions | Job card > Gauge | - | Wind speed and direction, rain outlook, stop state |
| Start a spray | Ticket > Start | Field, product, window | Books the job; conditions and drift previewed |
| Stop mid-job | Job card > Stop | - | Holds the job; records the reason and the remaining area |
| Continue and breach | Stop dialog > Continue | Reason note | Applies the breach price and a community or regulator record |
| Resume | Job card > Resume | Window | Restarts when the rule clears |
| Review rainfast | Job card > Rainfast | - | Countdown, rain risk and the rework cost |

- Dialog controls: the field and product are pickers (field name and acres, product with its rate and buffer), never ids; the window comes from the rated week strip; the breach reason is an optional bounded note; the Continue button carries the breach price in its label.

## Screens and panels

- **Live gauge:** wind speed and direction arrow, rain radar band, and the stop state as a word (GO / CAUTION / STOP) with the rule named.
- **Stop dialog:** "Wind 22 km/h, over the 20 km/h label limit. Stop the job or continue at the breach price?" with the price and the consequence.
- **Breach receipt:** the priced penalty, the buffer distance, the drift factor and the neighbour or regulator line.
- **Drift panel:** a simple downwind cone with the buffer line and the deposition factor at the edge.
- **Rainfast countdown:** hours remaining, rain probability with uncertainty, and the rework cost if washed off.
- **Empty state:** "No spray jobs today. The ticket card opens when a spray is planned."

## Feedback and consequences

- **Before commitment:** stop rules, buffer, drift estimate, breach price and rainfast interval.
- **After commitment:** the receipt with area, product, hours, breach or clean result.
- **Warnings:** wind rising, rain inside the rainfast window, a neighbour downwind, a job that will finish after the window closes.
- **Never hide:** the breach price, the drift factor, or the fact that stopping leaves the job incomplete.
- **In-dialog receipt:** the stop dialog settles into a receipt stage - stopped or breached, area covered, product used, the price applied, the drift factor and the neighbour line - with "Resume tomorrow" or "Done".
- **Deal visible before commitment:** the breach choice shows the price, the buffer and the drift factor inside the dialog before Continue, not on the receipt afterwards.

## Progression and unlocks

- **New player:** a calm-day spray with the gauge and one stop rule.
- **Mid game:** wind shifts, the stop decision and the breach price.
- **Later:** drift buffers, rainfast rework and neighbour consequences.

## Failure and recovery

- "Spray stopped: wind above the label limit. The job is held at 60% and the next window is tomorrow morning." -> resume.
- "Rain fell inside the rainfast interval. The block needs rework." -> the rework cost is shown.
- "The breach was recorded and priced." -> the receipt and the community line are in the journal.
- "No spray window in the next 3 days." -> shows the week strip.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- The spray is a work order with an operator and machine; the queue shows the job, its window and any stop.
- Automation can pause on the stop rule, but continuing past it is always an explicit, priced human choice.

## Accessibility and comfort

- The gauge has a numeric readout plus a text state, never colour alone.
- Breach price and drift factor use units and tabular figures.
- The stop dialog is reachable by keyboard and has a safe default (stop).
- Reduced motion: the wind arrow updates without spinning.
- Plain language for "rainfast", "drift" and "breach" with tooltips.
- At 360 px the stop dialog keeps STOP as the primary full-width control and Continue as a secondary outlined one with no horizontal overflow; both are 44 px.
- Axe reports no serious or critical violations with the stop dialog open; the gauge's accessible text includes the wind number, its unit and the rule that tripped.

## Player mental model and learnability

- **Prerequisites:** wind and rain affect spraying; labels have limits; drift can affect neighbours.
- **Likely misconception:** "A small rain after spraying is fine." Rainfast is a minimum dry period - the countdown shows what remains.
- **First success:** stopping a job when the gauge trips and resuming cleanly.
- **Teaching order:** ticket -> gauge -> stop -> breach price -> drift -> rainfast -> rework.
- **Safe practice:** practice mode with a calm field and a low breach price.

## Usability risks

- **The stop is read as a failure** - prevention: "held", not "failed", with the next window; recovery: resume.
- **The breach price is discovered after continuing** - prevention: priced in the dialog; recovery: the receipt itemizes it.
- **Drift is only a number** - prevention: the cone and buffer make it spatial; recovery: the panel shows which neighbour.
- **Trust risk:** a gauge that disagrees with the forecast - prevention: label the gauge as measured at the field and the forecast as a band with a time.
- **The breach button is hit by reflex** - prevention: it is secondary, labelled with the price, and requires the acknowledgement; recovery: the receipt itemizes what was charged.
- **A held job is forgotten** - prevention: the held state stays on the job card with the next window; recovery: the journal and the resume action.

## Emotional experience and pacing

- **Before:** professional caution.
- **During:** alertness as the wind moves and the window narrows.
- **After:** either the quiet pride of a clean receipt or the weight of a priced breach.
- **Peak and ending:** the peak is the stop decision; the ending is the receipt. Remove the thrill of "getting away with it".

## Juice and feedback moments

- **Gauge crosses the rule** (level 2): the state chip flips to STOP with the rule named; reduced motion: static chip; sound: one alert tone, opt-in.
- **Clean spray completes** (level 2): the receipt posts with a green check and the area covered; reduced motion: static check; sound: one pass, opt-in.
- **Rainfast expires** (level 3): the countdown clears and the block is marked protected; reduced motion: static mark; sound: a soft chime, opt-in.

## Open questions

- Is the breach price a flat fee, a scaling penalty, or both?
- How should a mid-job stop split the remaining area - resume or restart?
- Should the neighbour consequence of drift appear in the same session or later?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spray ticket shows stop rules, buffer, drift terms and rainfast interval.
- [ ] A wind or rain rule trip offers stop or a priced breach, never a silent continue.
- [ ] The breach receipt itemizes the penalty and the drift factor.
- [ ] Rain inside the rainfast interval forces rework with its cost shown.
- [ ] Forecast uncertainty is shown on the gauge and window.
- [ ] No raw field or product id appears; field, product and window are pickers and the reason note is bounded and optional.
- [ ] The breach price and drift factor appear in the stop dialog before Continue, and the receipt itemizes them.
- [ ] STOP is the default and primary action; continuing requires an explicit acknowledgement.
- [ ] The gauge carries the measured value with units and the forecast band's time, and nothing is colour-only.
- [ ] A test names the stop-not-failure copy and asserts the job is held, not failed.

## Core dependencies (out of scope)

- Stop rules, breach pricing, drift deposition and rainfast are engine authority.
- Field weather comes from the engine; the UI shows measured conditions and forecast bands.
- Community or regulator consequences of a breach are engine records; the UI presents them.
