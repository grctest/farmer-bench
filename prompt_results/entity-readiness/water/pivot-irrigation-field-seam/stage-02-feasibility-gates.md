# Stage 2 — Feasibility gates

**Verdict: partially functional — one inert sub-gate (SF-02)** (source-verified).

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `irrigate_field`, `schedule_irrigation`, `schedule_fertigation` share `assertIrrigationOrderGates` |
| Reachable | PASS | order-time and completion-time gates both live |
| Executed | PASS | `checkIrrigationFeasibility:360-490` returns `NO_WATER_RIGHT`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `WELL_CAPACITY_EXCEEDED`, burst code before any soil/ledger write |
| Effective | PARTIAL | physical gates work; setback efficacy always 1 because distances unseeded (SF-02) |
| Observable/recoverable | PASS | specific codes; `setback_unknown` order-time notice; state unchanged on rejection |
| Settled/durable | PASS | no posting on rejection |
| Repeatable | PASS | state-derived clock |

`droughtSeverityForState` is applied at order time; `frostGuardActiveOn` is the canonical guard predicate. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `water-rights.ts#checkIrrigationFeasibility / #pipeBurstIrrigationGate`, `community.ts#waterSetbackGate`. No dispatcher probe, live provider, `bun test` or full suite was run.
