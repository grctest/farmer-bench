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

## Acceptance criteria

- [ ] A student can buy or lease a tractor and attach an implement without reading JSON.
- [ ] All three acquisition options show total cost, availability and condition before confirmation.
- [ ] The power ceiling is explained and enforced in the UI.
- [ ] Mud and frost warnings appear before a job starts.
- [ ] A breakdown shows a recovery path and pauses work orders.
- [ ] Repair and auction previews show net cash and NAV before commitment.
- [ ] The machine's state survives save and year boundary.

## Core dependencies (out of scope)

- Used-machine mint condition, lead times and starting-fleet composition are server catalog values.
- Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI shows them.
- Auction commission, transport and lien release are server-side settlement rules.
- Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect.
