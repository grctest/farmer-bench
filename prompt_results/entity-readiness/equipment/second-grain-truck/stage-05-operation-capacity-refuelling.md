# Stage 5 - Operation, capacity, buffers and refuelling

## Stage question

Does each truck burn 0.35 L/km from its tank and share the elevator queue, can two trucks refuel without overdrafting the 2,000 L yard tank, are the diesel quote/bulk tiers applied, and does adding the second truck relieve rather than merely re-order the queue?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `refuel` registered once. |
| Reachable | Pass | source-verified | Yard tank shared. |
| Executed | Pass | source-verified | Refuel draws yard FIFO per call. |
| Effective | **Partial** | source-verified | Distance fuel one-way per load. |
| Observable & recoverable | Pass | source-verified | `FUEL_RESERVE_LOW`; dry pause. |
| Settled & durable | Pass | source-verified | Persisted. |
| Repeatable & economical | **Unproven** | source-verified wiring | Queue wait priced per offer. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Yard 2,000 L, reserve 5 L | `src/farmbench/engine/machinery.ts:1292,1298` | source-verified | Confirmed |
| Yard draw FIFO, delivery for shortfall | `src/farmbench/tools/registry/machinery-logistics.ts:938-1047` | source-verified | Wired |
| Yard capacity guard | `machinery-logistics.ts:945-959` | source-verified | Wired |
| Queue cost live | `src/farmbench/engine/elevator.ts:173`; `registry/logistics.ts:1069` | source-verified | Wired |
| Distance burn | `src/farmbench/engine/machinery-system.ts:800-835` | source-verified | Wired |

## Full trace

- Public tool: `refuel`, `haul_load`.
- Handler: each refuel call draws the shared yard stock; a concurrent shortfall schedules a delivery.
- Engine mutation: per-truck tank; yard inventory decreases.
- Observation: `FUEL_RESERVE_LOW`.

## Source-verified specifics

- The yard tank is a single shared 2,000 L pool, so two trucks can exhaust it and trigger a next-morning delivery; the guard refuses an over-capacity restock.

## Gaps

- **S2-F02 (Medium)**: one-way distance per load.
- **S2-F04 (Low)**: dead `elevatorQueueWaitMinutes`.
