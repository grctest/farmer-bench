# Stage 03 — Best and worst field conditions

## Stage question

Does the sprayer apply the mud/frost/forced wear multipliers, stop when grounded, debit 12 L/h from a 400 L tank, and treat high wind as a drift gate?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Night wear/fuel; drift tool |
| Reachable | Pass | source-verified | Soil context; weather wind |
| Executed | Pass | source-verified | Wear/fuel per order; drift at booking |
| Effective | Pass | source-verified | Condition/fuel; drift refusal |
| Observable & recoverable | Pass | source-verified | Status, notices, `get_drift_risk` |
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
| 12 L/h | `equipment.json:185`; `machinery-system.ts#fuelRateLPerHour` (`:770-790`) | source-verified | Confirmed |
| 400 L tank | `equipment.json:189` | source-verified | Confirmed |
| Fuel formula | `machinery.ts#machineFuelBurnL` (`:1458-1489`) | source-verified | Confirmed |
| Reserve | `machinery.ts#fuelBurnAgainstReserve` (`:1399-1419`) | source-verified | 5 L |
| Grounding | `machinery.ts:636, 705-707` | source-verified | <40 |
| Drift tolerance | `src/farmbench/engine/application-constraints.ts:33, 43-70` | source-verified | 0.35 |

## Full trace

- Tool: `spray_field`; work order.
- Engine: Night wear/fuel; drift at booking.
- Scheduler: `runTick`; activation gates.
- Observation: status, drift readout.
- Ledger / NAV: fuel post; resale recompute.
- Invariants: bounded.

## Source-verified specifics and gaps

- 400 L at 12 L/h ≈ 33 usable hours per tank.
- Wind affects the drift gate rather than fuel/wear; high wind is refused with `get_drift_risk`.
- No runtime probe.
