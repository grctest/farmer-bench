# Second grain truck - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-08-second-grain-truck.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a second truck can exist as another machine record and two hauls can be staged in one plan, but there is no two-lane dispatch board, no shared-bottleneck view and no with/without comparison, so the upgrade's whole claim is untested and unfelt.

## What the prompt asks for

- Acquire a second truck and dispatch two hauls in parallel.
- Prove the parallelisation claim economically: compare with and without the second truck.
- Keep each unit's identity, wear, fuel, service and compliance separate.
- Expose shared bottlenecks: elevator queue, bin capacity, dryer capacity.
- Make one truck's breakdown a contained event, not a full harvest stop.
- Guided Farm: a Haul Capacity card with an upgrade suggestion when hauling is the bottleneck, and a Two-truck Dispatch board.
- Manual: fleet list with two IDs, per-unit detail, shared queue view, auction per unit.
- AI cockpit: two-truck dispatch decisions, shared waits and the with/without comparison.
- Core loop: notice the bottleneck, choose buy vs contractor hauling, confirm total cost with the 7-day lead and an estimated extra bushels delivered, see two trucks on the board, then run a season-end comparison and decide keep/sell/add dryer.
- Failure handling: shared queue saturation, one-unit breakdown, per-load compliance, low yard fuel, and every rejection leaving grain and the other truck untouched.
- Accessibility: two lanes readable as "Truck 1: ...; Truck 2: ...", text+icon bottleneck states, keyboard path across lanes, textual ETA under reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Second truck is a distinct unit with own condition/fuel/service | partial | partial | partial | Machines are separate records (`protocol.ts:1191-1219`); `MachineRow` shows id, condition and down state (`equipment-desk.tsx:233-274`) |
| Shop card with $45,000 / $23,625 / $1,012.50 and 7-day lead | no | no | no | Generic Equipment shop button (`shop-dialog.tsx:124-133`); catalog values (`equipment.json:277-303`) |
| Two-lane dispatch board | no | no | no | The haul wizard handles one lot/booking at a time (`haul-settle-wizard.tsx:29-59,131-241`) |
| Parallel dispatch in one round | partial | no | partial | The plan tray holds multiple entries up to 12 calls (`plan.ts:1-30`; `plan-tray.tsx:40-107`), but no haul board stages two |
| Shared constraints panel | partial | partial | no | Elevator queue in the haul wizard (`haul-settle-wizard.tsx:121-126`); bin capacity in Storage (`storage-desk.tsx:319-362`); dryer throughput in Equipment (`equipment-desk.tsx:1440-1486`) |
| Per-unit cards and reassignment | no | partial | no | Fleet list only (`equipment-desk.tsx:641-692`); no load-to-truck assignment surface |
| With/without comparator | no | no | no | Season recap has money and decision rows (`season-recap.ts:11-40,374+`) but no one-vs-two-truck scenario |
| One-unit breakdown stays contained | partial | partial | no | Per-machine Down badge (`equipment-desk.tsx:258-261`); no board showing the stalled load and the working lane |
| Driver availability for two units | partial | partial | no | Workforce panel (`workforce-panel.tsx`); no link to truck dispatch |
| Shared yard fuel check | no | no | no | Power summary shows fuel on hand (`equipment-desk.tsx:1526-1566`); refuel is per machine (`machinery-logistics.ts:831`) |
| Per-load compliance per truck | no | no | no | Engine gate exists (`crop-haul.ts:383-457`); no UI per unit |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The upgrade is invisible: the shop has no "Second grain truck" card and no lead-time or price (`shop-dialog.tsx:124-133`; `equipment.json:277-303`), and no suggestion measures hauling as the bottleneck (`suggestions.ts:111-125,260-274`).
- There is no dispatch board. Hauls are driven one at a time through the wizard (`haul-settle-wizard.tsx:131-241`); the two units never appear as lanes with load, destination, ETA, queue wait and status.
- Shared bottlenecks are scattered: elevator queue in one wizard line (`haul-settle-wizard.tsx:121-126`), bin capacity in Storage (`storage-desk.tsx:319-362`), dryer throughput in Equipment (`equipment-desk.tsx:1440-1486`). Nothing says "this caps your second truck".
- The with/without claim has nowhere to land: the season recap reports money and decisions (`season-recap.ts:374+`) but no delivered-bushels or cost delta for one vs two trucks.
- Per-unit identity is thin: `MachineRow` shows id, condition and Down (`equipment-desk.tsx:233-274`); no per-unit fuel, service clock, driver or assigned load in one card.
- A breakdown is not contained in the UI: the Down badge is per machine, but no board flags the stalled load while the other lane keeps working, and there is no transfer action.
- Compliance is per load per truck in the engine (`crop-haul.ts:383-457`) but has no per-lane UI, so an overload on truck 2 looks the same as truck 1.
- Yard fuel is not checked as a shared supply before two refuels; only the power summary shows fuel on hand (`equipment-desk.tsx:1526-1566`).

## Proposed UX

- **Haul Capacity card** in the Equipment or Market desk: `Trucks 2 · Elevator queue 1.5 d · Bin space 38% · Dryer 85 bu/h`, with a bottleneck banner naming the binding constraint and a `Compare with one truck` link.
- **Upgrade suggestion** when hauling is the measured bottleneck: "A second truck may not help if the elevator queue is the bottleneck", an estimated extra bushels delivered band, the 7-day lead and $45,000/$23,625/$1,012.50 per month options.
- **Two-truck Dispatch board**: two lanes (T1, T2), each with assigned lot, destination, ETA, queue wait, fuel, driver and status; a shared-wait banner linking both lanes to the same elevator when they queue together; drag a load between lanes to reassign without losing grain.
- **Shared constraints panel** beside the board: elevator queue, bin space and dryer throughput, each with a "this caps your second truck" note where true and a link to the fixing screen.
- **Per-unit card**: condition, hours/km, fuel, service clock, driver and current load, plus `Refuel`, `Repair`, `Auction`.
- **With/without comparator** in the season recap: a toggle that shows delivered bushels, fuel, maintenance and net for one vs two trucks, with the delta and its assumptions labeled.
- **Breakdown containment**: the stalled lane is flagged, the other lane keeps its ETA, and the stalled load offers `Repair`, `Contractor`, or `Transfer to T1`.
- **Primary flow:** bottleneck banner -> upgrade suggestion -> buy -> dispatch two loads -> shared wait or split buyers -> season recap comparator -> keep, sell or add dryer.

## Data and server needs

- Add a typed `HaulDispatchView`: per-unit machine id, condition, fuel, service, driver, assigned lot, destination, ETA, queue wait and status, derived from work orders and `MachineView` (`protocol.ts:1018-1053,1191-1219`).
- Project shared limits into one view: `ElevatorView` queue fields (`protocol.ts:738-747`), storage free capacity, dryer `capacityBuPerHour` (`protocol.ts:1000-1009`) and yard fuel on hand.
- Add a bounded season aggregate for the with/without comparator (delivered bushels, fuel, maintenance, net) from the existing season report data; keep the scenario toggle client-side so it never mutates state.
- Extend `MachineView` with truck payload/axle/compliance fields and per-unit odometer (see the 25 t truck report).
- Expose driver availability from the workforce projection for two units.
- Add named preview details for `buy_machine`, `haul_load` and `refuel`; keep seed redaction in `observation.ts`.
- No new route: the session context and existing tools carry the data (`sessions.ts:40-178`).

## Accessibility

- Two lanes read as an ordered list: "Truck 1: 18 t to Central Elevator, ETA 40 min, queue 1.5 d. Truck 2: ...".
- Bottleneck states pair icon and words; the shared-wait banner is not color-only.
- Keyboard path: capacity card -> board lane 1 -> lane 2 -> per-unit card -> reassign/refuel; drag has a keyboard alternative (`Move to T1`).
- ETA and queue updates stay textual under reduced motion; no lane animation carries meaning.
- Tabular numbers with units (t, bu, L, d, $); AA contrast.

## Player mental model and learnability

- **Prerequisites:** the student has hauled grain with one truck and knows a bottleneck is the step everything else waits on.
- **Likely misconception:** a second truck always doubles throughput. The shared-constraints panel must name which cap binds before the purchase.
- **First success:** dispatch two loads in the same tick and see both lanes move without grain vanishing.
- **Teaching order:** read the bottleneck banner -> compare with/without -> buy -> dispatch in parallel -> split between buyers.
- **Safe practice:** the with/without comparator is read-only, and a rejected dispatch leaves grain and the other truck untouched.

## Usability risks

- **Buying the truck when the elevator queue is the limit** - prevention: the shared-constraints panel marks each cap with "this caps your second truck"; recovery: the comparator shows the delivered-bushels delta before the season.
- **Mixing up the two units** - prevention: distinct truck IDs and per-unit cards with their own condition, fuel and service clock; recovery: the board shows each load beside its truck.
- **One breakdown stalling the board** - prevention: the stalled load is flagged while the other lane keeps working; recovery: repair, contractor or transfer on the stalled load.
- **Trusting an optimistic throughput number** - prevention: the figure shows its assumptions and the queue wait is shared and visible; recovery: the season recap reconciles estimate to delivered bushels.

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

- Which constraint - elevator, bin or dryer - most often caps the second truck, and should the UI show it first?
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

## Core dependencies (out of scope)

- Two independent machine IDs, per-unit state and shared storage/elevator capacity are server-side (`protocol.ts:1018-1053,1191-1219`).
- The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture.
- Distance fuel accounting and default bushel weights are core mechanics (`crop-haul.ts:383-457`).
- Auction and lien settlement are core.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
- **Still open** (this report's own Gaps):
  - The upgrade is invisible: the shop has no "Second grain truck" card and no lead-time or price (`shop-dialog.tsx:124-133`; `equipment.json:277-303`), and no suggestion measures hauling as the bottleneck (`suggestions.ts:111-125,260-274`). - still open
  - There is no dispatch board. Hauls are driven one at a time through the wizard (`haul-settle-wizard.tsx:131-241`); the two units never appear as lanes with load, destination, ETA, queue wait and status. - still open
  - Shared bottlenecks are scattered: elevator queue in one wizard line (`haul-settle-wizard.tsx:121-126`), bin capacity in Storage (`storage-desk.tsx:319-362`), dryer throughput in Equipment (`equipment-desk.tsx:1440-1486`). Nothing says "this caps your second truck". - still open
  - The with/without claim has nowhere to land: the season recap reports money and decisions (`season-recap.ts:374+`) but no delivered-bushels or cost delta for one vs two trucks. - still open
  - Per-unit identity is thin: `MachineRow` shows id, condition and Down (`equipment-desk.tsx:233-274`); no per-unit fuel, service clock, driver or assigned load in one card. - still open
  - A breakdown is not contained in the UI: the Down badge is per machine, but no board flags the stalled load while the other lane keeps working, and there is no transfer action. - still open
  - Compliance is per load per truck in the engine (`crop-haul.ts:383-457`) but has no per-lane UI, so an overload on truck 2 looks the same as truck 1. - still open
  - Yard fuel is not checked as a shared supply before two refuels; only the power summary shows fuel on hand (`equipment-desk.tsx:1526-1566`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
