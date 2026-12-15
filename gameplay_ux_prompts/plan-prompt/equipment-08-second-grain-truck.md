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

- Control specificity: a dispatch row has a truck lane picker ("Truck 1", "Truck 2") and a bushels stepper bounded by the source lot and that unit's legal payload; assigning the same truck twice is refused with the reason, and each lane's controls carry the truck name in their accessible name.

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
- **Deal before commitment:** the purchase card shows price or lease obligation, 7-day delivery date, and cash after beside the bottleneck evidence; the dispatch preview shows each load's fuel and queue wait before both are sent.
- **Receipt in the dialog:** a parallel dispatch ends on a shared ticket stage - two load lines, two queue waits, two nets - with a "Dispatch another pair" action, and each unit's ticket stays inspectable on its card.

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
- Keyboard: each lane is its own tab stop group with a named heading ("Truck 1", "Truck 2"), the compare toggle is reachable after both lanes, and Escape closes the dispatch sheet with focus returned to the lane it came from.
- At 360 px the two lanes stack as full-width cards with no horizontal overflow; 44 px targets on lane actions; axe clean for serious/critical violations on the dispatch board; each lane's controls carry their truck name in the accessible name.

## Player mental model and learnability

- **Prerequisites:** the student has hauled grain with one truck and knows a bottleneck is the step everything else waits on.
- **Likely misconception:** a second truck always doubles throughput. If the elevator queue, bin space or dryer is the bottleneck, the extra truck idles, so the upgrade suggestion must name which constraint binds.
- **First success:** dispatch two loads in the same tick and see both lanes moving without the grain vanishing.
- **Teaching order:** read the bottleneck banner, compare with/without, buy, dispatch in parallel, then split between buyers.
- **Safe practice:** the with/without comparator is read-only, and a rejected dispatch leaves grain and the other truck untouched.

## Usability risks

- **Buying the truck when the elevator queue is the limit** - prevention: the shared constraints panel marks each cap with "this caps your second truck"; recovery: the comparator shows the honest delivered-bushels delta before the season.
- **Mixing up the two units** - prevention: distinct truck IDs and per-unit cards with their own condition, fuel and service clock; recovery: the board shows each load beside its truck.
- **One breakdown stalling the board** - prevention: the stalled load is flagged while the other lane keeps working; recovery: a repair, contractor or transfer option on the stalled load.
- **Trusting an optimistic throughput number** - prevention: the throughput figure shows its assumptions and the queue wait is shared and visible; recovery: the season recap reconciles estimate to delivered bushels.
- **Dispatch appearing to succeed while one lane silently fails** - prevention: both lanes report their own result and a refused lane keeps its load with the reason; recovery: reassign the load to the other truck without losing grain.
- **A shared constraint shown as a bare number** - prevention: each cap in the shared panel names what it caps and how many bushels it costs ("elevator caps you at ~800 bu today"); recovery: split between buyers from the same panel.

## Emotional experience and pacing

- **Before:** frustration with a bottleneck, then curiosity about whether the upgrade pays.
- **During:** the pleasure of two lanes moving and the gentler tension of shared waits.
- **After:** vindication if the comparator proves the purchase; candid reassessment if it does not.
- **Peak and ending:** two simultaneous dispatches is the peak; the with/without verdict is the ending. Remove the smugness of an upgrade that only looked productive.

## Juice and feedback moments

- **Second unit delivered** (level 2): the second lane slides open on the dispatch board; reduced motion: lane appears instantly; sound: horn, opt-in.
- **Parallel dispatch** (level 2): both truck tokens leave together and both ETAs count; reduced motion: static ETAs; sound: none.
- **Shared bottleneck banner** (level 1): a line links both trucks to the same elevator; reduced motion: same; sound: none.
- **Comparator toggle** (level 1): the with/without columns crossfade to the delta; reduced motion: instant swap; sound: none.

## Open questions

- Which constraint - elevator, bin or dryer - most often caps the second truck, and should the UI default to showing it first?
- Do two lanes stay readable on a small screen, or does the board need a stacked list view?
- Is a 7-day lead short enough that the bottleneck is still there when the truck arrives?

## Acceptance criteria

- [ ] The second truck is a distinct unit with its own condition, fuel and service clock.
- [ ] Two hauls can be dispatched in the same tick from the board.
- [ ] Shared bottlenecks are shown, not hidden behind an optimistic throughput number.
- [ ] A one-truck breakdown leaves the other productive.
- [ ] The with/without comparison reports delivered bushels and cost honestly.
- [ ] Compliance checks apply per load per truck.
- [ ] Both units' state persists across save and year boundary.
- [ ] No raw tool name, JSON or machine id appears on the board; the two units are named "Truck 1" and "Truck 2" everywhere, and their accessible names match.
- [ ] Each load's bushels are bounded by the source lot and the unit's payload, with units shown.
- [ ] The purchase deal - price or lease, delivery date, cash after - is visible before confirming.
- [ ] A parallel dispatch ends in a two-line receipt, and a refused lane keeps its load with the reason.
- [ ] At 360 px the lanes stack with no horizontal overflow and axe is clean on the board.

## Core dependencies (out of scope)

- Two independent machine IDs, per-unit state and shared storage/elevator capacity are server-side.
- The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture.
- Distance fuel accounting and default bushel weights are core mechanics.
- Auction and lien settlement are core.
