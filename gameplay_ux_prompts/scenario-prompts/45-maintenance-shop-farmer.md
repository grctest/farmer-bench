# Maintenance-shop farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/45-maintenance-shop-farmer.md`. Focus: the Guided Farm experience of parts, service, repair jobs and fleet value over a full season.

## Player fantasy

You are the keeper of the fleet. The reward is not a flashy machine - it is the cold morning when every tractor starts because you ordered the part last week and serviced the baler before the window. You want to feel like a good shop foreman: calm, ahead of the breakdown, and honest about what a repair is worth.

## Goals

- **Know every machine**: condition, engine hours, service countdown, open jobs, grounded state and the next due item on one card.
- **Buy parts ahead**: see on-hand stock, lead days and cost before a breakdown forces your hand.
- **Service on time**: schedule maintenance for the evening so it completes without stealing a work window.
- **Repair deliberately**: compare a shop job with a dealer or yard repair on quote, parts, bay hours, downtime and skill.
- **Avoid breakdowns**: understand the wear inputs - fuel, terrain, cold starts - and the orders that pause when a machine is grounded.
- **Value the fleet honestly**: repair versus replace versus sell, with resale and NAV shown from engine values.
- **Learn the budget**: a season summary that separates preventive, reactive and no-maintenance outcomes.

## Where it appears

- **Guided Farm:** an Equipment desk on the farmstead map; a machine card with condition, hours and service countdown; a shop bench with bays; a parts shelf with ETAs; a service planner; a repair job card with quote, downtime and paused orders; a breakdown banner; a fleet value panel; a season maintenance summary; suggestion cards and journal/inbox lines.
- **Manual:** the machinery and shop tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a fleet view of maintenance calls, state deltas and rejected job codes - brief here.

## Core loop

1. **Notice** the machine card: condition bar, engine hours, days to service, parts on hand or in transit, bay availability, and any grounded or paused badge.
2. **Choose** to order a part, schedule service, open a repair job, send a machine to the dealer, or sell it.
3. **Confirm** after a preview that names parts cost, labour, downtime days, the orders that will pause, and the resale effect.
4. **See** the result: condition rises or stays, cash posts, the work order resumes or stays queued, and the journal records the ticket.
5. **Plan** the next service date or the next machine on the bench, with the fleet value panel as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the fleet | Equipment desk > Fleet | - | Machine rows with condition, hours, service due, parts, bay and grounded state |
| Order parts | Equipment desk > Parts shelf | Part, quantity | A part order with lead days and cost; stock appears when it arrives |
| Schedule service | Equipment desk > Machine > Service | Machine, evening slot | A queued service that runs in the Night pass with a cost preview |
| Open a repair job | Equipment desk > Shop bench | Machine, parts, bay | A job with quote, downtime and the orders it will pause |
| Complete a repair | Equipment desk > Job card | Job | Condition gain, cash posting, and paused orders returned to the queue |
| Use the dealer | Equipment desk > Machine > Dealer repair | Machine | A faster, pricier repair with its own quote and downtime |
| Sell a machine | Equipment desk > Machine > Sell | Machine | A sale quote and the orders that depend on it |
| Review value | Equipment desk > Fleet value | - | Full-condition value, resale, repair quote and the NAV contribution |

- **Order parts:** the part is a picker from the shelf with on-hand, incoming, ETA and the machines that need it on each row; quantity is a bounded whole number (1 to the shortfall) defaulted to the shortfall, with unit cost, total and cash after beside it.
- **Schedule service / open a job:** the machine is preselected from the card you opened and the bay is a picker of compatible bays, each showing what it can take; the evening slot is a picker with the date written out. Downtime and paused orders are read-only previews, never inputs.
- **Machine in every dialog:** shown as name plus condition and hours ("Planter 4 - 62%, 310 h"), never a typed machine id.

## Screens and panels

- **Machine card (always visible):** condition bar with the settled percentage, engine hours, days to service, parts readiness, bay state, grounded badge, and the one enabling verb.
- **Shop bench:** bay rows with the job occupying each bay, its stage, downtime remaining and the work orders paused behind it.
- **Parts shelf:** part rows with on-hand count, incoming quantity, ETA in days and the machines that need them; ordering shows lead time before cash.
- **Service planner:** the next evening slot, the machines due, the cost preview and a warning when two machines want the same bay.
- **Repair job card:** quote lines (parts, labour, dealer premium), downtime days, the paused-order list with links, and a resume preview.
- **Breakdown banner:** the machine, the failed component in plain language, the blocking order, and the recovery actions.
- **Fleet value panel:** per machine, full-condition value, current resale, last repair quote, and the NAV line with its basis.
- **Season summary:** preventive, reactive and no-maintenance columns with parts, service, repair, fuel, downtime and resale.
- **Empty state:** "No machines yet. Buy one in the Shop, then the Equipment desk tracks its condition, parts and service."

## Feedback and consequences

- **Before commitment:** parts cost and lead days, service cost, repair quote, downtime days, the work orders that will pause, the resale delta, and whether cash covers it.
- **After commitment:** condition settles to the engine value, cash posts once, the paused order chip flips, and the job ticket stays inspectable from the journal.
- **Warnings:** service due, part backorder, bay full, machine grounded, cold-start risk, and a repair that costs more than the machine's resale.
- **Never hide:** the quote versus the final posting, the orders a repair will pause, or the fact that a resale figure is a quote rather than a settled sale.
- **In-dialog receipt:** each parts order, service and repair ends on a ticket that keeps the quote lines, the posted cash, the condition delta and the orders resumed, with a "Do another" and a link back to the machine card.
- **Deal visible before commitment:** the order and repair dialogs put the quote, the parts ETA, the downtime days, the paused orders and cash before/after in one block; the receipt reconciles against that block line by line instead of revealing a new total.

## Progression and unlocks

- **New player:** one machine and one simple repair; "Check condition" -> "Order the part" -> "Complete the repair".
- **Mid game:** the shop bench, service scheduling, dealer repairs, several machines.
- **Later:** a full fleet, parts planning across seasons, auctions and the preventive-versus-reactive summary.

## Failure and recovery

- "The shop bay is full. This job is queued behind the planter repair." -> Wait, use the dealer, or free a bay.
- "This part arrives in 4 days. The machine is still usable but the belt is worn." -> Plan the downtime or pay for the dealer.
- "Not enough cash for this repair. Short by $820." -> Sell a stored lot, use a cheaper job, or postpone.
- "This machine is grounded. Three work orders are paused." -> Open the job card and see the resume path.
- "The repair quote changed because the parts price moved." -> Show the new quote before confirming.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Operators bind to machines through work orders; the equipment desk shows the binding, the operator's skill and the shift the job will run in.
- A mechanic or shop worker appears as a crew assignment with hours; the bench shows what waits when nobody is free.
- Evening service is the automation: the player schedules it, the Night pass completes it, and the journal reports the result.

## Accessibility and comfort

- Full keyboard path: map -> Equipment desk -> machine card -> parts or job dialog -> confirm; focus is trapped in dialogs and restored on close.
- Condition, urgency and grounded state carry an icon and a word, never color alone.
- Units always with tabular figures: engine hours, %, days, $ and $/hour.
- The fleet table has a text summary and a sortable column set; charts have a data-table toggle.
- Reduced motion removes the condition-bar fill animation; the settled number is unchanged. Sound is opt-in.
- 8th-grade copy; "bay hours", "downtime" and "resale" are explained on first use.
- At 360 px the shop bench, parts shelf and repair preview stack into labelled rows with no horizontal overflow; bay and part rows keep 44 px targets, and axe reports no serious/critical violations with the job dialog open.
- Each machine row's accessible name carries its state as words ("Planter 4, grounded, service due in 3 days"), not only an icon or colour.

## Player mental model and learnability

- **Prerequisites:** the student knows machines have capacity, need fuel and maintenance, and can break down.
- **Likely misconception:** that a machine works until it breaks, and that a repair quote is the same as the final bill. Wear, fuel, calibration and service are a slow budget; the job ticket reconciles quote to posting.
- **First success:** ordering a part that arrives before the breakdown and completing a service in the evening without losing a work window.
- **Teaching order:** inspect -> parts -> schedule service -> repair a breakdown -> compare dealer and shop -> read the fleet value.
- **Safe practice:** practice mode with one machine; repairs are previewed with quotes; nothing is irreversible except an auction sale.

## Usability risks

- **A repair quote is trusted but the posting differs** - prevention: the quote is shown before and reconciled line by line after; recovery: open the receipt from the journal.
- **A machine is sold while it is needed** - prevention: the sale preview lists every order that depends on it; recovery: cancel before confirm.
- **A capacity is believed that the machine cannot do** - prevention: the machine card names the governing limit (implement, power, crop scope); recovery: the work-order refusal names it.
- **A part ETA is read as a promise** - prevention: label the ETA as an estimate with its order date; recovery: the shelf shows the actual arrival when it posts.
- **A bay is offered that the job cannot use** - prevention: incompatible bays stay in the list, grouped, with the reason written ("needs 2 bay hours, this bay has 1"); recovery: the job card suggests a compatible bay or the dealer.
- **A grounded machine's blocked orders vanish from the queue** - prevention: paused orders are listed on the breakdown banner and the job card; recovery: the resume preview shows them returning in order.

## Emotional experience and pacing

- **Before:** ownership and a touch of worry about the fleet.
- **During:** satisfaction in matching the right machine, part and bay to the job.
- **After:** relief when a repair posts and the paused order moves again.
- **Peak and ending:** the peak is a machine resuming the work order it was blocking; the ending is the fleet value panel at season close. Remove the feeling of spreadsheet drudgery: the bench should read like a shop, not a ledger.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar fills to the settled value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Machine breaks down** (level 2): the machine tile shows a down badge and the blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Service runs overnight** (level 1): the planner row ticks to done in the morning journal; reduced motion: static row; sound: none.
- **Auction settlement** (level 3): the sale ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start?
- Is a dealer repair a real choice, or always a trap for the impatient?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every machine card shows condition, engine hours, service countdown and grounded state.
- [ ] Parts show on-hand stock, incoming quantity and ETA before an order is placed.
- [ ] A repair preview lists the work orders that will pause and the downtime in days.
- [ ] The job ticket reconciles the quote against the posted cash line by line.
- [ ] The fleet value panel shows resale and NAV from engine values with their basis.
- [ ] A sale preview names every order that depends on the machine.
- [ ] Any value the engine does not publish - a future quote, a resale after damage - shows an honest unavailable state.
- [ ] Every machine and part is a picker with a human label and its context (condition, hours, on hand, ETA); no raw id or tool name appears in the order, service or repair dialog.
- [ ] Parts quantity is a bounded whole number defaulted to the shortfall, and the dialog shows unit cost, total and cash after before confirm.
- [ ] The repair preview lists the paused work orders and downtime next to the quote, and the receipt reconciles each quote line with the posted cash.
- [ ] A grounded machine says why in words, and the resume path is one action from the banner.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the quote-versus-posting reconciliation.

## Core dependencies (out of scope)

- Wear rates, breakdown rolls, cold-start risk, repair downtime and quote arithmetic are engine models; the UI displays their results.
- Parts catalog, lead times, bay capacity and dealer economics are engine and catalog truth.
- Service completion in the Night pass, cash settlement, resale and NAV are engine authority.
- If the engine cannot publish a post-repair resale or a future quote, the UI says so plainly instead of estimating one.
