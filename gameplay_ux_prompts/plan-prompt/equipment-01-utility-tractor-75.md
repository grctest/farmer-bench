# Utility tractor (75 hp) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-01-utility-tractor-75.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is your first real tractor: small enough to be affordable, big enough to feel like the farm grew up. The fantasy is ownership - picking it off the lot, hitching your first implement, keeping it fuelled and serviced, and hearing it fire up on a cold morning. It is the machine that makes other jobs possible.

## Goals

- Make acquiring the first tractor a confident, informed purchase (new vs used vs lease).
- Show what it can pull: 75-hp implements and transport work, with a clear power ceiling.
- Teach the operating rhythm: fuel, wear, service, calibration, breakdown, repair.
- Make field conditions matter: mud, frost and trafficability before a job.
- Show the machine's value over time through resale and auction, without NAV surprises.

## Where it appears

- **Guided Farm:** a Shop card in Machinery ("Utility tractor - 75 hp") with a "starter friendly" badge, a Holdings machine card, and a "First tractor" guided checklist.
- **Manual:** the machinery list, machine detail, work-order binding, calibration panel, refuel dialog, repair dialog and auction screen.
- **AI cockpit:** purchase, configure, service and sale calls with cash, hours and condition after each.

## Core loop

1. **Notice:** the Shop card shows three ways to get it (buy new, buy used, lease) and what it unlocks.
2. **Choose:** a purchase option and a first implement.
3. **Confirm:** a cost preview with lead time, condition, monthly lease if any, and NAV impact.
4. **See:** the machine in Holdings with fuel, hours, condition and service due.
5. **Next:** run a job, refuel, service, and eventually sell or auction.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new / used | Shop machine card | Option, confirm | Machine added at the stated condition |
| Lease | Shop machine card | Term, confirm | Recurring lease cost, machine available |
| Attach implement | Machine card or work order | Implement | Bound configuration, switch time |
| Work a field | Work order | Field, plan | Wear, fuel use and a real crop/haul outcome |
| Refuel | Machine card | Litres from yard tank | Tank filled, delivery fee applied |
| Calibrate | Calibration panel | Kind | Resets the interval clock |
| Service / repair | Machine card | Quote option | Restores condition, downtime starts |
| Lay up | Machine card | Covered storage | Winter protection, one-time cost |
| Sell / auction | Holdings -> Sell | Direct or auction | Cash/receivable and NAV update |

- **Purchase and lease:** the acquisition option is a radio group with each total cost, condition at delivery and availability date on its face; lease term is a picker (12/24/36 months) with monthly and total cost updating live - no price is typed.
- **Refuel and repair:** litres default to filling the tank (bounded 0 to tank capacity, L unit chip) with the yard tank level and delivery fee shown; repair options are a radio group whose quote, downtime and parts availability update the total.

## Screens and panels

- **Shop card:** horsepower, tier, operations (transport), new/used/lease prices, lead time, "powers 75-hp implements" line.
- **Purchase compare sheet:** three columns with total cost, condition at delivery, availability date and a one-line recommendation framing (not a hidden best choice).
- **Machine card:** condition ring, engine hours, fuel gauge, service countdown, calibration chip, installed implement, bound work orders.
- **Job preview:** field trafficability, mud/frost warning, fuel range, expected hours and wear.
- **Refuel dialog:** yard tank level, litres, price per litre with delivery and bulk discount lines.
- **Repair dialog:** cash quote, downtime, parts availability, express and yard options with tradeoffs.
- **Auction card:** estimated hammer value, commission, transport, relist fee, lien state and net estimate.

## Feedback and consequences

- **Before purchase:** every number shown; a used machine says its condition and hours plainly.
- **Before a job:** mud/frost warnings with "this will wear it 2.5x faster" style explanations.
- **After a job:** fuel burned, hours added, wear added, work order outcome.
- **Breakdown:** an out-of-service banner with readiness days and the actionable "Schedule maintenance" or "Repair" button.
- **Resale:** the net after commission and transport is shown before listing, never discovered afterward.
- **Deal before commitment:** the purchase compare and the auction card show the full deal before commitment - total cost, or net after commission, transport and lien - with "estimate" on the hammer value.
- **Receipt stage:** purchase, refuel, repair and auction each end on a receipt inside the dialog - cash before/after, NAV delta, hours or condition change - with "Back to the machine".

## Progression and unlocks

- The tractor is the first machinery tutorial and unlocks the work-order system.
- Implements unlock tier by tier as the player demonstrates the tractor's power ceiling.
- Calibration, repairs and auctions appear as their first need arises, each with a short explainer.
- Later, larger tractors appear in the same Shop, making the tier ladder visible.

## Failure and recovery

- Over-tier implement: "This implement needs more horsepower" with the matching tractor link.
- Empty tank: the job pauses with a Refuel action, not a lost order.
- Grounded field: the reason plus a "wait for drier weather" forecast.
- Overdue calibration: a warning chip and the calibration action; consequences named (overlap waste, uneven work).
- Breakdown: out-of-service state, repair options, and a contractor fallback for the urgent job.
- Lien-blocked sale: the lien amount and a release path.
- Every rejection is non-destructive: no hours, fuel or cash consumed.

## Workers and automation

- Work orders bind an operator from the crew panel; if none is free, "Hire contractor" is offered with a quote.
- The plan queue can stage seasonal jobs; the advisor can warn about service due, and the copilot can draft the job for approval.

## Accessibility and comfort

- Condition, fuel and hours are text values with units, not only gauges.
- Warnings pair icon + text.
- Keyboard path through Shop, purchase compare, machine card and job preview.
- Numbers are tabular; reduced motion disables needle animations but keeps values.
- The purchase compare and machine card fit 360 px with no horizontal overflow; the acquisition options and refuel stepper are at least 44 px targets.
- Axe reports no serious or critical violations in the purchase dialog; the condition ring's accessible name is its number and band ("condition 72 percent, fair"), matching the visible value.

## Player mental model and learnability

- **Prerequisites:** the student knows machinery costs money and that a tractor pulls implements.
- **Likely misconception:** more horsepower is always better. The power ceiling and the implement match must be shown as a pair, not as a bigger-is-better ladder.
- **First success:** buy or lease the 75-hp tractor, attach a matching implement, and complete one field job.
- **Teaching order:** acquisition (new/used/lease), implement matching, fuel and service rhythm, breakdown and repair, resale and auction.
- **Safe practice:** the compare sheet shows all three options side by side, and a first guided job uses a forgiving field.

## Usability risks

- **Underestimating used-machine condition** - prevention: condition and hours are plain, with a "what this means" line; recovery: the repair quote is available before purchase.
- **Buying an over-tier implement** - prevention: the implement picker filters by the tractor's hp and explains the filter; recovery: the rejection links to a matching tractor.
- **Missing a service interval** - prevention: the machine card shows a countdown and a calibration chip; recovery: a warning names the consequences (overlap waste, uneven work).
- **Expecting the auction net to equal the hammer price** - prevention: commission, transport and lien lines are shown before listing; recovery: the settlement reconciles every deduction.
- **The used-machine condition read as a grade only** - prevention: condition is a number with a plain band and engine hours beside it; recovery: the repair quote is reachable before purchase.
- **A disabled Attach with an invisible reason** - prevention: the implement picker groups by compatible and over-tier with "needs more horsepower" on each; recovery: the rejection links to a matching tractor.

## Emotional experience and pacing

- **Before:** anticipation of the first big purchase.
- **During:** pride of ownership, then the small responsibilities of fuel, service and care.
- **After:** competence when a job finishes and the machine earns its keep.
- **Peak and ending:** the first successful field job is the peak; the resale or auction is the ending. Ownership should feel earned, not cute.

## Juice and feedback moments

- **Purchase confirm** (level 3): the machine card slides into Holdings with its condition ring and hours, and the cash line updates; reduced motion: card appears with final values; sound: a low engine thrum, opt-in.
- **Attach implement** (level 2): the implement snaps into the hitch slot with a short settle; reduced motion: instant swap; sound: mechanical clunk, opt-in.
- **Breakdown** (level 2): an out-of-service banner with readiness days and the repair button; reduced motion: static banner; sound: one muted stutter, opt-in.
- **Auction settlement** (level 3): the net line reveals after the hammer; reduced motion: all values visible; sound: a gavel tap, opt-in.

## Open questions

- Does a first tractor feel better as a purchase, a lease, or a guided choice between them?
- How much mechanical detail (hours, calibration, wear) can a student hold before it stops feeling like ownership and starts feeling like maintenance?
- Should breakdowns be random events or consequences of visible wear?

## Acceptance criteria

- [ ] A student can buy or lease a tractor and attach an implement without reading JSON.
- [ ] All three acquisition options show total cost, availability and condition before confirmation.
- [ ] The power ceiling is explained and enforced in the UI.
- [ ] Mud and frost warnings appear before a job starts.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment.
- [ ] The machine's state survives save and year boundary.
- [ ] The three acquisition options show total cost, condition and availability on the same rows, and none accepts typed numbers.
- [ ] Litres and lease terms are bounded, unit-labelled and defaulted (full tank, shortest term).
- [ ] The auction's hammer value is labelled an estimate and the net previews every deduction.
- [ ] Purchase and repair receipts stay in the dialog and show cash and NAV deltas.
- [ ] The compare sheet at 360 px has no horizontal overflow and no serious or critical axe violations.

## Core dependencies (out of scope)

- Used-machine mint condition, lead times and starting-fleet composition are server catalog values.
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI shows them.
- Auction commission, transport and lien release are server-side settlement rules.
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.
