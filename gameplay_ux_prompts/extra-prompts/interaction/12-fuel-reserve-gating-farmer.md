# Fuel that actually gates and costs - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/12-fuel-reserve-gating-farmer.md`. Focus: fuel burn, the tank reserve and delivery costs must gate field work and post to the ledger, not be display-only numbers.

## Player fantasy

Diesel is the farm's blood, and you want to feel that: the tank draining as the crew works, the price you locked in at delivery, the moment a job pauses because a machine is dry. You want to make real choices - buy in bulk or small, refuel before or after - and see them move the season's cash. You never want fuel to be a decoration.

## Goals

- **Burn is physical:** each operation draws litres from a real tank, and the draw shows on the machine.
- **Reserve is respected:** the tank reserve is a floor that gating and refuelling actually use, or the UI says it is not enforced.
- **Dry tanks gate work:** a work order does not silently run on an empty tank; it pauses with a refuel action.
- **Delivery is priced:** a refuel order is quoted with delivery cost, posted to the ledger, and lands on the right day and tank.
- **Costs reconcile:** the fuel cost posted by the scheduler matches litres burned times the delivered price.
- **Bulk economics are learnable:** the player can compare a small buy with a bulk buy and see the discount and the cash effect.

## Where it appears

- **Guided Farm:** the **Fuel** card on the Machinery desk (yard tank, machine tanks, burn forecast, delivered price), the work-order pause card, the ledger strip, and the journal.
- **Manual:** `refuel`, `get_machinery_status`, `get_inventory`, `get_work_order_resume`, `end_phase` forms.
- **AI cockpit:** each fuel call with litres before/after, the price used, the posting and the gating outcome.

## Core loop

1. **Notice** the Fuel card: "Yard tank 420 L - diesel $1.35/L delivered - today's burn forecast 90 L".
2. **Choose** a refuel quantity; the quote shows product, delivery fee and bulk tier.
3. **Confirm** and see the order scheduled, the cost posted and the litres land.
4. **See** a work order pause when a machine hits the reserve, with a refuel chip.
5. **Plan** the next buy by comparing burn forecast with tank level and the bulk tier threshold.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read fuel state | Fuel card | - | Yard tank, machine tanks, reserve, forecast |
| Quote a refuel | Fuel card > Refuel | Litres | Product + delivery cost, bulk tier |
| Order fuel | Refuel dialog > Confirm | Litres, day | Delivery scheduled, cost posted |
| Inspect burn | Machine row | Operation | Litres per operation, tank after |
| Resume a paused order | Pause card | Order | Refuel action or resume when gated |
| End a phase | Season controls | - | Burn applied to tanks |

- Litres is a bounded number: minimum 1, maximum the yard tank's free capacity, step 1 L, defaulting to filling the tank to its usual level, with a "L" unit and the tier boundary printed under the field ("1000 L for 5%").
- The refuel dialog is the only input surface - product is fixed by the tank, the delivery day is read-only from the schedule, and the tier ladder is a radio group (a picker for a known set), so no tank or lot id is ever typed.

## Screens and panels

- **Fuel card:** yard tank gauge with capacity, machine tank list, reserve line drawn on each gauge, burn forecast for the day, and the current delivered price per litre with its tier.
- **Refuel dialog:** litres slider with a field for exact amount, tier ladder (2% at 500 L, 5% at 1000 L) with the current selection highlighted, delivery fee, total, and the day the fuel arrives.
- **Pause card:** the order, the machine, "tank at reserve - 5 L", the refuel action and the resume note.
- **Cost reconciliation strip:** litres burned, price used, posted cost, and a match tick or mismatch warning.
- **Empty state:** "No fuel in stock. Refuel to keep machines working."

## Feedback and consequences

- **Before commitment:** exact litres, delivered price, bulk tier and total; a note when the amount is just under a tier.
- **After commitment:** receipt "Ordered 600 L at $1.33/L delivered - $798 posted", and the delivery day.
- **Burn:** after each phase, the machine tank drops by the litres burned and the ledger shows the expense tied to those litres.
- **Gating:** "Held: out of fuel. Refuel this machine or wait for a delivery on day 52." with the action.
- **Never hide:** a backordered delivery, the reserve floor, or a contamination stamp on a fuel lot.

- **In-dialog receipt:** the refuel dialog ends on a receipt - litres ordered, delivered price per litre, delivery fee, total posted, delivery day and tank - with "Order more" / "Done"; a paused order resumes with a receipt line showing the litres drawn and the tank after.
- **The deal is visible before commitment:** the review step shows litres, price per litre, tier and saving, delivery fee, total, cash after and the delivery day, so a bulk buy is compared with a small one on the same screen before confirming.

## Progression and unlocks

- **New player:** one machine, one tank, the simple "machines need diesel" lesson.
- **Early:** the first dry-tank pause and refuel.
- **Mid:** bulk tiers and delivery timing.
- **Later:** managing a fleet's burn across a busy week and comparing a bulk-buy season with a spot-buy season.
- The tier ladder and reserve line appear when the student first asks about price or a pause.

## Failure and recovery

- "Out of fuel: this machine is paused, not cancelled. Refuel to resume." -> the refuel chip and the yard tank level.
- "No diesel in the yard tank. Order a delivery; it arrives on day 52." -> a delivery order with the ETA.
- "This fuel lot is contaminated - burn is higher." -> the lot stamp and a cleanout or replace action.
- "The tank dropped below reserve and a leak was settled." -> the journal entry, the cleanup cost and the restored litres.

## Workers and automation

- The crew panel shows which operations are paused for fuel and which hands are idle as a result.
- Refuelling is an owner or worker task; if a hand is assigned, the pause card names them.
- Automation rules that consume fuel (irrigation, drying) are listed on the Fuel card with their estimated draw, so the forecast includes them or says it does not.

## Accessibility and comfort

- Gauges always print the litres, and the reserve is a labelled line, not just a shade.
- Prices carry a currency and a per-litre unit; tier savings are shown as both percent and dollars.
- Fuel level is never color-only: the gauge has a numeric readout and a word (Full, Low, Reserve, Empty).
- Keyboard: the litres field accepts typed values, and the tier ladder is a radio group with the current tier announced.
- Reduced motion: gauges snap; no sloshing animation.
- Plain copy: the reserve is explained as "the safety floor you shouldn't burn past".

- Keyboard path: the litres field is first focus, the tier ladder is arrow-navigable radios, the quote updates as typed, and Escape closes with focus returning to the refuel chip.
- 360 px: the gauge list and tier ladder stack in one column with no horizontal overflow; the stepper buttons and tier radios are 44 px; axe is clean for serious/critical issues with the refuel dialog open; the gauge's accessible name includes the same litres and word ("420 L, Low") a sighted player reads.

## Player mental model and learnability

- **Prerequisites:** the student knows machines need fuel and fuel costs money.
- **Likely misconception:** fuel is a display stat. The tank draining on the machine row and the pause card must show it as a physical input.
- **First success:** ordering fuel, watching it land, and a paused order resuming.
- **Teaching order:** tank -> burn -> reserve -> pause and refuel -> delivery price and bulk tier.
- **Safe practice:** Practice mode where a dry tank pauses a cheap order with no other consequence.

## Usability risks

- **A work order runs on an empty tank** - prevention: the pause card and gating check before dispatch; recovery: a refuel action and the order's preserved position.
- **The reserve is a dead number** - prevention: it is drawn on the gauge and explained; if the engine does not enforce it, the UI must label it as a recommended floor, not a rule.
- **Cost does not match litres** - prevention: the reconciliation strip with the price used; recovery: open the ledger line and the delivery receipt.
- **Trust risk: the quote at order time differs from the charged amount** - prevention: the receipt cites the same quote; recovery: a compare view showing quote vs posting.

- **An empty tank reads as zero litres available without a reason** - prevention: the gauge says "Empty" and the pause card names the delivery ETA, never a bare 0; recovery: the refuel action and the scheduled delivery.
- **The reserve line looks enforced when the engine only recommends it** - prevention: the gauge labels the reserve as a rule or a recommended floor depending on what the engine enforces; recovery: an explanation in the Fuel card's help and no gating claim the engine does not make.

## Emotional experience and pacing

- **Before:** a little worry about the price and the tank.
- **During:** the satisfying rhythm of buying well and keeping the crew moving.
- **After:** control - you know what fuel cost and why.
- **Peak and ending:** the peak is a well-timed bulk delivery that keeps the harvest running; the ending is a season fuel recap showing litres, price and spend. Remove the feeling of being nickelled by invisible costs.

## Juice and feedback moments

- **Refuel lands** (level 2): the yard tank fills to its new level with the litres counted in words; reduced motion: instant fill; sound: liquid pour, opt-in.
- **Dry-tank pause** (level 1): the machine row shows a reserve marker and a refuel chip; reduced motion: static; sound: none.
- **Bulk tier crossed** (level 2): the ladder highlights the new tier and the total updates with the saving; reduced motion: static highlight; sound: soft click, opt-in.

## Open questions

- Should the reserve be a hard gate or a soft warning the player can override?
- Is the tier ladder best shown as a slider or as three explicit buy options?
- How much price volatility should the player see ahead of delivery to make bulk buying a real decision?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A work order does not dispatch on an empty tank; it pauses with a refuel action and resumes after fuel.
- [ ] Each operation's tank draw matches the litres reported, and the machine row shows the tank after.
- [ ] A refuel order posts its quoted delivered cost and lands the litres on the stated day and tank.
- [ ] The scheduler's posted fuel cost reconciles with litres burned and the delivered price, or the mismatch is shown.
- [ ] The reserve is either enforced by gating or clearly labelled as a recommended floor.
- [ ] The litres input is bounded by the tank's free capacity, unit-labelled and defaulted; the tier is a radio group and the delivery day is read-only.
- [ ] The review shows litres, price, tier saving, delivery fee, total, cash after and delivery day; the receipt stage appears in-dialog after ordering.
- [ ] At 360 px the dialog stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues with it open.
- [ ] A test names the gate: a dry tank pauses the order instead of dispatching it, and it resumes only after litres land.

## Core dependencies (out of scope)

- Burn rates, tank capacities, the reserve constant, delivery pricing and bulk tiers are engine-owned; the UI displays them.
- Fuel gating in dispatch and fuel-cost posting are engine behaviours; the UI mirrors the outcome.
- Ledger postings for fuel, leaks and cleanout are the engine's authority; receipts cite them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
