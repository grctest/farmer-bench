# Custom-hire operator (selling field services) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`. Focus: the Guided Farm experience of running a service business - quoting neighbour jobs, keeping the fleet alive and protecting your standing.

## Player fantasy

You are the neighbour everyone calls. Your combine, your truck and your word are the business, and the harvest you bring in is someone else's. You want to feel the pride of a full booking calendar, the sweat of a machine that must not break, and the quiet asset that is your reputation. You sell hours and good work - not grain.

## Goals

- **Read the market**: published neighbour offers, owner-hour requirements, deadlines, regional contractor capacity and your standing, without inventing demand.
- **Keep the fleet fit**: buy or lease, refuel, maintain and repair, with downtime and cost shown before a job is booked.
- **Quote and book honestly**: quote, then accept - and know that an accepted job is not the same as completed field work.
- **Deliver**: the pass actually runs, the machine and fuel post, and the neighbour's field changes.
- **Get paid once**: published rate times units, with caps, direct costs, late liability and one balanced posting.
- **Protect standing**: timely work helps, late or failed work hurts, and you can see the effect before you accept.

## Where it appears

- **Guided Farm:** a Service desk on the farmstead map with an offer board, a fleet strip, a booking calendar, a standing card and a job ticket; suggestion cards when a machine needs service or an offer is about to expire; journal and inbox lines for quotes, deliveries and penalties.
- **Manual:** the market, machinery, shop and community tool groups - quote a job, accept it, refuel, schedule maintenance, repair, record ancillary income - with job and machine pickers instead of free-text ids; brief here.
- **AI cockpit:** a service view listing quotes, acceptances, deliveries, standing changes and every rejected call with its code; brief here.

## Core loop

1. **Notice** an offer, a machine warning or a booking conflict on the calendar.
2. **Choose** to quote a job, service a machine or shift a booking.
3. **Confirm** the preview: rate, units, owner hours, travel, fuel and wear, margin estimate and deadline.
4. **See** the job accepted and scheduled, then delivered, then paid - each as a separate journal event.
5. **Plan** the week: enough capacity for booked jobs, enough maintenance before the next one.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse offers | Offer board | Region, service | Lists published neighbour jobs with rate, units and deadline |
| Quote a job | Offer card > Quote | Job | Returns the terms the neighbour published; no invented price |
| Accept a job | Quote > Accept | - | Books the job and posts the agreed revenue terms |
| Buy or lease a machine | Fleet strip > Add | Machine, financing | Adds capacity with lead time and cost |
| Refuel | Machine card | Litres | Posts fuel and raises range |
| Schedule maintenance | Machine card | Date | Reserves shop time before the next job |
| Repair | Machine card | - | Restores condition after downtime |
| Deliver the pass | Booking > Deliver | Field, machine, operator | Runs the work order and applies field effects |
| Record ancillary income | Service desk | Job, units | Posts within caps and the dominance guard |
| Cancel a booking | Booking card > Cancel | - | Shows the cancellation penalty before confirm |

- Job and machine are pickers from the offer board and fleet strip, each carrying its class, rate and condition inline; refuel litres are bounded by tank capacity and default to the current range gap, and maintenance date defaults to the next free shop day.
- The refuel and maintenance forms show current state beside the choice: fuel range now -> after, condition now -> after with downtime.

## Screens and panels

- **Offer board:** neighbour, service, field size, rate, units, deadline, required machine class and owner hours, with an expiry chip.
- **Fleet strip:** machine, condition, fuel range, location, next service and current booking - one card per machine.
- **Booking calendar:** week view with booked, travel and shop blocks, and a conflict warning when two jobs overlap.
- **Job ticket:** rate times units, travel, fuel, wear, labour, late liability and margin - each line labelled estimate or settled.
- **Standing card:** reputation and community standing with the last three changes and their causes.
- **Season P&L:** service revenue, ancillary income within caps, machinery, fuel, upkeep, cancellations and late costs.
- **Empty state:** "No offers yet. The board refreshes as neighbours post; a well-maintained machine is required before you can quote."

## Feedback and consequences

- **Before commitment:** quote terms, owner hours, machine fit, fuel and wear, margin estimate, deadline and the standing effect of a late job.
- **After commitment:** the booking, the delivery result, the revenue posting and the standing change - each separately.
- **Warnings:** double-booked, machine down, travel too far for the window, ancillary cap reached, late liability accruing.
- **Never hide:** that revenue can post when a job is accepted while the field work is still pending, or that a margin is an estimate.
- **Always separate:** accepted (a contract), delivered (a field effect) and paid (a ledger line).
- **In-dialog receipt:** accepting a job and delivering a pass end on a receipt inside the dialog - the terms, the margin lines marked estimate or settled, the standing change, and for delivery the field effect - staying until dismissed, with "Quote another job".
- **Deal visible before commitment:** the quote and accept forms show rate x units, travel, fuel, wear, the margin estimate and the standing effect if late, beside the confirm button.

## Progression and unlocks

- **New player:** one machine, one small neighbour job and the ticket.
- **First fleet:** a second machine, the shop and the booking calendar.
- **Mid game:** standing tiers that change which offers are published to you.
- **Late game:** a season with more demand than hours, a cancellation decision and a P&L that repays the fleet.
- **Complexity grows by capacity, not by new screens:** the same desk handles one machine or five.

## Failure and recovery

- "This job needs a combine with a 12-row header; your machine has 8." -> the offer shows the required class.
- "You are already booked 6 hours that day and this job needs 8." -> the calendar highlights the conflict.
- "This quote has expired; re-quote the job." -> the offer board refreshes.
- "The job was accepted but the field pass has not run. Revenue is posted; the work is pending." -> the booking shows both states.
- "The cancellation penalty is $X." -> shown before confirm.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Operators bind to machines through work orders: the desk shows the binding, skill and shift.
- A hired contractor is capacity you buy, not a crew you manage: the booking shows the week, the cost and the cancellation terms.
- Shop jobs run on scheduled time; a machine in the shop cannot also be on a job, and the calendar says so.
- Owner hours are a real constraint: the service desk shows your hours before you accept a job that needs you.

## Accessibility and comfort

- The calendar is a keyboard grid with a text agenda of the same bookings.
- No color-only condition: machine states carry words ("needs service", "down", "booked").
- Units everywhere: acres, hours, litres, dollars per acre, with tabular figures.
- The margin line is a table with a summary sentence, not only a bar.
- Reduced motion removes the calendar slide; the booking appears immediately.
- 8th-grade copy; "header width", "wear", "standing" and "ancillary cap" are explained on first use.
- Keyboard: the week calendar is a grid reachable by arrow keys with Enter opening a booking, Escape closes with a discard guard, and focus returns to the slot; the text agenda is the same data in reading order.
- At 360 px the calendar becomes the agenda list and each booking shows its chips stacked; the fleet strip is one card per machine, every action at least 44 px tall, with no horizontal overflow.
- Axe is clean on the Service desk and with the cancel dialog open; machine and job controls are named by neighbour, service and machine, matching the visible card text.

## Player mental model and learnability

- **Prerequisites:** the student knows a service business sells time and machine work, and that a machine has limits.
- **Likely misconception:** that accepting a job means delivering it, or that the posted rate is profit. The ticket and the three separate states (accepted, delivered, paid) correct both.
- **First success:** completing one small job and reading the ticket.
- **Teaching order:** browse, quote, accept, deliver, get paid, then maintenance and standing.
- **Safe practice:** practice mode; quotes are free, and a booking can be cancelled before the penalty window with the cost shown.

## Usability risks

- **Revenue is mistaken for completed work** - prevention: the booking card shows "accepted" and "delivered" as separate chips; recovery: the pending delivery action is first in the queue.
- **Machine capacity is assumed** - prevention: the offer states the required class and the fleet shows the gap; recovery: the refusal names the header, horsepower or implement.
- **The cancellation penalty is a surprise** - prevention: the penalty appears on the booking and in the cancel dialog; recovery: the receipt reconciles.
- **Trust risk - the margin is read as guaranteed** - prevention: every ticket line is labelled estimate or settled, and late liability is shown; recovery: the season P&L reconciles actuals.
- **An offer is disabled with no visible reason** - prevention: an offer you cannot quote says "needs a 12-row combine" or "owner hours short" on the card; recovery: it links to the fleet strip or the calendar.
- **The queue estimate is read as a promise** - prevention: travel and queue times are marked estimates with a range until the job arrives; recovery: the delivered receipt shows actual hours.

## Emotional experience and pacing

- **Before:** pride in the fleet and the calendar.
- **During:** logistics pressure - fuel, travel, weather, a machine that needs attention.
- **After:** satisfaction when the neighbour's field is done and the ticket settles; caution when standing drops.
- **Peak and ending:** the peak is a fully booked week delivered on time; the ending is the season P&L. Remove the feeling of being a taxi service: every job should teach something about capacity or margin.

## Juice and feedback moments

- **Job accepted** (level 1): the booking takes its calendar slot and the ticket appears; reduced motion: static; sound: none.
- **Pass delivered** (level 2): the field tile updates and the delivery chip turns done; reduced motion: final tile; sound: a short engine wind-down, opt-in.
- **Machine repaired** (level 2): the condition bar fills and the paused booking chip flips to ready; reduced motion: final values; sound: one warm mechanical click, opt-in.
- **Season P&L** (level 3): the revenue and cost columns settle, then the net; reduced motion: final table; sound: quiet page turn, opt-in.

## Open questions

- Should the game auto-schedule deliveries within a booked week, or make every slot a choice?
- How much shop detail is fun before the operator becomes a mechanic?
- Does standing need to be visible as a number, or is a tier and a cause enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The offer board shows only published neighbour work with its terms.
- [ ] Owner hours and machine class are checked before a job is accepted.
- [ ] Accepted, delivered and paid are distinct states on the booking.
- [ ] Revenue posts at most once per job, within caps, with late liability visible.
- [ ] Standing changes after timely, late or cancelled work, and the cause is shown.
- [ ] Cancelling a booking shows its penalty before confirm.
- [ ] Any value the engine does not publish shows "unavailable", never a guess.
- [ ] No raw job, machine or tool id is shown on the Service desk; ids live only in the booking disclosure.
- [ ] Fuel litres, maintenance date and job fields are bounded, unit-labelled and defaulted where safe.
- [ ] The quote, accept and cancel dialogs show the terms and margin estimate next to the choice, and end on an in-dialog receipt.
- [ ] The Service desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the booking slot.
- [ ] A test names the behaviour: a booking renders accepted, delivered and paid as three separate chips, never one.

## Core dependencies (out of scope)

- The custom-job market, published rates and acceptance terms are engine and catalog authority; the UI displays them.
- Owner hours, machine qualification, wear and fuel are engine rules; the UI shows the constraints.
- Contractor capacity, booking and cancellation terms are engine authority; the UI displays the week and the cost.
- Standing, reputation multipliers and the ancillary cap are engine rules; the UI shows the changes.
- Ledger, NAV and tax obligations are engine authority; the UI reconciles the P&L.
