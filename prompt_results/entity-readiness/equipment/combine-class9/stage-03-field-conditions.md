# Stage 3 - Best and worst field conditions

## Stage question

Under mud (>= 0.85 water), frozen ground (< 2 C) or a forced untrafficable field, does `applyMachineWear` apply the multipliers, does `machineGrounded` stop impossible work, does `machineFuelBurnL` debit 45 L/h against the 700 L tank, and does rock ingestion cost 25,000 c plus two downtime days?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather context from the field seam. |
| Reachable | Pass | source-verified | Trafficability disclosed by field status. |
| Executed | Pass | source-verified | Night pass computes wear/fuel/breakdown. |
| Effective | Pass | source-verified | Condition, tank and order state change. |
| Observable & recoverable | Pass | source-verified | `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`. |
| Settled & durable | Pass | source-verified | Persisted fields. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic RNG. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts:276-306` | source-verified | Confirmed |
| Mud 2.5 / frozen 1.6 / forced 1.5 | `machinery.ts:173-216` | source-verified | Confirmed |
| Cold multiplier 4 vs warm 0.5 | `machinery.ts:181`; `machinery-system.ts:449-451` | source-verified | Confirmed (prompt says 2) |
| Grounding < 40 | `machinery.ts:636,705` | source-verified | Wired |
| 45 L/h | `equipment.json:233`; `machinery.ts:1458` | committed-artifact | Wired |
| 700 L tank | `equipment.json:247` | committed-artifact | Confirmed |
| Rock 25,000 c + 2 days | `harvest.ts:501,517` | source-verified | Wired |

## Full trace

- Public tool: `harvest_field` etc.
- Engine mutation: Night machinery pass (`machinery-system.ts:370-531`) applies weather, fuel draw and wear; `applyMachineWear`.
- Scheduler/Night: pauses a dry/grounded order.
- Observation: notices.
- Ledger/NAV: fuel posting; wear moves resale.
- Invariants: tank <= capacity; condition 0..100.

## Source-verified specifics

- The 45 L/h rate is 40% higher than the class-7 32 L/h, so the 700 L tank buys fewer hours than the tank-size ratio suggests (700/45 = 15.6 h vs 500/32 = 15.6 h - equal endurance).

## Gaps

- **C9-F04 (Low)**: cold multiplier is 4, not the prompt's 2.
