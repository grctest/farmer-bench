# Stage 2 — Outage report

Can the agent report an outage, and is it bounded and modelled
(`report_grid_outage`, `MAX_OUTAGE_DAYS`)?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `report_grid_outage` (`src/farmbench/tools/registry/operations.ts:783`) |
| Reachable | Yes | Operations group |
| Executed | Yes | Calls `reportGridOutage` (`operations.ts:795`) |
| Effective | Yes | Sets `gridUp: false`, `outageDaysRemaining` (`power-system.ts:287-299`) |
| Observable | Yes | Returns `outageDaysRemaining`, `powerAvailable` (`operations.ts:800-809`) |
| Settled | Yes | Persisted power seam |
| Repeatable | Yes | `ALREADY_OUT` unless `extend` |

## Per-stage trace

- Bound: `MAX_OUTAGE_DAYS = 30`; a non-integer or out-of-range `days` is a
  `VALIDATION_ERROR` (`src/farmbench/engine/power-system.ts:111`, `249-255`).
- Duplicate guard: while already down and `extend` is false, returns
  `ALREADY_OUT` (mapped to `PRECONDITION_FAILED`) (`power-system.ts:258-267`;
  `operations.ts:813-817`).
- Cause is normalized to a known set (`power-system.ts:268-283`).
- Storm path: `reportStormGridOutage` derives `stormOutageDays` from severity,
  bounded to 1..30 (`power-system.ts:427-453`).

## What works

Outage reporting is bounded, persisted, cause-tagged and observable. It is not a
no-op.
