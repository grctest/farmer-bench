# Feedlot finishing farmer (bought-in feeders only) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/103-feedlot-finishing-farmer.md`. Focus: the Guided Farm experience of a finishing enterprise that buys feeders, converts feed to gain and sells at weight - no breeding, no calving.

## Player fantasy

You buy cattle, not raise them. Your skill is the pen: a good ration, a clean bunk, a close eye on a lame steer, and the discipline to sell at the right weight instead of feeding past the margin. You want to feel a feedlot as a business with a heartbeat - the truck arrives, the scale moves, the feed bill climbs, and every day of gain has a price. The fantasy is turning bought weight into more weight, efficiently, and knowing exactly when to stop.

## Goals

- **Buy well**: see feeder class, weight, age, health and price before committing, and know the pen they will land in.
- **House safely**: capacity, bunk space, water and arrival standstill are visible before the truck unloads.
- **Feed for gain**: build a complete ration, watch intake, heat and bunk space, and avoid a costly switch.
- **Watch the pen**: lame, sick, off-feed or crowded animals show up early with a reason and an action.
- **Sell at weight**: read the liveweight, the grade, the fees and the gate (withdrawal, certificate, standstill) on one ticket.
- **Repeat the batch**: close a pen, reconcile the gain and the margin, and start the next batch from what you learned.

## Where it appears

- **Guided Farm:** a Cattle card and a Feedlot screen with Pens, Feed, Health, Sell and History tabs; a pen card with head, average weight, days on feed and gain; suggestion cards ("Pen 3 is ready to sell - 612 kg average"); journal lines and inbox results.
- **Manual:** the livestock tool group (buy, manage, ration, health, sale) with pen and animal pickers - brief here.
- **AI cockpit:** a pen view of calls, state deltas, sale-gate rejections and their codes - brief here.

## Core loop

1. **Notice** the pen card: head, weight, gain, feed intake, bunk score, health flags, days to target.
2. **Choose** one action: buy, feed, treat, re-pen, sell.
3. **Confirm** after a preview that names cost, expected gain and the sale gate.
4. **See** the result: a journal line, an updated pen card, the scale and the cash.
5. **Plan** the next weigh or the sale date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy feeders | Shop > Animals or Feedlot > Pens > Add | Class, head, weight, pen | Debits the price and places feeders with a purchase age and opening weight |
| Assign pen | Feedlot > Pens | Pen, head | Sets capacity and bunk; overcrowding lowers intake |
| Set ration | Feedlot > Feed | Components, kg, phase, transition days | Draws real lots; an incomplete mix is rejected with the missing component |
| Feed | Feedlot > Feed > Deliver | Ration, kg | Feeds the pen; bunk space and heat adjust what is actually eaten |
| Treat / vet | Feedlot > Health | Animal, treatment, vet | Posts cost and starts withdrawal |
| Weigh | Feedlot > Pens > Weigh | Pen | Updates average weight from the engine's reading |
| Sell | Feedlot > Sell | Head, outlet, weight | Posts one quote after the sale gate; refusal states the reason |

- **Ration and sale controls:** ration components are pickers from the lots on hand with kg fields bounded to what is available, the phase is a select defaulting to the pen's current phase, and transition days default to the minimum; the sale is a stepper bounded to the head in the pen with liveweight from the last weigh, the grade a select, and no animal id is ever typed - a held animal is chosen from the gate list.

## Screens and panels

- **Pen header:** head, average weight, days on feed, daily gain, feed conversion, bunk score, health flags, withdrawal chip, target weight.
- **Pens:** a grid of pen cards with capacity bars, weight and a readiness badge that does not rely on color; clicking opens the pen passport with arrival date, purchase weight, treatments and gain history.
- **Feed:** ration builder with the four components, adequacy, intake, heat index and a switch dialog that states the transition penalty in days and expected gain.
- **Health:** arrivals, lame and sick lists, treatment log, withdrawal countdown, vet call.
- **Sell:** a target-weight gauge, the live quote, the grade and fees, the gate checklist (withdrawal, movement certificate, standstill) and a confirm dialog.
- **Empty state:** "No cattle on feed. The Shop sells feeders; a pen with a full bunk and water is ready for the first batch."

## Feedback and consequences

- **Before commitment:** purchase price and opening weight, pen capacity and bunk space, ration cost and expected gain, treatment cost and withdrawal, sale quote with grade and fees, gate status.
- **After commitment:** journal in plain language ("480 head placed in Pen 2; average 380 kg; 14-day ration transition"), inbox with a link to the pen, cash and inventory deltas.
- **Warnings:** bunk short, heat stress, lameness, respiratory signs, withdrawal active, pen near capacity, target weight reached.
- **Never hide:** a withdrawal or standstill that blocks sale, the difference between liveweight and carcass weight, or the fact that a ration change costs gain before it pays.

- **Deal before commitment:** the sale dialog puts head, liveweight, dressing percentage, grade, fees, each gate item and the net before and after on one block; the confirm button names the deal ("Sell 120 head at 612 kg live") instead of a generic "Confirm".
- **In-dialog receipt:** the close-out receipt stays in the dialog - head sold, kg, grade, gross, fees, net, feed cost and margin per head - with "Start the next batch" and a link to the pen history.

## Progression and unlocks

- **New player:** "Buy your first feeders" -> "Mix a complete ration" -> "Sell your first pen".
- **Mid game:** multiple pens, phase rations, health monitoring, target-weight selling.
- **Later:** grid pricing, risk management, custom feeding for another owner.
- **Rhythm:** buy -> receive -> step-up rations -> finish -> sell -> close the pen. Each batch is a full story in 120-180 days.

## Failure and recovery

- "The ration is incomplete: mineral mix is missing." -> Add the missing component.
- "Pen 4 is over capacity. Intake and condition will fall." -> Re-pen or sell.
- "This animal is under a 10-day withdrawal and cannot be sold." -> View countdown.
- "The sale is refused: no movement certificate." -> Request certificate.
- "The pen is not at target weight. Selling now locks a lower margin." -> the quote shows both the current and target-weight net so the choice is honest.
- "A calving event was recorded in a finishing pen." -> an anomaly card with the pen, the animal id and the engine's reason; the event is never hidden and the batch recap counts it.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Feeding, pen riding, health checks and weighing are work orders; the crew panel shows who is assigned and what is skipped.
- The feed truck and the scale are machines with condition and last run; a manual alternative is always available.
- The plan queue stages "receive, step-up, finish, sell" per pen.

## Accessibility and comfort

- Full keyboard path: map -> Feedlot -> pen -> dialog -> confirm; focus trapped and restored.
- No color-only health or readiness: each flag has an icon and a word.
- Units everywhere: "480 head", "612 kg", "kg/day", "FCR 6.2", "$/cwt".
- The weight curve and gain chart have text summaries and table toggles.
- Reduced motion removes the scale count-up; the settled weight is shown at once.
- 8th-grade copy; FCR, bunk, step-up, grid and carcass yield are explained on first use.

- At 360 px the pen passport and the sale dialog collapse to one column with no horizontal overflow; the gate checklist scrolls in place, and steppers, gate rows and the confirm button are 44 px targets.
- Axe reports no serious or critical violations with the Pens grid and the sale dialog open; the capacity bar and the weight gauge carry a text value, and button names match their visible labels ("Sell pen", not "Submit").

## Player mental model and learnability

- **Prerequisites:** cattle gain weight from feed; a ration needs more than one ingredient; a sick or stressed animal gains less; sale weight and price decide the margin.
- **Likely misconception:** more feed always means more profit, and a feeder is a cow that can calve. The feed tab shows the gain response flattening, and the pen card states "finishing enterprise - no breeding" with no breeding verb.
- **First success:** receiving a pen, feeding a complete ration and seeing the average weight climb.
- **Teaching order:** buy -> receive -> ration -> feed -> weigh -> health -> sell -> close the batch.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed and cancelled; a ration switch is warned before it is confirmed.

## Usability risks

- **A ration switch is made without seeing the cost** - prevention: the switch dialog shows the transition days and the expected gain dip; recovery: the pen history marks the switch and the recovery.
- **Liveweight is read as sale weight** - prevention: the sell card shows liveweight, dressing percentage and carcass weight as separate lines; recovery: the ticket itemizes them.
- **A pen is sold while one animal is under withdrawal** - prevention: the gate lists every animal with a hold and blocks the whole pen; recovery: the list links to the treated animals and the days remaining.
- **Trust risk - the average weight looks precise with few animals weighed** - prevention: the pen card shows the sample size and labels the average as an estimate until the pen is weighed; recovery: weigh the pen.
- **A calving event in a finishing pen is silently absorbed** - prevention: the pen card and recap surface it with its cause; recovery: support link and the batch ledger line.

- **The sale button is disabled with no visible reason** - prevention: it reads "held: withdrawal 4 days" or "no movement certificate" and links to the gate row; recovery: the pen passport keeps the hold list after the dialog closes.
- **A bunk, gain or weight reading that was never measured shows as zero** - prevention: "not measured - last weighed day 12" instead of 0 kg or 0% bunk; recovery: the card offers a weigh or a bunk check as the next action.

## Emotional experience and pacing

- **Before:** the optimism of a truck full of feeders and a full bunk.
- **During:** steady attention - heat, lameness, the feed bill - with a spike when a pen hits target.
- **After:** satisfaction at a clean close-out; a knot when a pen loses money.
- **Peak and ending:** the first pen sold at target is the peak; the batch close-out is the ending, showing gain, feed cost and margin per head. Remove the feeling of grinding: the pen cycle should teach one new thing each batch.

## Juice and feedback moments

- **Truck arrival** (level 2): the pen card fills with head and average weight; reduced motion: final numbers; sound: a low truck rumble, opt-in.
- **Weigh day** (level 2): the scale settles on the average and the gain chip updates; reduced motion: final weight; sound: a soft scale tick, opt-in.
- **Pen sold** (level 3): the ticket and the pen close-out recap appear together; reduced motion: static recap; sound: a short auction gavel, opt-in.
- **Health flag** (level 2): a calm amber card with the animal, the sign and the action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player sell pens or individual animals first, and which better teaches the weight-price tradeoff?
- How much of grid pricing belongs in the first season?
- Is the finishing enterprise interesting without breeding, or does it need a second pen type or a custom-feeding contract to stay varied?
- How should a finishing herd behave if the engine allows a breeding action - block it, warn it, or let it happen and teach from the consequence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A purchased feeder shows its age, opening weight and pen before the truck arrives.
- [ ] An incomplete ration is rejected with the missing component named.
- [ ] A ration switch shows the transition days and expected gain dip before confirmation.
- [ ] The sale gate checks withdrawal, movement certificate and standstill, and names each hold.
- [ ] Liveweight, dressing percentage and carcass weight are separate on the ticket.
- [ ] A calving event in a finishing pen is surfaced as an anomaly, never hidden.
- [ ] A second batch can be started and its invariants and NAV hold.

- [ ] No tool name, JSON or raw animal id on the pen card, the ration builder or the sale dialog; a treated animal reads "Ear tag 4121 - lame" from a picker.
- [ ] Every number is bounded and unit-labelled: head within pen capacity, kg/head/day within the ration band, kg, $/cwt and days, with the current phase defaulted.
- [ ] The deal is visible before commitment: ration cost and expected gain dip, or head, grade, fees, gate and net, before confirming.
- [ ] The sale ends in an in-dialog receipt and the pen close-out, and every tool uses one shell.
- [ ] 360 px has no horizontal overflow and axe is serious/critical clean on the Feedlot tabs and their dialogs; a test names that an incomplete ration cannot reach Review.

## Core dependencies (out of scope)

- Feed conversion at weight, daily gain ceiling, purchase weight and ration evaluation are engine models; the UI displays their outputs.
- Feeder, fed-cattle and carcass prices and grid rules are catalog/engine truth.
- The sale gate, movement certificates and standstills are engine rules; the UI surfaces the reason and the next valid action.
- If the engine cannot produce a pen-level margin, the close-out shows an honest unavailable line instead of a UI estimate.
