# Stage 6 — Trajectory (IPM scout farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
Live completed-order resistance in `fieldMoaResistance` versus `projectResistanceTrajectory`: same-mode streak resets, under-dose/tank-mix increments, gate thresholds, multi-season persistence, live callers for projections.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Resistance read/projection tools registered. | source-verified |
| Reachable | Projection requires history/mode inputs from state. | source-verified |
| Executed | `fieldMoaResistance:300` reads completed orders; `resistanceFactorAfterSpray:1527` applies increments; `projectResistanceTrajectory:815` calls the same helper. | source-verified |
| Effective | Live gate uses completed orders; projection shares arithmetic but is advisory. | source-verified |
| Observable/recoverable | `get_field_status` exposes resistance; enabling tools for under-dose gaps. | source-verified |
| Settled/durable | Resistance factors persist across seasons; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Projection read-only; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** resistance status read, projection tool (`pests.ts#projectResistanceTrajectory:815`).
- **Registration/availability:** field-work-resistance/observability entries; `TOOL_REGISTRY:579`.
- **Handler:** resistance read handlers.
- **Engine mutation:** none for projection; live resistance written by spray completion.
- **Scheduler/Night caller:** projection has no state-mutating caller by design; arithmetic parity with live gate confirmed at `pests.ts:841`.
- **Persisted state/invariants:** mode streaks/under-dose markers; `assertStateInvariants:115`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** none.
- **Exact symbols:** `src/farmbench/engine/agronomy.ts:300,1146`; `src/farmbench/engine/application-constraints.ts:1527`; `src/farmbench/engine/pests.ts:815,841`; `src/farmbench/tools/registry/field-work-resistance.ts:36,102`.

## Positive path
Rotate modes across sprays; assert streak resets and projection matches live resistance.

## Negative / guard path
Repeat same-mode under-dose sprays; assert increments and a threshold block; no caller-authoritative mode labels are trusted.

## Findings raised in this stage
None. H-40-1 concerns degree-day advice, not resistance arithmetic.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`. Historical stage analysis above is retained; no runtime probe was run.
