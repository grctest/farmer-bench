# Processing-and-auction-market farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/73-processing-auction-market-farmer.md`. Focus: the Guided Farm experience of routing cull and meat animals between processors and auctions.

## Player fantasy

You are the stockman who knows the value of an animal at the gate: the spent layer, the cull cow, the finished pen - each has a best exit, and you can read it. You want to feel the weigh-in, compare the processor's check against the auction's gavel, respect the withdrawal clock, and know at the end of the day that no head left the farm for less than it was worth.

## Goals

- **See what is ready:** sale-ready head, withdrawal, quarantine and standstill clocks, remaining processor capacity, transport welfare limits, and weight-class timing - before committing stock.
- **Choose the outlet on net:** processor slots versus auctions after commission, yardage and shrink, with species-appropriate pricing and no layer sold for cull-cow money.
- **Respect every gate:** the same sale gates across every outlet - auction, processor delivery, cull, on-farm processing, product sale - with clear rejection and rollback.
- **Weight the decision:** weight advice that informs timing, clearly labeled advisory, and never invents a price or bypasses a gate.
- **Settle once:** auction cash, processor receivables, pickup settlement, inventory lots and fees each post exactly once, and NAV counts surviving herds, inventory and receivables without double counting.
- **Repeat the discipline:** a second sale cycle in the same season, and a clear view of how misrouting, blocked sales or missed pickups change net cash.

## Where it appears

- **Guided Farm:** the Market desk with a "Sale line" header (ready head, gate clocks, processor capacity, auction day), the herd strip, the outlet comparison card, the movement certificate drawer and the settlement tray; the Barn view for herd detail.
- **Manual:** the markets, livestock sales and animal-care tool groups (`send_to_processing`, `cull_livestock`, `manage_livestock action=auction`, `manage_markets action=weight`) - brief here.
- **AI cockpit:** a job view of outlet calls, gate rejections, pickups and settlements with codes (`NO_DELIVERY_SLOT`, `AUCTION_UNSOLD`) - brief here.

## Core loop

1. **Notice** the Sale line header: head ready, a withdrawal clock, processor capacity left today, auction day tomorrow, a pickup at risk.
2. **Choose** the animals and the outlet: processor, auction, cull, or process on farm into product.
3. **Confirm** after a preview comparing net proceeds, fees, transport welfare limits and gate status.
4. **See** the outcome: a receipt (cash or receivable), the herd reduced, the certificate recorded, the slot or gavel result.
5. **Plan** the next pickup and the next auction on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read ready stock | Sale line header | Species | Head, weight, age, gate clocks, welfare limits |
| Compare outlets | Outlet comparison | Pen, head | Processor net estimate vs auction net estimate |
| Send to processing | Outlet card > Processor | Species, head, pickup day | Books a processor slot; receivable on delivery |
| Auction | Outlet card > Auction | Pen, head | Runs the gavel; commission, yardage, shrink applied |
| Cull | Herd strip > Cull | Head | Posts a cull sale at the engine price |
| Process on farm | Barn > Process | Head | Creates product inventory lots |
| Sell product | Market desk > Products | Lot, quantity | Posts finished-product sale |
| Read weight advice | Outlet card > Weight | Species, weight | Advisory timing note - never a price |
| Inspect certificate | Movement drawer | Herd | Shows the movement certificate and standstill |
| Set the head | Outlet card | Pen, head | A bounded whole-number stepper (1 to the pen head, default all sale-ready) with the unit "head" and the transport welfare limit shown |
| Pick the pickup day | Processor booking | Species, pickup day | A day list with capacity left per day; a full day is disabled with "full" and the next open day named |

## Screens and panels

- **Sale line header:** head ready by species, gate clock chips (withdrawal, quarantine, standstill), processor slots left today, next auction day, cash and receivables.
- **Herd strip:** pens with species, head, average weight, age, health band and a gate badge; selecting a pen opens the outlet card.
- **Outlet comparison card:** two columns - processor (slot availability, price by species, transport limit, receivable date) and auction (expected bid range, commission, yardage, shrink, cash today). Each column shows net estimate and what is settled versus estimated.
- **Processor queue:** slots by day with remaining capacity, your bookings, and pickups with status.
- **Auction sheet:** pen offered, reserve, seeded bids, final gavel, fees, net.
- **Movement certificate drawer:** certificate id, origin, destination, standstill, and any missing item.
- **Settlement tray:** auction cash, processor receivables, pickups cleared, product sales - each with a receipt.
- **Season exit recap:** head sold by outlet, net by outlet, blocked sales and their reasons, missed pickups, and NAV at the end.
- **Empty state:** "No animals ready for sale. The herd strip shows pens; a pen becomes sale-ready when its age or cull condition is met."

## Feedback and consequences

- **Before commitment:** net estimate per outlet with fee lines, gate status, transport welfare limit, pickup or auction day, and cash-today versus receivable.
- **After commitment:** receipt with net, herd head reduced, certificate recorded, slot consumed or gavel result, and a journal line ("Sent 40 head to processing; pickup Thursday; receivable in 10 days").
- **Warnings:** withdrawal active, quarantine, standstill after arrival, processor slot full, pickup at risk, auction unsold, weight outside the accepted band.
- **Never hide:** the fee breakdown, the receivable delay, the difference between expected bid and gavel, or a gate that blocks one outlet but not another.
- **In-dialog receipt:** every outlet keeps its receipt in the dialog - seal, head, outlet, gavel or processor price, commission, yardage, shrink, fees, net and cash-today or receivable - until the player dismisses it.
- **Deal before commitment:** the review repeats both outlet nets, gate status, the transport limit and the pickup or auction day on one screen, marked estimate or settled, and Back keeps the pen and head.

## Progression and unlocks

- **New player:** one pen, one auction - "Sell your first pen at auction" then "Compare a processor offer".
- **Mid game:** processor routing with a receivable, a withdrawal clock that blocks a sale, weight advice.
- **Later:** mixing outlets across a season, a blocked-sale recovery, a missed pickup, and a second cycle.

## Failure and recovery

- "This pen is under a 7-day withdrawal and cannot be sold." -> show the treatment, the days left and every blocked outlet.
- "No processor delivery slot is left on that day." -> show the next available day and the auction alternative.
- "The auction was unsold; the reserve was not met." -> keep the pen, show the reserve and the next auction day.
- "The arrival standstill applies; no movement for 48 hours." -> show the certificate and the clock.
- "This animal lost value in transit due to crowding." -> show the welfare limit and the next booking's limit.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Transport and pickup are work orders with driver, truck and welfare limits; the desk shows booked, in transit and delivered.
- Processor receivables clear by Night on their date; the tray shows what is due and what posted.
- No automation sells livestock for the player; the cockpit may compare outlets, the player confirms.

## Accessibility and comfort

- Keyboard path: Market desk -> pen -> outlet card -> confirm; focus trapped and restored.
- No color-only gate status: badge, icon and word with the days remaining.
- Units everywhere: head, kg, lb secondary, $/head, $/cwt, dates written out.
- The outlet comparison has a table view; charts have text summaries.
- Reduced motion turns off gavel and count-up effects; values appear final.
- 8th-grade copy; "withdrawal", "standstill", "yardage", "shrink", "cull" and "receivable" are explained on first use.
- At 360 px the outlet comparison stacks processor over auction with no horizontal overflow, and pen rows, steppers and day chips keep 44 px targets.
- Axe reports no serious or critical violations with the outlet card and movement drawer open; each gate badge's accessible name includes the days remaining, and table headers match their visible cells.

## Player mental model and learnability

- **Prerequisites:** animals have value and condition; selling takes time; a buyer pays less when quality is worse; some animals must not be sold yet.
- **Likely misconception:** that a layer can be sold at cull-cow price, or that the processor always pays more. The comparison card must show species-specific price and net after fees on both sides, and the gate badge must explain the clock; the settlement receipt is the correction.
- **First success:** selling one pen at auction and reading the gavel and fees.
- **Teaching order:** read a pen -> auction sale -> compare processor -> a withdrawal block -> weight advice -> a second cycle.
- **Safe practice:** practice mode with a small cull pen; every outlet has a preview; a blocked sale is non-destructive.

## Usability risks

- **A pen is routed to the wrong outlet** - prevention: the comparison card names species, head, weight and both nets before confirm; recovery: the receipt shows where it went.
- **A withdrawal is missed** - prevention: the clock is on the pen badge and the outlet card; recovery: the block card names the treatment and days.
- **The processor receivable is read as cash** - prevention: it is in a separate "coming" lane with a date; recovery: the tray clears it when posted.
- **The auction bid is read as the net** - prevention: the gavel receipt itemizes commission, yardage and shrink; recovery: the comparison card's net is explained.
- **A processor day is disabled with no visible reason** - prevention: a full day shows "full" and the next open day on the chip; recovery: the auction alternative is one tap away in the same card.
- **A pending receivable reads as cash** - prevention: the tray separates "cash today" from "coming on day N"; recovery: the settlement row clears into cash on its date and says so.

## Emotional experience and pacing

- **Before:** the practical calm of knowing your stock.
- **During:** the tension of the gavel and the satisfaction of a clean processor booking.
- **After:** relief when a pen leaves well; a frown when a gate blocks the plan.
- **Peak and ending:** the first pen that clearly sells better at the processor than at auction (or the reverse) is the peak; the season exit recap is the ending. Remove wastefulness: every head has a reason for its route.

## Juice and feedback moments

- **Gavel falls** (level 2): the auction sheet settles the final bid and the net counts; reduced motion: final numbers; sound: a short gavel knock, opt-in.
- **Processor pickup booked** (level 1): the slot row fills and the pickup date locks; reduced motion: static row; sound: none.
- **Receivable collected** (level 2): the tray row clears into cash; reduced motion: static cleared row; sound: soft coin, opt-in.
- **Withdrawal cleared** (level 3): the gate badge opens with a short "sale-ready" mark on the pen; reduced motion: static badge; sound: quiet chime, opt-in.

## Open questions

- Should the player ever see the seeded auction bids before the gavel, or only the range?
- Is weight advice better as a number, a band, or a named reason?
- Does the processor-versus-auction comparison teach better on the first pen or after a loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every pen shows withdrawal, quarantine and standstill clocks with days remaining.
- [ ] The outlet comparison shows species-specific price and the full fee breakdown for processor and auction, with cash-today versus receivable.
- [ ] Processor slot capacity is finite and visible, and a full day offers a next-day alternative.
- [ ] The same gate blocks the same pen across every outlet, and a blocked sale consumes nothing.
- [ ] Weight advice is labeled advisory and cannot create a price or bypass a gate.
- [ ] Auction gavel, fees and net appear on one receipt, and processor receivables clear once on their date.
- [ ] The exit recap counts head and net by outlet and shows NAV without double counting herds, lots and receivables.
- [ ] No raw tool name, JSON, gate code or auction code appears on the outlet card or receipt; pens, outlets and days are labelled choices.
- [ ] Head is a bounded whole number with its unit and default, capped by the transport welfare limit.
- [ ] A full processor day is disabled with "full" and the next open day named.
- [ ] The review shows both nets, the gates and the pickup or auction day before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the comparison has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the pen.

## Core dependencies (out of scope)

- Processor capacity, slot scheduling, species pricing, auction bids, reserve, commission, yardage and shrink are engine authority.
- Sale gates (withdrawal, quarantine, standstill, certificate, deadstock) and welfare limits are engine rules shared across outlets.
- Weight-class advice and market timing come from engine market state; it is advisory only.
- Pickup settlement, receivables, product lots and NAV valuation are engine settlement.
- Any value the engine does not publish (for example tomorrow's auction bid) keeps an honest unavailable state instead of a UI estimate.
