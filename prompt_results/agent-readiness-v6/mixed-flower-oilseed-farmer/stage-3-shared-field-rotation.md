# Stage 3 — Shared field and rotation

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `record_crop_plan` and history tools exist | `src/farmbench/engine/crop-plan.ts#recordCropPlan`, `src/farmbench/engine/field-history.ts#withFieldHistory` |
| Reachable | Partial | flower crop plans are refused as non-bushel | `src/farmbench/engine/crop-plan.ts:167`, `:309-311` |
| Executed | Pass | harvest writes field history once per crop year | `src/farmbench/engine/crop-completion.ts:1562-1571` |
| Effective | Partial | rotation penalty is generic; no flower-specific rule | `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#yearsSinceHistoryCrop` |
| Observable/recoverable | Pass | tight sunflower sequence visible before planting for oilseed | `#rotationDiversityIndex` |
| Settled/durable | Pass | history rows persisted |
| Repeatable/economical | Not verifiable | no probe | — |

## Trace
- **Tool/schema:** crop plan with crop id, acres.
- **Registration/availability:** the tool is available, but the flower plan is rejected with `NON_BUSHEL_LOT_CODE` because the enterprise budget is per-bushel.
- **Handler:** `recordCropPlan`.
- **Engine mutation:** none for a rejected flower plan; history written at flower final cut.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** field history rows; `assertHistoryAndGradedLots`.
- **Observation/alert:** rotation acceptance readout.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/crop-plan.ts#recordCropPlan`.

## Stage verdict
**Partially functional.** The flower block cannot be entered into the pre-season crop plan (it is refused as a bunch crop), so shared rotation planning only sees it after a final cut. Finding MX-01.
