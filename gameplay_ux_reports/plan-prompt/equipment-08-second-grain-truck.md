# Second grain truck - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-08-second-grain-truck.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - a second truck can exist as another machine and the plan tray can batch two haul calls in one round, but there is no two-lane dispatch board, shared-bottleneck view or with/without comparison to prove the purchase pays.

## What the prompt asks for

- Acquire a second truck (new/used/lease, 7-day lead) and dispatch two hauls in parallel.
- Prove the parallelisation claim economically with a with/without comparison.
- Keep each unit's identity, wear, fuel, service and compliance separate.
- Expose shared bottlenecks: elevator queue, bin capacity, dryer capacity.
- Make one truck's breakdown a contained event, not a full harvest stop.
- Check both refuels against shared yard supply.
- Two drivers when needed, with a contractor quote if short.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a second truck | partial | partial | no | `buy_machine` generic form; both units are machine records |
| Per-unit cards (condition, fuel, service) | no | partial | no | `holdings-card.tsx#machineRows` lists each machine with condition/down only |
| Two hauls in one tick | partial | partial | no | `plan-tray.tsx` batches up to 12 calls; each haul still needs its own delivery booking |
| Two-lane dispatch board | no | no | no | No board component |
| Shared bottleneck panel | no | no | no | Queue, bin and dryer state are not projected together |
| With/without comparator | no | no | no | No season recap or comparison surface |
| One-unit breakdown containment | partial | partial | no | Server-side per machine; UI shows "down" per row |
| Two drivers / contractor quote | partial | partial | no | `workforce-panel.tsx` lists workers; contractor tools are generic |

## Gaps

- Nothing distinguishes "Truck 1" and "Truck 2" as a fleet with roles; Holdings is a flat machine list.
- The plan tray can hold two hauls, but the delivery-booking dependency makes the batch likely to fail without an explanation.
- No shared-constraint view exists, so the second truck may sit idle behind an elevator queue with no feedback.
- There is no economic comparison of one vs two trucks: delivered bushels, fuel, maintenance and net.
- Yard fuel supply is not shown as a shared resource when refuelling both units.
- Driver availability and the two-driver requirement are not tied to dispatch.

## Proposed UX

- **Haul Capacity card** on the harvest board: "hauling is your bottleneck" with a Second truck upgrade suggestion when trucks are busy and combines wait.
- **Two-truck dispatch board**: two lanes with load, destination, ETA, queue wait, fuel and status; a bottleneck banner when both wait on the same elevator.
- **Shared constraints panel**: elevator queue, bin space and dryer throughput, each with a "this caps your second truck" note where true.
- **Per-unit cards**: condition, hours, fuel, service clock and driver.
- **With/without comparator** at season end: delivered bushels, fuel, maintenance and net for one vs two trucks.
- Primary flow: bottleneck card -> buy second truck (cost, 7-day lead, "may not help if the queue is the bottleneck") -> delivery -> dispatch board -> two loads -> shared waits -> season comparator.

## Data and server needs

- Extend `TurnContext.machines` with per-unit payload, fuel, km, service and assigned driver; type it in `src/_elysia/app/src/protocol.ts`.
- Project elevator queue, bin capacity and dryer throughput into a shared `logistics` view (the haul result already computes receiving capacities and queue wait).
- Return per-haul results separately in the turn result so the board can attribute each lane's wait and ticket.
- Add a season-recap projection (delivered bushels and costs per truck) or compute the comparator client-side from the journal/inbox history.
- Keep seed redaction; no new route is required.

## Accessibility

- Two lanes read by screen reader as "Truck 1: ...; Truck 2: ...".
- Bottleneck states use text + icon, not color.
- Keyboard path across lanes and per-unit cards; reduced motion keeps ETA updates textual.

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
