# Flower culls, compost and waste - gameplay UX prompt

> Adapted from `prompts/sales-prompts/60-flower-cull-compost-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Keep a clean, honest flower farm: the beautiful bunches go to market, the cull stems go to the compost pile or the waste bin - never to a buyer or the food bank - and the farm turns its own green waste into next year's soil instead of paying disposal fees.

## Goals

- Make the cull boundary obvious: a cull lot is visually and textually marked as unsellable, with the compost and waste routes offered instead of a sale.
- Make composting rewarding: flower cull material can feed a compost windrow, and finished compost returns to fields as nutrients.
- Make waste real: leaving cull material unmanaged costs money or standing, and the cost is shown before it happens.
- Protect the donation outlet: unsound flowers cannot be donated for credit, and the blocked donation explains itself.
- Teach the player that "trash" has a routing decision with economic and stewardship consequences.

## Where it appears

- **Guided Farm:** a "Cull & Compost" card on the farmstead map, a Cull Tray screen after each harvest, and journal entries when a waste duty is charged.
- **Manual:** More Tools > Environment (compost, waste) and More Tools > Community (donation), plus Holdings for cull and compost lots.
- **AI cockpit:** a disposal job view showing the routing decisions, the compost feedstock debit, and any blocked sale or donation.

## Core loop

1. **Notice** the Cull Tray: cull bunches from today's cut, current compost pile status and any waste duty due.
2. **Choose** a route for each lot: compost windrow, waste disposal, or keep for inspection.
3. **Confirm** with a preview of the disposal cost, the compost feedstock added and the finished-compost estimate.
4. **See** the journal entry, the updated windrow and the waste ledger.
5. **Use** the finished compost on a field or plan the next cut.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect grade | Cull Tray > lot | Lot | Shows grade, reasons and whether any portion is sound |
| Route to compost | Cull Tray > "Compost" | Lot, windrow | Debits the feedstock, adds to the windrow, starts the turn/cure clock |
| Dispose to waste | Cull Tray > "Dispose" | Lot, waste stream | Posts the disposal cost or duty, clears the lot |
| Donate sound surplus | Community > Food bank | Lot, quantity | Gifts only sound, safe lots; cull and unsound lots are blocked |
| Turn compost | Compost card > "Turn" | Windrow, work order | Advances the pile toward finished compost |
| Apply compost | Field action or Holdings > Compost | Field, amount | Adds nutrients through the normal soil path |
| View waste duties | Waste ledger | - | Lists accrued and upcoming charges with reasons |

- **Lot picker:** cull lots are chosen from the Cull Tray rows by crop, bunches and grade badge, never by a lot id; the windrow is a select with its feedstock and cure state on each option.
- **Route buttons:** "Compost" and "Dispose" are buttons on each row, each naming its consequence ("Compost - free" / "Dispose - $18"), and the donation quantity is a bounded field capped at the sound surplus.
- **Bounded numbers:** the compost feedstock added and the finished-compost estimate are read-only engine figures with tonnes units, and the waste-duty amount is shown with its due day before it is charged.

## Screens and panels

- **Cull Tray:** one row per cull lot with crop, bunches, grade badge, reason chips (damage, disease, zero vase life) and route buttons.
- **Compost windrow card:** feedstock tonnes, turn count, cure days remaining, expected finished compost and a progress bar with stage labels.
- **Waste ledger:** each duty line with amount, reason and due day, plus the standing hit if it goes unpaid.
- **Donation dialog:** eligible lots only, with a quiet note "Cull and unsound flowers cannot be donated" beside the disabled rows.
- **Sale attempt result:** a clear block card - "This is a cull lot. Market buyers won't take it." - with "Compost" and "Dispose" buttons.
- **Empty state:** "No cull material today. Keep it that way - healthy stands produce less waste."

## Feedback and consequences

- **Before commitment:** disposal cost, compost feedstock amount, expected finished compost, and the waste-duty cost if the material is left.
- **After commitment:** journal line ("Composted 42 cull bunches - windrow at 2 turns, 18 cure days left"), updated holdings and the ledger entry.
- **Warnings:** "This cull material will start accruing a waste duty tomorrow", "The food bank cannot accept unsound flowers", "Compost pile is full - apply some before adding more".
- **Never hide:** that no cash is paid for cull flowers, that the food bank cannot take them, and what leaving them costs.
- **In-dialog receipt:** routing ends in place - the seal, feedstock added or disposal cost as lines, the windrow state and the duty after - with "Route another lot", instead of the tray silently updating.
- **Deal visible before commitment:** before disposing or donating, the dialog shows the cost (or the standing hit if unpaid), the feedstock gained by composting instead and the windrow capacity, so the routing trade is legible.

## Progression and unlocks

- **New player:** the first cull appears with a simple choice between compost and waste; composting unlocks once a compost site exists.
- **Mid game:** the waste duty ledger and donation outlet unlock as the town opens up.
- **Later:** compost quality tiers and a second windrow; the AI cockpit adds a stewardship summary.

## Failure and recovery

- "This lot is cull grade and cannot be sold. Compost or dispose of it instead." -> buttons for both routes.
- "The food bank cannot accept unsound flowers. Sound surplus can be donated." -> button "See eligible lots".
- "The compost pile is at capacity." -> button "Apply compost to a field".
- "The waste duty is due in 2 days. Unpaid duties cost standing." -> button "Pay now".
- A rejected sale or donation never posts cash or standing and remains in the journal with its reason.

## Workers and automation

- Turning and hauling compost are work orders assignable to crew; the crew panel shows what is skipped when nobody is free.
- A compost monitor can remind the player when a turn is due; it never applies compost automatically.
- AI mode: the cockpit shows which lots the model routed where and any attempted sale or donation that was refused.

## Accessibility and comfort

- Keyboard path from Cull Tray -> lot -> route button -> confirm, with focus management and no drag-only interactions.
- Grade and route states use icons and text, not color alone.
- Compost progress is announced as text ("2 of 4 turns, 18 of 30 cure days").
- The waste ledger is a proper table with column headers and row summaries.
- Plain-language copy: "cull" is explained as "flowers too damaged or old to sell".
- Keyboard: the Cull Tray rows, route buttons, windrow turn action and donation dialog are reachable in order; Escape closes the route dialog and returns focus to the lot row.
- At 360 px the Cull Tray rows and the waste ledger stack with labelled values and no horizontal overflow; route buttons keep 44 px targets and the compost progress keeps its text ("2 of 4 turns, 18 of 30 cure days").

## Player mental model and learnability

- **Prerequisites:** the student knows a harvest produces lots and that some flowers are too damaged to sell.
- **Likely misconception:** cull flowers can go to the food bank or the market. They cannot, so cull lots must be marked unsellable and both blocked paths must explain themselves.
- **First success:** route the first cull lot to the compost windrow and see the feedstock added and the finished-compost estimate rise.
- **Teaching order:** read the cull tray, inspect a lot's grade reasons, compost one, then meet the waste-duty ledger.
- **Safe practice:** the first cull is small and the compost route is free, so the disposal cost is understood before it is charged.

## Usability risks

- **Leaving cull material unmanaged until a waste duty accrues** - prevention: the cull tray shows the duty that starts tomorrow; recovery: "Dispose" posts the cost with the reason, and the ledger keeps the line.
- **Trying to donate unsound flowers** - prevention: donation rows are disabled with "Cull and unsound flowers cannot be donated"; recovery: "See eligible lots" filters to sound surplus.
- **Filling the compost pile** - prevention: the windrow card shows capacity and cure days; recovery: "Apply compost to a field" frees space.
- **Expecting cash from cull flowers** - prevention: no sale tool is offered on a cull lot; recovery: the refused sale names the block and offers compost or waste.
- **A disabled donation row with no visible reason** - prevention: "Cull and unsound flowers cannot be donated" is written beside each disabled row, not only in a tooltip; recovery: "See eligible lots" filters to the sound surplus.
- **A pending waste duty read as zero until charged** - prevention: the ledger shows the amount and due day from the moment it accrues, marked "not yet charged"; recovery: "Pay now" settles it and the standing hit is cancelled.
- **The finished-compost estimate read as promised nutrients** - prevention: the windrow labels it "expected compost - estimate" with cure days left; recovery: the applied-compost result shows the actual nutrient gain on the field.

## Emotional experience and pacing

- **Before:** mild distaste - waste feels like failure.
- **During:** a useful routing decision that turns trash into feedstock.
- **After:** quiet stewardship satisfaction, or a small pang at a waste-duty charge.
- **Peak and ending:** the cull tray emptying into the windrow is the peak; the finished compost going onto a field is the ending. Remove shame from the cull itself.

## Juice and feedback moments

- **Route to compost** (level 2): the cull bunches shrink and the windrow bar grows with the feedstock tonnes; reduced motion: instant numbers; sound: soft rustle, opt-in.
- **Finished compost applied** (level 3): the field nutrient bars rise while the windrow empties; reduced motion: final bars; sound: none.
- **Waste duty posted** (level 1): the ledger line appears in amber with the amount and reason; reduced motion: same; sound: none.
- **Donation blocked** (level 1): the disabled row shows the reason beside it; reduced motion: same; sound: none.

## Open questions

- Is composting motivating enough on its own, or does it need a visible field-nutrient payoff?
- Should cull material ever be sellable to a specialty buyer, or is the no-sale rule the lesson?
- How harsh should the waste duty be before students simply pile waste out of sight?

## Acceptance criteria

- [ ] A student can route cull flowers to compost or waste without reading JSON or a tool name.
- [ ] No sale tool offers cash for a cull flower lot, and an attempted sale is visibly refused.
- [ ] Unsound flowers cannot be donated, and the block explains why.
- [ ] Compost feedstock is debited from the cull lot and finished compost is bounded and visible.
- [ ] An unmanaged cull lot shows its pending waste cost before it is charged.
- [ ] Disposal and donation results appear in the journal/inbox and can be inspected.
- [ ] A failed route or blocked donation leaves cash, inventory and standing unchanged.
- [ ] No lot id, windrow id or tool name appears on the Cull Tray, donation dialog or waste ledger; lots and windrows are picked from named lists.
- [ ] The disposal cost and the composting alternative are shown on the route control before it is pressed, and the duty amount with its due day.
- [ ] A disabled donation row carries its reason in visible text, and a pending duty is labelled rather than shown as zero.
- [ ] Routing ends in an in-dialog receipt that reconciles to the windrow card and the waste ledger, with "Route another lot".
- [ ] The tray-to-route flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The finished-compost share, turn count, cure days and waste-duty amounts are engine calibration; the UI displays them as published.
- Whether a flower-cull waste duty kind exists is an engine/catalog rule; the UX exposes whatever duty kinds are published.
- Food-safety soundness rules and donation eligibility are engine truth; the UI only explains the outcome.
- Compost nutrient content and field application limits come from the soil systems.
