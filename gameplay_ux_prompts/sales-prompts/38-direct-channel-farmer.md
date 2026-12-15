# Direct channels - gameplay UX prompt

> Adapted from `prompts/sales-prompts/38-direct-channel-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Sell face to face: stock the farm stand, pack CSA boxes, keep the food-hub buyer happy - and build a name that lets you charge a little more each season because people trust you.

## Goals

- Make direct channels feel personal: named customers, standing, and a premium that reflects your reliability.
- Cap daily sales honestly - a small channel can only take so much - and show what is left.
- Charge the real work: packing and delivery labour comes out of the premium, visibly.
- Gate channels behind certification with a clear reason and a path to unlock.
- Show standing rise and fall from real fulfilment, and feed it back into tomorrow's premium.

## Where it appears

- **Guided Farm:** the Market > Direct channels board (CSA, farm stand, food hub); a Channel card with standing and capacity; an order list; the packing action; the sale receipt.
- **Manual:** the direct sale form, the channel catalogue, the standing readout and the labour ledger.
- **AI cockpit:** the model's channel choice, capacity checks, standing changes and net per channel.

## Core loop

1. **Notice** the channel cards: headline premium, your standing, remaining capacity today and gate status.
2. **Choose** a channel and a quantity that fits the capacity.
3. **Pack** the order - labour is booked and shown.
4. **Deliver** on time; the receipt shows premium, labour and net.
5. **Grow standing** with on-time orders, or watch a missed order lower tomorrow's premium.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Sell direct | Channel card > Sell | Lot, quantity | Engine premium applied; capacity reduced |
| Pack order | Order list > Pack | Order | Labour cost booked; order ready |
| Deliver order | Order > Deliver | Truck or courier | On-time or late standing change |
| View standing | Channel card > Standing | - | Score, recent events and next premium estimate |
| Unlock channel | Locked channel > Requirements | - | Lists the certification or standing needed |

- The sell quantity is a bounded number (minimum 1 unit, maximum the lesser of the lot quantity and today's remaining capacity, default the smaller of the two) with a unit chip and quick picks; the channel and the lot are pickers showing name, remaining capacity and days to expiry, never an id.
- Packing labour is shown as minutes and cost beside the order, read-only, so the player never types a labour figure.

## Screens and panels

- **Channel board:** a card per channel with an illustration, premium range, standing badge, capacity meter and open/locked state.
- **Order list:** today's orders with customer name, items, due time and status.
- **Packing panel:** items, labour minutes, cost and a ready button.
- **Receipt:** gross, channel premium, labour, fees, net and standing change.
- **Standing drawer:** a history of on-time, late and unfulfilled events.
- **Empty state:** "No direct channels open. Grow a crop and check the Market."

## Feedback and consequences

- **Before commitment:** premium at current standing, capacity remaining, labour estimate and net.
- **After commitment:** receipt, standing change, capacity used and journal.
- **Warnings:** "You have 40 orders left today at this channel", "Late deliveries lower your premium", "This channel needs Organic certification".
- **Feedback loop made visible:** "On-time delivery: standing +2 -> tomorrow's premium +0.4%".
- **In-dialog receipt:** a direct sale or a packed order ends on a receipt stage inside the dialog - gross, premium, labour, fees, net, capacity used and standing change - with "Sell another" and "Done"; it does not vanish into a toast.
- **Deal visible before commitment:** the sale review shows unit price at current standing, quantity, capacity remaining, labour estimate and net in one block before Confirm; the premium shown is today's and is labelled "today's premium - standing changes it tomorrow".

## Progression and unlocks

- **New player:** the farm stand opens first with a small capacity and a simple order.
- **Mid game:** CSA subscriptions, the food hub, packing labour and the certification gate.
- **Later:** standing-scaled premiums, larger capacities and AI cockpit channel comparisons.

## Failure and recovery

- "This channel is at capacity for today." -> "Try another channel or wait for tomorrow".
- "You are not certified for this channel." -> "See certification requirements" linking to the certification flow.
- "An order was missed; standing fell." -> the order is marked unfulfilled and a recovery tip is shown.
- "Not enough labour to pack." -> "Hire a packer or reduce the order".

## Workers and automation

- Packing and delivery are chores; the crew panel shows packers, drivers and open orders.
- Automation can pack standard boxes, but the player sets priorities for limited labour.
- In AI mode the cockpit shows the channel comparison and the standing outcome.

## Accessibility and comfort

- Keyboard path: Market > Direct > channel > Sell/Pack > confirm.
- Standing badges use text and icons; capacity meters show numbers.
- Premiums show percentage and money with the base price.
- Order times are shown in words ("due in 2 h") as well as clock values.
- Reduced motion disables the market-stall animation.
- Keyboard path: the channel cards, order rows, quantity field and Pack/Deliver buttons are reachable by Tab in reading order; Escape closes the sale dialog with a discard guard and returns focus to the channel card.
- At 360 px the channel board is one column, the order list wraps its due-time and status under the customer name, there is no horizontal overflow, and every action target is at least 44 px.
- Axe is clean for serious/critical violations with the sale dialog open; the capacity meter's accessible name includes the numbers ("40 of 60 orders left today"), and each channel's button name matches its visible label ("Sell at farm stand").

## Player mental model and learnability

- **Prerequisites:** the student has a saleable lot and knows the Market lists buyers.
- **Likely misconception:** a direct channel is just a higher spot price. Capacity is limited, labour is charged, and standing decides tomorrow's premium.
- **First success:** sell one farm-stand order within capacity, pack it, deliver on time and see the standing bump on the receipt.
- **Teaching order:** channel card, capacity, packing labour, on-time delivery, standing and tomorrow's premium, certification gates.
- **Safe practice:** the farm stand opens first with small capacity and one simple order; an over-capacity sale is refused with the remaining amount shown.

## Usability risks

- **Selling above the daily capacity** - prevention: the capacity meter shows remaining orders; recovery: the refusal shows the remaining amount and suggests another channel or tomorrow.
- **Ignoring packing labour in the premium** - prevention: labour estimate is in the pre-commit preview; recovery: the receipt itemizes premium minus labour.
- **Missing an order and losing standing** - prevention: order due times are shown in words ("due in 2 h"); recovery: the order is marked unfulfilled with a recovery tip.
- **Entering a channel without certification** - prevention: the locked card lists the requirement; recovery: a link to the certification flow.
- **The premium read as guaranteed tomorrow** - prevention: the receipt labels it "today's premium; standing changes it tomorrow"; recovery: the standing drawer shows the new estimate and the events behind it.
- **A zero remaining capacity read as a broken channel** - prevention: the meter says "0 of 60 left today - resets tomorrow" rather than an empty bar; recovery: another channel or the next day is offered.
- **A quantity clamped silently to capacity** - prevention: the field's maximum is capacity and an over-entry shows the remaining amount; recovery: the quick pick for "all remaining" fills the legal maximum.
- **Packing without a visible labour cost** - prevention: labour minutes and cost sit beside the order before Pack; recovery: the receipt itemizes them so the premium cannot look free.

## Emotional experience and pacing

- **Before:** neighborly pride - this is selling to people who know you.
- **During:** a busy packing rhythm with mild time pressure.
- **After:** satisfaction when customers return and the premium rises; a fair sting after a missed order.
- **Peak and ending:** delivering a big order on time is the peak; the standing drawer is the ending. Remove abstraction: customers have names.

## Juice and feedback moments

- **Order packed** (level 2): items check off and the box closes as labour minutes book; reduced motion: checklist only; sound: a box tap, opt-in.
- **On-time delivery** (level 3): standing rises and tomorrow's premium ticks up on the receipt; reduced motion: number change; sound: none.
- **Capacity meter** (level 1): the meter drains with each sale; reduced motion: numeric update; sound: none.
- **Locked channel** (level 1): the card shows the gate with a requirements link; reduced motion: same; sound: none.

## Open questions

- Do named customers make standing feel personal enough to change behavior?
- Is a missed order better taught by accident or by a scripted late delivery?
- Does packing labour need to be felt as effort, or is the receipt line enough?

## Acceptance criteria

- [ ] Each direct channel shows its premium, standing, remaining capacity and gate status.
- [ ] A sale above the daily capacity is refused with the remaining amount shown.
- [ ] Packing labour is deducted from the receipt and visible before commitment.
- [ ] Standing changes from on-time, late and unfulfilled deliveries and is visible.
- [ ] Tomorrow's premium estimate reflects the standing change.
- [ ] A certification-locked channel explains the requirement and links to the fix.
- [ ] The player cannot enter a premium or price.
- [ ] The result appears in the journal and inbox and links to the order and receipt.
- [ ] No raw tool name, JSON or channel id appears on the channel board, order list or receipt; channels are named and customers are shown by name.
- [ ] The quantity field is bounded by the lot and today's remaining capacity, unit-labelled and defaulted, and an over-entry names the remaining amount.
- [ ] The sale review shows premium at current standing, capacity remaining, labour and net before Confirm.
- [ ] The sale ends in an in-dialog receipt that reconciles gross, premium, labour, fees and net, and the capacity meter updates in place.
- [ ] The premium is labelled as today's, with the standing effect stated as tomorrow's estimate.
- [ ] A test names the capacity clamp: a sale above remaining capacity is refused or clamped to it, never accepted.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration.
- Which channels exist and their certification requirements are catalog truth.
- Certification state comes from the certification system; the UI only gates on it.
