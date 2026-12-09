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

## Acceptance criteria

- [ ] Each direct channel shows its premium, standing, remaining capacity and gate status.
- [ ] A sale above the daily capacity is refused with the remaining amount shown.
- [ ] Packing labour is deducted from the receipt and visible before commitment.
- [ ] Standing changes from on-time, late and unfulfilled deliveries and is visible.
- [ ] Tomorrow's premium estimate reflects the standing change.
- [ ] A certification-locked channel explains the requirement and links to the fix.
- [ ] The player cannot enter a premium or price.
- [ ] The result appears in the journal and inbox and links to the order and receipt.

## Core dependencies (out of scope)

- Premium percentages, capacity limits, labour rates and standing deltas are engine and catalog calibration.
- Which channels exist and their certification requirements are catalog truth.
- Certification state comes from the certification system; the UI only gates on it.
