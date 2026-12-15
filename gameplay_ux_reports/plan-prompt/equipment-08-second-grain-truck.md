# Second grain truck - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-08-second-grain-truck.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - two truck units can exist as separate machines with separate dossiers, fuel gauges and work orders, and the plan tray can stage two hauls in one round, but there is no two-lane dispatch board, no shared-bottleneck panel, no with/without comparator and no bottleneck-driven upgrade suggestion, so the "prove the upgrade pays" loop is not playable.

## What the prompt asks for

- Acquire a second truck and dispatch two hauls in parallel.
- Prove the parallelisation claim economically: compare with and without the second truck.
- Keep each unit's identity, wear, fuel, service and compliance separate.
- Expose shared bottlenecks: elevator queue, bin capacity, dryer capacity.
- Make one truck's breakdown a contained event, not a full harvest stop.
- Guided Farm: a Haul Capacity card with a "second truck" upgrade suggestion when hauling is the bottleneck, and a Two-truck Dispatch board.
- Manual: the truck fleet list with two IDs, per-unit detail, shared queue view, and auction per unit.
- AI cockpit: two-truck dispatch decisions, shared bottleneck waits, and the with/without comparison.
- Preview before purchase: total cost, 7-day lead, and an estimated extra bushels delivered - with the honest caveat that a second truck may not help if the elevator queue is the bottleneck.
- Deal before commitment: price or lease obligation, delivery date and cash after beside the bottleneck evidence; the dispatch preview shows each load's fuel and queue wait before both are sent.
- Receipt in the dialog: a parallel dispatch ends on a shared ticket stage - two load lines, two queue waits, two nets - with `Dispatch another pair`, and each unit's ticket stays inspectable on its card.
- Failure recovery: shared queue saturating both trucks, one unit broken down (contained repair, contractor or transfer), per-load compliance, insufficient yard fuel, and every rejection leaves grain and the other truck untouched.
- Accessibility: two lanes readable as "Truck 1: ...; Truck 2: ...", text + icon bottleneck states, keyboard path across lanes, reduced-motion textual ETAs, 360 px stacked lanes, 44 px lane actions, lane controls carrying their truck name.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Second truck is a distinct purchasable unit | partial | partial | no | Dealer row with price/used/lease/lead (`shop-dialog.tsx:246-311`); machine instances carry `machineId` and name (`protocol.ts:2974-2976`) |
| Two hauls dispatched in parallel | partial | partial | no | Two `haul-load` chores can be staged in one plan (`plan-tray.tsx:35-125`); no two-lane board, and dispatch is one action at a time (`action-catalog.ts:723-728`) |
| Per-unit identity ("Truck 1", "Truck 2") | partial | partial | no | Machine picker is "name (id)" (`entity-options.ts:455-457`); two trucks share the same catalog name, distinguished only by an opaque id |
| Per-unit cards: condition, hours/km, fuel, service, driver | yes | partial | no | Machine dossier per selected machine (`equipment-desk.tsx:1428-1490`), fuel per machine (`protocol.ts:2936-2943`), service marker (`:1616-1660`), booking board (`:1862-1908`) |
| Shared bottleneck panel (elevator, bin, dryer) | partial | partial | no | Elevator queue and costs (`market-depth.tsx:398-446`), destination board (`destination-board.tsx:45-158`), dryer asset view (`protocol.ts:2946-2955`); nothing ties them to the second truck |
| With/without comparator | no | no | no | The season recap has no truck or equipment comparison (grep finds no truck/machine rows in `season-recap.tsx` or `season-recap.ts`) |
| Bottleneck-driven upgrade suggestion | no | no | no | `suggestions.ts` has harvest and sprayer-cleanup entries (`:113-136,321-344`) but no haul-capacity or equipment-purchase suggestion |
| Contained breakdown of one unit | partial | partial | no | Per-machine out-of-service/repair rows (`equipment-desk.tsx:1471-1481,1758-1791`) and work-order machine hold (`work-orders-desk.tsx:445-448`); no stalled-load flag or transfer action |
| Shared yard fuel check for two refuels | partial | partial | no | Yard level, capacity and quote (`protocol.ts:2917-2943`; `equipment-desk.tsx:862-1075`); refuel form has machine and litres (`action-fields.ts:1042`) |
| Compliance per load per truck | no | no | no | Engine GVW/axle/frost checks (`index.ts:405-488`); the haul form shows no weights (`action-fields.ts:692-697`) |
| Two-line receipt | partial | partial | no | Plan preview lists results (`plan-tray.tsx:104-123`); each action gets its own receipt (`action-dialog.tsx:883-982`), not one shared two-load ticket |
| State persists across save and year boundary | yes | yes | yes | Machines are persisted session state (`observation.ts:3639-3786`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No Two-truck Dispatch board: the only way to run two hauls together is staging two chores in the plan tray (`plan-tray.tsx:35-125`), with no lanes, ETA, queue or per-lane status.
- Unit names collide: both trucks are "Grain truck + trailer (25 short tons)" with different ids (`entity-options.ts:455-457`), so "Truck 1"/"Truck 2" is not the shared vocabulary the prompt requires.
- No shared constraints panel: elevator queue, bin space and dryer throughput are scattered (`market-depth.tsx:398-446`; `protocol.ts:2946-2955`) and never say "this caps your second truck".
- No with/without comparator: the season recap has no per-truck delivered bushels, fuel, maintenance or net.
- No upgrade suggestion: `suggestions.ts` never proposes a second truck, even when combines sit waiting.
- One breakdown is only desk-local: there is no stalled-load flag, transfer action or contractor option on the board.
- The parallel dispatch receipt does not exist: two separate receipts replace the shared two-line ticket.
- The purchase card does not show the bottleneck evidence or the honest "may not help" estimate; the shop only lists price and lead (`shop-dialog.tsx:246-311`).
- Compliance is per load but invisible, and the yard fuel check for two simultaneous refuels is not previewed.

## Proposed UX

- **Haul Capacity card** in Holdings: trucks busy, combines waiting, grain waiting, and a plain bottleneck banner - "Elevator queue is the limit: ~800 bu/day" - with the evidence behind it. Only when hauling is genuinely the limit does it offer `Add a second truck`.
- **Second-truck purchase card**: $45,000 new / $23,625 used / $1,012.50 per month lease, 7-day delivery, cash after, and an honest estimate - "likely +X bu delivered this harvest, may not help if the elevator queue is the bottleneck" - with the constraint that binds named.
- **Two-truck Dispatch board**: two lanes headed `Truck 1` and `Truck 2`, each with load, destination, ETA, queue wait, fuel and status. Lane pickers name the truck, bushels are bounded by the source lot and that unit's legal payload, and assigning the same truck twice is refused with the reason. A `Reassign` action swaps a load without losing grain.
- **Shared constraints panel**: elevator queue, bin space and dryer throughput, each with "this caps your second truck" and the bushel cost when true, plus a `Split between buyers` action from the same panel.
- **Per-unit cards**: condition, hours/km, fuel, service clock, driver and the unit's own ticket history.
- **With/without comparator** in the season recap: delivered bushels, fuel, maintenance and net for one versus two trucks, with the actuals beside the estimate made at purchase.
- **Breakdown containment**: the stalled lane is flagged while the other keeps working; the stalled load offers repair, contractor or transfer.
- **Shared receipt**: two load lines, two queue waits and two nets, with `Dispatch another pair`; each unit's ticket stays on its card.
- Primary flow: bottleneck banner -> compare with/without -> purchase card -> delivery -> two-lane board -> parallel dispatch -> shared ticket -> season comparator -> keep, sell or add dryer capacity.

## Data and server needs

- Project a stable per-unit ordinal or player-editable nickname ("Truck 1") into `MachineView`, so every lane and control can share it (`protocol.ts:2974-2976`).
- Expose the bottleneck evidence as typed data: trucks busy, combines waiting, grain waiting, elevator queue, bin headroom and dryer throughput per day.
- Add a throughput projection with its assumptions and an honest confidence label to the purchase preview; never present it as guaranteed.
- Add per-lane dispatch results to `haul_load` so one lane can fail while the other succeeds and keeps its load (`action-fields.ts:692-697`; `crop-haul.ts:372-448`).
- Project a with/without comparison from actual season totals per truck (delivered bushels, fuel, maintenance, net) rather than a UI estimate.
- Project shared yard fuel before two refuels and offer a delivery action when short (`protocol.ts:2917-2943`).
- Project the dealer auction quote per unit (hammer, commission, transport, lien, net).
- No new route: machines, elevators, storage and settlement already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- Each lane is its own tab stop group with a named heading ("Truck 1", "Truck 2"); the compare toggle is reachable after both lanes.
- Escape closes the dispatch sheet and returns focus to the lane it came from (`action-dialog.tsx:215-235` discipline).
- Two lanes read as "Truck 1: ...; Truck 2: ..." to a screen reader, and each lane control carries its truck name in its accessible name.
- Bottleneck states use text + icon, never colour alone.
- Reduced motion keeps ETA updates textual (`global.css:216`).
- At 360 px the two lanes stack as full-width cards with no horizontal overflow; 44 px targets on lane actions.
- Axe-clean for serious/critical violations on the dispatch board.

## Player mental model and learnability

- **Prerequisites:** the student has hauled grain with one truck and knows a bottleneck is the step everything else waits on.
- **Likely misconception:** a second truck always doubles throughput. If the elevator queue, bin space or dryer is the bottleneck, the extra truck idles, so the upgrade suggestion must name which constraint binds.
- **First success:** dispatch two loads in the same tick and see both lanes moving without the grain vanishing.
- **Teaching order:** read the bottleneck banner, compare with/without, buy, dispatch in parallel, then split between buyers.
- **Safe practice:** the with/without comparator is read-only, and a rejected dispatch leaves grain and the other truck untouched.

## Usability risks

- **Buying the truck when the elevator queue is the limit** - prevention: the shared constraints panel marks each cap with "this caps your second truck"; recovery: the comparator shows the honest delivered-bushels delta before the season.
- **Mixing up the two units** - prevention: distinct names and per-unit cards with their own condition, fuel and service clock; recovery: the board shows each load beside its truck.
- **One breakdown stalling the board** - prevention: the stalled load is flagged while the other lane keeps working; recovery: repair, contractor or transfer on the stalled load.
- **Trusting an optimistic throughput number** - prevention: the figure shows its assumptions and the queue wait is shared and visible; recovery: the season recap reconciles estimate to delivered bushels.
- **Dispatch appearing to succeed while one lane silently fails** - prevention: both lanes report their own result and a refused lane keeps its load with the reason; recovery: reassign to the other truck without losing grain.
- **A shared constraint shown as a bare number** - prevention: each cap names what it caps and how many bushels it costs ("elevator caps you at ~800 bu today"); recovery: split between buyers from the same panel.

## Emotional experience and pacing

- **Before:** frustration with a bottleneck, then curiosity about whether the upgrade pays.
- **During:** the pleasure of two lanes moving and the gentler tension of shared waits.
- **After:** vindication if the comparator proves the purchase; candid reassessment if it does not.
- **Peak and ending:** two simultaneous dispatches is the peak; the with/without verdict is the ending. Remove the smugness of an upgrade that only looked productive.

## Juice and feedback moments

- **Second unit delivered** (level 2): the second lane slides open on the dispatch board; reduced motion: lane appears instantly; sound: horn, opt-in.
- **Parallel dispatch** (level 2): both truck tokens leave together and both ETAs count to their settled values; reduced motion: static ETAs; sound: none.
- **Shared bottleneck banner** (level 1): a line links both trucks to the same elevator; reduced motion: same; sound: none.
- **Comparator toggle** (level 1): the with/without columns crossfade to the delta; reduced motion: instant swap; sound: none.

## Open questions

- Which constraint - elevator, bin or dryer - most often caps the second truck, and should the UI default to showing it first?
- Do two lanes stay readable on a small screen, or does the board need a stacked list view?
- Is a 7-day lead short enough that the bottleneck is still there when the truck arrives?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The second truck is a distinct unit with its own condition, fuel and service clock.
- [ ] Two hauls can be dispatched in the same tick from the board.
- [ ] Shared bottlenecks are shown, not hidden behind an optimistic throughput number.
- [ ] A one-truck breakdown leaves the other productive.
- [ ] The with/without comparison reports delivered bushels and cost honestly.
- [ ] Compliance checks apply per load per truck.
- [ ] No raw tool name, JSON or machine id appears on the board; the two units are named "Truck 1" and "Truck 2" everywhere, and their accessible names match.
- [ ] Each load's bushels are bounded by the source lot and the unit's payload, with units shown.
- [ ] The purchase deal - price or lease, delivery date, cash after - is visible before confirming.
- [ ] A parallel dispatch ends in a two-line receipt, and a refused lane keeps its load with the reason.
- [ ] At 360 px the lanes stack with no horizontal overflow and axe is clean on the board.

## Core dependencies (out of scope)

- Two independent machine ids, per-unit state and shared storage/elevator capacity are server-side.
- The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture.
- Distance fuel accounting and default bushel weights are core mechanics.
- Auction and lien settlement are core.
