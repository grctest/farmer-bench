# Stage 6: amendment (rotation-planner, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Effect | Evidence |
|---|---|---|---|---|
| Executed | `record_farm_plan amend:true` | `tools/registry/farm-plan.ts:46` → `engine/farm-plan.ts#recordFarmPlan` | whole-farm re-baseline with `supersedes` + variance | source-verified |
| Reachable (gap) | `record_crop_plan amend` | `tools/registry/field-work.ts:1405-1419` | per-field plan cannot be revised through the public tool | source-verified |
| Durable | `assertFarmPlanState`, `assertTillageState` | `engine/state/invariants-extra.ts` | revisions survive tick/phase/year | source-verified |

## Trace

Whole-farm amendment works: `record_farm_plan amend:true` re-baselines the current year with a `supersedes` link and publishes variance through `farmPlanVariance` (`engine/farm-plan.ts`). The per-field `record_crop_plan` handler, however, builds `recordCropPlan(...)` from field/crop/acres/yield/cost/price only and does not forward `amend`, `supersedes` or a bounded `revision`, though `recordCropPlan` itself supports them (`engine/crop-plan.ts`) — R-04 (Medium). Actual planting/history diverges transparently from the plan because plans are assumption-only. No runtime probe was executed.

Finding link: [R-04](../findings-and-fixes.md#r-04--record_crop_plan-does-not-forward-amend-or-revision-fields).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
