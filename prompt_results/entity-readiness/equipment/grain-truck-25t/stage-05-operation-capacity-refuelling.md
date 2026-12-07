# Stage 5 - Operation, capacity, buffers and refuelling

## Stage question

Does the truck burn 0.35 L/km from a 300 L tank, is elevator queue wait a real time cost, does `refuel` draw from the 2,000 L yard tank with a 5 L reserve, are the diesel quote and bulk tiers applied, and is a fuel outage gated with an actionable refuel path while litres/km/cents stay integers?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `refuel` registered once. |
| Reachable | Pass | source-verified | 300 L tank; yard tank in opening. |
| Executed | Pass | source-verified | Night draws distance fuel; refuel mutates. |
| Effective | **Partial** | source-verified | Distance fuel charges one-way per load. |
| Observable & recoverable | Pass | source-verified | `FUEL_RESERVE_LOW`; dry pause. |
| Settled & durable | Pass | source-verified | Persisted. |
| Repeatable & economical | Pass (technical) | source-verified | Integer quantities. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 0.35 L/km, 300 L | `equipment.json:261,274` | committed-artifact | Confirmed |
| Distance burn | `src/farmbench/engine/machinery-system.ts:800-835` | source-verified | Wired |
| Queue cost live | `src/farmbench/engine/elevator.ts:173` (`elevatorQueueCost`), consumed `registry/logistics.ts:1069`; `markets-tool-sell-spot.ts:698` | source-verified | Wired |
| `elevatorQueueWaitMinutes` dead | `src/farmbench/engine/storage-logistics.ts:745` (no production caller) | source-verified | Dead helper |
| Reserve 5 L / yard 2,000 L | `src/farmbench/engine/machinery.ts:1298,1292` | source-verified | Confirmed |
| Diesel quote/bulk | `machinery.ts:1276-1360` | source-verified | Wired |

## Full trace

- Public tool: `refuel`, `haul_load`, `sell_spot`.
- Handler: shared diesel quote; yard FIFO + delivery; queue cost at the elevator.
- Engine mutation: tank write on progress; queue wait priced against the offer.
- Scheduler/Night: dry tank pauses.
- Observation: `FUEL_RESERVE_LOW`.
- Ledger/NAV: diesel postings; freight.

## Source-verified specifics

- The live queue math is `elevatorQueueCost`/`elevatorQueueWaitHours` in `elevator.ts`, which computes wait from queued bushels and the unloading rate and charges idle cost.

## Gaps

- **T25-F01 (Medium)**: distance fuel is one-way per load; the return trip is not charged.
- **T25-F03 (Low)**: `elevatorQueueWaitMinutes` duplicates the queue concept with no caller.
