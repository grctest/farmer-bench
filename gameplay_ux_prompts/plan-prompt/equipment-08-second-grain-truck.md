# Second grain truck - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-08-second-grain-truck.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Harvest is a bottleneck, and you are buying your way out of it. The second truck is the satisfying "more capacity" purchase - two rigs rolling, one unloading while the other loads - but only if the extra capital actually beats the queue, the bin and the dryer. The fantasy is being the logistics boss who proves the upgrade pays.

## Goals

- Acquire a second truck and dispatch two hauls in parallel.
- Prove the parallelisation claim economically: compare with and without the second truck.
- Keep each unit's identity, wear, fuel, service and compliance separate.
- Expose shared bottlenecks: elevator queue, bin capacity, dryer capacity.
- Make one truck's breakdown a contained event, not a full harvest stop.

## Where it appears

- **Guided Farm:** a Haul Capacity card with a "second truck" upgrade suggestion when the harvest bottleneck is hauling, and a Two-truck Dispatch board.
- **Manual:** the truck fleet list with two IDs, per-unit detail, shared queue view, and auction per unit.
- **AI cockpit:** two-truck dispatch decisions, shared bottleneck waits, and the with/without comparison.

## Core loop

1. **Notice:** the harvest board shows hauling as the bottleneck (trucks busy, combines waiting).
2. **Choose:** buy the second truck (new/used/lease) or hire contractor hauling instead.
3. **Confirm:** total cost, 7-day lead, and an estimated extra bushels delivered.
4. **See:** two trucks on the dispatch board, each with its own tank, condition and load.
5. **Next:** run a with/without comparison at season end and decide keep, sell or add dryer capacity.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy second truck | Shop card | Option, confirm | Second unit ordered, 7-day lead |
| Dispatch two loads | Dispatch board | Two sources, two destinations | Parallel hauls bound |
| Reassign load | Dispatch board | Load, truck | Swap without losing grain |
| Compare scenarios | Season recap | With/without toggle | Delivered bushels and cost delta |
| Refuel both | Fleet view | Litres per unit | Each tank filled |
| Repair / sell unit | Unit card | Option | Downtime or proceeds per unit |

## Screens and panels

- **Shop card:** "Second grain truck", $45,000 new / $23,625 used / $1,012.50 lease, 7-day lead.
- **Dispatch board:** two truck lanes with load, destination, ETA, queue wait, fuel and status; a bottleneck banner when both wait on the same elevator.
- **Shared constraints panel:** elevator queue, bin space and dryer throughput, each with a "this caps your second truck" note where true.
- **Per-unit cards:** condition, hours/km, fuel, service clock and driver.
- **With/without comparator:** delivered bushels, fuel, maintenance and net for one vs two trucks.

## Feedback and consequences

- **Before purchase:** an honest estimate - "a second truck may not help if the elevator queue is the bottleneck."
- **During dispatch:** queue waits are shared and visible; the player can split between buyers.
- **Breakdown of one unit:** the other keeps working; the board shows the stalled load and a repair/contractor option.
- **After the season:** the comparator shows whether the extra capital paid off.
- **Overdrafting the yard tank:** two refuels are checked against shared supply.

## Progression and unlocks

- Offered when hauling is the measured bottleneck in a harvest.
- Parallel dispatch unlocks on delivery.
- The with/without comparator unlocks after one shared season.
- Dryer and second-buyer strategy unlock as later bottlenecks.

## Failure and recovery

- Shared queue saturating both trucks: suggested alternate buyer or timing.
- One unit broken down: contained repair, contractor, or transfer.
- Overweight/axle/frost/exemption: per-load checks as on the first truck.
- Insufficient yard fuel: shows tank level and delivery option.
- Every rejection leaves grain and the other truck untouched.

## Workers and automation

- Two drivers may be needed; the crew panel shows availability and a contractor quote if short.
- The plan queue can alternate trucks; the advisor can warn about shared bottlenecks; the copilot can propose a two-truck plan.

## Accessibility and comfort

- Two lanes are readable by screen reader as "Truck 1: ...; Truck 2: ...".
- Bottleneck states use text + icon, not color.
- Keyboard path across lanes and per-unit cards.
- Reduced motion keeps ETA updates textual.

## Acceptance criteria

- [ ] The second truck is a distinct unit with its own condition, fuel and service clock.
- [ ] Two hauls can be dispatched in the same tick from the board.
- [ ] Shared bottlenecks are shown, not hidden behind an optimistic throughput number.
- [ ] A one-truck breakdown leaves the other productive.
- [ ] The with/without comparison reports delivered bushels and cost honestly.
- [ ] Compliance checks apply per load per truck.
- [ ] Both units' state persists across save and year boundary.

## Core dependencies (out of scope)

- Two independent machine IDs, per-unit state and shared storage/elevator capacity are server-side.
- The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture.
- Distance fuel accounting and default bushel weights are core mechanics.
- Auction and lien settlement are core.
