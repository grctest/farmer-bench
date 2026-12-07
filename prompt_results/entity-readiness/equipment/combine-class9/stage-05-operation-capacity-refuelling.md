# Stage 5 - Operation, capacity, buffers and refuelling

## Stage question

Does the combine burn 45 L/h from a 700 L tank, hold 420 bu, draw `refuel` from the 2,000 L yard tank with a 5 L reserve, apply the shared diesel quote and bulk tiers, and gate a full tank or fuel outage with an actionable path while keeping quantities integer?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `refuel`, `unload_grain` registered once. |
| Reachable | Pass | source-verified | 700 L tank; yard tank and bin in opening. |
| Executed | Pass | source-verified | Night draws fuel; refuel/unload mutate. |
| Effective | Pass | source-verified | Tank and grain tank move. |
| Observable & recoverable | **Fail (partial)** | source-verified | Grain tank level not published until refusal. |
| Settled & durable | Pass | source-verified | Persisted; ledger once. |
| Repeatable & economical | Pass (technical) | source-verified | Integer quantities. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 45 L/h, 700 L | `equipment.json:233,247` | committed-artifact | Confirmed |
| 420 bu tank | `equipment.json:235` | committed-artifact | Confirmed |
| Reserve 5 L / yard 2,000 L | `src/farmbench/engine/machinery.ts:1298,1292` | source-verified | Confirmed |
| Diesel quote + bulk | `machinery.ts:1276-1360` | source-verified | Wired |
| Elevator +20 c/L | `machinery.ts:1295` | source-verified | Wired |
| Full tank gate | `scheduler/machine-capability.ts:316-329` | source-verified | Wired |
| Unload | `machinery-logistics.ts:592-757` | source-verified | Wired |

## Full trace

- Public tool: `refuel`, `unload_grain`.
- Handler: shared diesel quote (`machinery-logistics.ts:796`); yard FIFO + delivery for shortfall (`:938-1047`); unload with bin capacity (`:662-725`).
- Engine mutation: tank write; grain-tank decrement.
- Scheduler/Night: dry tank pauses.
- Observation: `FUEL_RESERVE_LOW`, `GRAIN_TANK_UNLOADED`, `GRAIN_TANK_FULL` at refusal.
- Ledger/NAV: diesel postings.

## Source-verified specifics

- Endurance is 700/45 = 15.56 h, essentially identical to the class-7 500/32 = 15.63 h; the larger tank mostly offsets the higher burn.

## Gaps

- **C9-F02 (Medium)**: grain tank level/capacity absent from `get_machinery_status`.
