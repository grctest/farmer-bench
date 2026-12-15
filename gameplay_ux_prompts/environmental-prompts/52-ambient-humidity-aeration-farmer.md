# Ambient humidity aeration - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md`. Focus: the Guided Farm experience of using ambient air to move grain toward equilibrium moisture, and knowing when to spend dryer fuel.

## Player fantasy

It is the quiet post-harvest weeks, and the bin is alive. You want to feel like a careful grain keeper: watching the night air, running the fan when the air is drier than the grain, holding off when it is not, and only lighting the dryer when the weather refuses to cooperate. The moisture number is the heartbeat.

## Goals

- **Read the bin**: grain moisture, target moisture, ambient temperature and relative humidity, and whether the fan is running.
- **Understand equilibrium**: the moisture the grain would settle to in tonight's air, shown next to the current moisture, so the player sees whether aeration helps or hurts.
- **Aerate wisely**: fan hours cost money and move moisture toward equilibrium; the player can start, stop and schedule the fan.
- **Dry deliberately**: dryer batches burn fuel per batch and hit a target, with the fuel and heat risk previewed.
- **Avoid heat damage**: over-drying docks grade - the heat-damage share and its price effect are visible before the batch.
- **Settle honestly**: final moisture and damage appear in the delivered bushels and revenue on the ticket.
- **Learn the weather rhythm**: humid nights are bad for aeration; the week strip shows the good windows.

## Where it appears

- **Guided Farm:** the grain store desk with bin cards, the aeration window card, the dryer batch dialog, the settlement ticket and journal alerts.
- **Manual:** bin, aeration, drying and sell forms with entity pickers for bin and lot - brief.
- **AI cockpit:** the bin view with moisture, equilibrium, fan state, the calls made and the fuel and dockage deltas - brief.

## Core loop

1. **Notice** the bin's moisture against target and tonight's equilibrium.
2. **Choose** to run the fan, wait for drier air, or start a dryer batch.
3. **Confirm** with fan hours and cost, or fuel and heat risk, in view.
4. **See** the moisture move and the cost post, with the journal line.
5. **Plan** around the week's humidity: aerate the good nights, dry only when needed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a bin | Grain desk > Bin | - | Moisture, target, ambient temp/RH, equilibrium, fan state |
| Run the fan | Bin card > Aerate | Hours or auto | Moves moisture toward equilibrium; books fan cost |
| Schedule aeration | Aeration card > Window | Night, bin | Queues the fan; cancels if the air turns wet |
| Dry a batch | Bin card > Dry | Lot, target, batch | Burns fuel; previews heat damage and final moisture |
| Stop or hold | Bin card > Stop | - | Stops the fan or batch; keeps the state visible |
| Sell | Grain desk > Sell | Lot, buyer | Ticket with moisture, damage and dockage |
| Schedule the fan | Aeration card > Schedule | Night from the rated strip, bin picker | Queues the fan; a poor night is disabled with its reason |

- Aeration controls: fan hours are a bounded stepper (1-24 h, default 4) with the cost per hour shown as it changes; the bin is a picker (name, crop, moisture); the night picker lists the 7-day strip with each night's rating and disables poor nights with the reason.

## Screens and panels

- **Bin card:** a moisture dial with the target line, the equilibrium marker for tonight, temperature and humidity, fan state and hours run today.
- **Aeration window card:** the 7-day strip with each night rated (good / marginal / poor) by the air's drying potential, plus an uncertainty note on the forecast.
- **Dryer batch dialog:** current and target moisture, fuel per batch, expected heat-damage share and a price-impact estimate.
- **Settlement ticket:** delivered bushels, moisture, heat damage, dockage and net revenue, with every line attributable.
- **Alert:** "Humid night: the fan would add moisture. The next dry night is Thursday."
- **Empty state:** "No grain in store. Harvest fills the bins; the aeration card opens with the first lot."

## Feedback and consequences

- **Before commitment:** fan hours and cost, or fuel, final moisture and heat risk.
- **After commitment:** the moisture change, the fuel or power line and the journal entry.
- **Warnings:** humid air, a bin above safe moisture, over-drying risk, and a forecast that may change.
- **Never hide:** the fan cost, the fuel cost, the heat-damage estimate, or the difference between an estimate and the settled ticket.
- **In-card receipt:** the fan or dryer action ends on a receipt line inside the card - hours run, moisture before -> after, power or fuel cost, and the journal link - instead of a toast.
- **Deal visible before commitment:** the start button sits under a summary of hours, cost, equilibrium target and the moisture direction (down or up), so a humid night is visible before the fan starts.

## Progression and unlocks

- **New player:** one bin, the moisture dial and a single good aeration night.
- **Mid game:** the equilibrium comparison, scheduling and the dryer.
- **Later:** multiple bins and a season comparison of aeration versus drying costs.

## Failure and recovery

- "The fan is already running on this bin." -> shows the hours and the stop option.
- "That night is too humid: aeration would raise moisture." -> offers the next good window.
- "The dryer needs fuel and none is in store." -> links to the fuel purchase.
- "This lot is at target; drying further risks heat damage." -> the dialog states the trade-off.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Fan and dryer runs are work orders with an operator if needed; the queue shows what runs tonight.
- Auto-aeration can follow a moisture target, but the cost cap and the stop condition are visible and editable.

## Accessibility and comfort

- The moisture dial also reads as a number with units and a text status.
- Good, marginal and poor nights are icon + word, not colour alone.
- Fuel, power and money use tabular figures.
- Reduced motion: the dial snaps to the new value.
- Plain language for "equilibrium", "aeration" and "dockage" with tooltips.
- At 360 px the bin card keeps the moisture number, unit and status above the dial with no horizontal overflow; start, stop and the hour stepper are 44 px.
- Axe reports no serious or critical violations on the grain desk; the dial's accessible name is the moisture value with its unit, matching the visible number.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; air can dry or wet grain; heat dries fast but can damage.
- **Likely misconception:** "Running the fan always dries grain." If the air is more humid than the grain, the fan wets it - the equilibrium marker shows this directly.
- **First success:** comparing equilibrium with bin moisture and choosing a good night.
- **Teaching order:** moisture -> equilibrium -> fan window -> cost -> dryer -> heat damage -> settlement.
- **Safe practice:** practice mode with a small bin and a cheap fan run.

## Usability risks

- **The fan is run on a humid night** - prevention: the window rating and a warning before start; recovery: stop and show the moisture rise.
- **The moisture estimate is read as final** - prevention: label estimates and distinguish them from the settled ticket; recovery: the settlement reconciles.
- **Heat damage is discovered only at sale** - prevention: show the share in the dryer preview; recovery: stop the batch.
- **Trust risk:** a forecast that flips silently - prevention: show the band and the time the forecast was made.
- **The fan cost is assumed zero** - prevention: the fan cost line updates with the hour stepper; recovery: the receipt posts the actual power cost.
- **A scheduled night silently becomes a no-op** - prevention: a poor night is disabled with "air too humid - next good night Thursday"; recovery: the next good window is one click away.

## Emotional experience and pacing

- **Before:** quiet responsibility for a full bin.
- **During:** a patient, weather-watching rhythm with small satisfying decisions.
- **After:** either the calm of a bin at target or the sting of a dockage.
- **Peak and ending:** the peak is a dry night that brings the bin to target; the ending is the settlement ticket. Remove the feeling that the fan is free.

## Juice and feedback moments

- **Fan starts on a good night** (level 2): the airflow indicator turns and the equilibrium marker glows; reduced motion: static indicator; sound: a soft fan hum, opt-in.
- **Moisture reaches target** (level 3): the dial settles on target with a check; reduced motion: final number; sound: one gentle chime, opt-in.
- **Settlement ticket** (level 2): each dockage line posts in turn and the net settles; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should equilibrium be shown as a number, a marker, or both?
- How much forecast uncertainty is useful before the window rating feels mushy?
- Is the dryer a per-bin tool or a shared machine in this game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The bin card shows moisture, target, ambient temperature and humidity, and the equilibrium estimate.
- [ ] Aeration on a humid night is warned against, and the moisture effect is shown.
- [ ] The dryer previews fuel, final moisture and heat-damage risk.
- [ ] The settlement ticket attributes moisture and heat dockage.
- [ ] Forecast windows show uncertainty, and unpublished values show unavailable.
- [ ] No raw bin or lot id appears; bins and lots are pickers and the night is chosen from the rated 7-day strip.
- [ ] Fan hours are bounded and defaulted, and the cost updates before the fan starts.
- [ ] The equilibrium target and moisture direction are shown next to the current moisture before commitment.
- [ ] The fan and dryer end in an in-card receipt reconciling the estimate with the settled values.
- [ ] A test names the humid-night warning and asserts the fan start is not silent.

## Core dependencies (out of scope)

- Equilibrium moisture, aeration effect, drying fuel and heat damage are engine models; the UI displays them.
- Daily humidity and temperature come from engine weather; the UI never computes its own forecast.
- Settlement and dockage rules remain engine authority.
