# Row-crop tractor (300 hp) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-03-row-crop-tractor-300.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is the big iron: the tractor you plan a whole season around. The fantasy is ambition - a 300-hp machine pulling the largest implements - and the tension is that it is not in your shed and takes 21 days to arrive. Order too late and you watch your window close. Order right and the farm feels unstoppable.

## Goals

- Make the 21-day lead the central planning constraint, visible from the Shop to the field.
- Show what T3 power unlocks and why the biggest implements need it.
- Teach the cost of scale: 26 L/h burn, 500 L tank, high-value wear and repair.
- Make the acquisition decision (new vs used vs lease) a real tradeoff.
- Keep a $160,000-class asset's NAV, resale and service history legible.

## Where it appears

- **Guided Farm:** a Machinery Shop card ("Row-crop tractor - 300 hp", "Special order - 21 days"), a Holdings "On order" card, and a "Big tractor" milestone checklist.
- **Manual:** machinery list, machine detail, work-order binding, calibration, refuel, repair and auction.
- **AI cockpit:** the model's early order, configuration and maintenance decisions, with the delivery date and cash impact.

## Core loop

1. **Notice:** the Shop card shows T3, the implement ceiling, and the 21-day lead in bold.
2. **Choose:** buy new, used or lease, and pick the order date against your planting window.
3. **Confirm:** total cost, delivery date, condition, and what it will be doing on arrival.
4. **See:** the on-order card counts down; the tractor arrives with fuel, hours and service needs.
5. **Next:** pair it with the largest implement, run the high-capacity plan, and maintain the asset.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Order new / used / lease | Shop card | Option, confirm | 21-day delivery clock starts |
| Cancel or change order | On-order card | Terms | Deposit handling explained |
| Attach implement | Machine card | Implement | Bound T3 configuration |
| Run high-capacity plan | Work order | Field, plan | Large acreage outcome |
| Refuel | Machine card | Litres | 500 L tank filled |
| Calibrate | Calibration panel | Kind | Interval reset |
| Repair / service | Machine card | Option | Condition restored, downtime |
| Sell / auction | Holdings | Direct or auction | Net proceeds, NAV update |

## Screens and panels

- **Shop card:** "T3 - 300 hp", $160,000 new / $84,000 used / $3,600 lease, "Special order: arrives in 21 days", "absent from your starting fleet".
- **Order planner:** a calendar strip showing order date, delivery date and the crop windows it overlaps, with a warning if it arrives after planting closes.
- **On-order card:** deposit paid, delivery countdown, cancel terms.
- **Machine card:** condition, hours, fuel, service countdown, calibration, implement, bound work orders.
- **Job preview:** field conditions, wear multiplier, fuel range, hours and expected outcome.
- **Repair dialog:** quote, downtime, parts, express/yard, with a note that a replacement takes 21 days.
- **Auction card:** hammer estimate, commission, transport, relist, lien and net.

## Feedback and consequences

- **At order:** the delivery date and the windows it affects are shown together; "too late for spring planting" is a first-class warning.
- **Before a job:** mud/frost wear warnings and fuel range.
- **After a job:** fuel, hours, wear and outcome.
- **Breakdown:** out-of-service banner with the 21-day replacement lead called out, repair as the fast path, and contractor fallback.
- **Sale:** net and NAV delta before listing.

## Progression and unlocks

- The card appears after the player has a productive 150-hp operation or a large acreage.
- T3 implements unlock with it.
- The high-capacity plan queue and precision calibration tutorials follow delivery.

## Failure and recovery

- Order arrives after the season: warned at order time and again on the on-order card.
- Over-tier or under-tier pairing: explained with the matching machine.
- Empty tank, grounded field, overdue calibration, breakdown, lien-blocked sale: specific reasons and next steps.
- Rejected work rolls back without consuming hours, fuel or cash.

## Workers and automation

- Binds an operator from the crew panel; a contractor fallback is quoted for urgent windows.
- The advisor can say "order now to arrive before planting"; the copilot can draft the order for approval.
- The plan queue can schedule the tractor's high-capacity passes.

## Accessibility and comfort

- All gauges have text values; warnings are icon + text.
- Keyboard path through Shop, order planner, on-order card, machine card and job preview.
- Tabular numbers, AA contrast, reduced motion.

## Acceptance criteria

- [ ] A student sees the 21-day lead before ordering and understands the planning risk.
- [ ] Delivery is tracked on the on-order card and cannot be bypassed.
- [ ] The tractor is absent from the starting fleet and appears only after acquisition.
- [ ] Power pairing is explained and enforced.
- [ ] Fuel, wear and service are visible and consequential.
- [ ] Breakdown recovery acknowledges the long replacement lead and offers repair or contractor.
- [ ] Sale preview shows net cash and NAV.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Lead time, prices and starting-fleet composition are server catalog facts.
- Wear, fuel burn, service and breakdown are engine mechanics.
- Auction and lien settlement are server-side.
- Field pace being implement-governed is a core simulation detail.
