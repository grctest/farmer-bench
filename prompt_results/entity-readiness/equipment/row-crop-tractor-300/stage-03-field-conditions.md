# Stage 03 — Best and worst field conditions

## Stage question

Does the 300 hp tractor apply the mud/frost/forced multipliers, stop when grounded, and debit 26 L/h against a 500 L tank?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Night wear/fuel pass |
| Reachable | Pass | source-verified | Soil context |
| Executed | Pass | source-verified | Wear/fuel per order |
| Effective | Pass | source-verified | Condition/fuel/mud stats change |
| Observable & recoverable | Pass | source-verified | Status + notices |
| Settled & durable | Pass | source-verified | Persisted |
| Repeatable & economical | Pass | source-verified | Bounded |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Mud ×2.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:172-216`) | source-verified | Confirmed |
| Frost ×1.6 | `machinery.ts:174-179, 199-212` | source-verified | Confirmed |
| Forced ×1.5 | `machinery.ts:186-189, 213-215` | source-verified | Confirmed |
| Cold multiplier | `machinery.ts:181`; `src/farmbench/engine/machinery-system.ts:449-451` | source-verified | 4 / 0.5 |
| Wear formula | `machinery.ts#applyMachineWear` (`:276-306`) | source-verified | Confirmed |
| 26 L/h | `equipment.json:77`; `machinery-system.ts#fuelRateLPerHour` (`:770-790`) | source-verified | Confirmed |
| 500 L tank | `equipment.json:82` | source-verified | Confirmed |
| Fuel formula | `machinery.ts#machineFuelBurnL` (`:1458-1489`) | source-verified | Confirmed |
| Reserve | `machinery.ts#fuelBurnAgainstReserve` (`:1399-1419`) | source-verified | 5 L |
| Grounding | `machinery.ts:636, 705-707` | source-verified | <40 |
| Grounded pause | `machinery-system.ts:345-353, 544-555` | source-verified | Confirmed |

## Full trace

- Tool: work order.
- Engine: Night wear/fuel.
- Scheduler: `runTick`.
- Observation: status/notices.
- Ledger / NAV: fuel post; resale recompute.
- Invariants: bounded.

## Source-verified specifics and gaps

- 500 L at 26 L/h gives ~19 usable hours per tank.
- Prompt says cold multiplier 2; source is 4 (RC300-07, Low).
- No runtime probe.
