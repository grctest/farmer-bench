# Stage 3 — Off-target drift

Does drift from a neighboring spray reach adjacent hives?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | Spray booking. |
| Registration/availability | Reachable | `src/farmbench/tools/registry/field-work.ts`. |
| Handler | Live | `driftOffTarget` (`src/farmbench/engine/application-constraints.ts:463-469`). |
| Engine mutation | Live | Gate at `:531` and `:1495`. |
| Scheduler/Night caller | Live | Nightly bee drift draw `src/farmbench/engine/bees.ts:1115-1160`. |
| Persisted state/invariants | Live | `lastDriftExposureOrdinal`, `driftExposureFactor` (`bees.ts:1419-1434`). |
| Observation/alert | Live | `driftExposureFactor` in view (`observe-views.ts:2766-2768`). |
| Ledger/NAV | Indirect | Colony health loss and standing hit. |

## Per-stage trace

- `driftOffTarget(windMph, windTowardSensitive)` returns true only when wind is toward a sensitive target and speed is at/above `DRIFT_MIN_WIND_MPH` (`src/farmbench/engine/application-constraints.ts:463-469`).
- In the bee system, `beeDriftExposureFactor` uses wind speed/direction, the spray field, the colony's placement and its standoff (`BEE_DRIFT_STANDOFF_M`: yard 1200 m, near_bloom 450 m, spray_adjacent 90 m; `src/farmbench/engine/bees.ts:187-191`, `:1115-1127`).
- A seeded draw against `spray_drift_exposure_probability` (0.1, `apiary.json:29`) decides whether drift health loss (`spray_drift_health_loss_points` = 5, `apiary.json:30`) lands (`bees.ts:1128-1158`).
- Coordination suppresses the draw (`!coordinated`, `:1135`).

## Notes

- Drift is direction-aware and placement-aware; `spray_adjacent` hives have the smallest standoff and therefore the highest exposure. No gap.
