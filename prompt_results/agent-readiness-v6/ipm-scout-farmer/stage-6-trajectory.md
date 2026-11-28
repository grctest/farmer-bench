# Stage 6 — Trajectory

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
Live completed-order resistance in `fieldMoaResistance` versus `projectResistanceTrajectory`; same-mode streak resets, under-dose/tank-mix increments, gate thresholds, multi-season persistence, projection caller.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | projection tool registered once. | source-verified |
| Reachable | projection advisory; live resistance from work orders. | source-verified |
| Executed | `fieldMoaResistance` reads completed orders. | source-verified |
| Effective | resistance gate derived from persisted orders. | source-verified |
| Observable/recoverable | projection visible in status. | source-verified |
| Settled/durable | resistance persists across seasons. | source-verified |
| Repeatable/economical | rotation resets streaks. | source-verified |

## Complete trace
- **Tool/action and schema:** projection/status tools.
- **Handler:** `tools/registry/field-work-resistance.ts` entries.
- **Engine mutation:** none for projection.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** completed orders carry `modeOfAction`.
- **Observation/alert:** projection surfaced.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/engine/agronomy.ts#fieldMoaResistance; src/farmbench/engine/pests.ts#projectResistanceTrajectory:815; src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray; src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision.

## Positive path
Rotate modes and assert streak reset in live resistance and projection.

## Negative / guard path
Repeat same mode; assert gate blocks at threshold.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
