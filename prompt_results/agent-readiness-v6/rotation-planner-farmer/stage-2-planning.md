# Stage 2: planning (rotation-planner, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `record_crop_plan`, `set_tillage_system`, `get_field_budget`, `record_farm_plan` | `tools/registry/field-work.ts`, `tools/registry/farm-plan.ts`, `engine/crop-plan.ts`, `engine/farm-plan.ts` | M/A/E | source-verified |
| Executed | `recordCropPlan`, `cropPlanBudget`, `latestCropPlan` | `engine/crop-plan.ts` | bounded assumption-only record | source-verified |
| Executed (parity) | `recordFarmPlan amend:true` | `tools/registry/farm-plan.ts:46` | whole-farm re-baseline | source-verified |
| Reachable (gap) | per-field `amend` | `tools/registry/field-work.ts:1405-1419` builds `recordCropPlan(...)` from field/crop/acres/yield/cost/price only | no `amend`/`supersedes`/`revision` forwarded | source-verified |

## Trace

`invokeTool` → `fieldWorkToolEntries` → `recordCropPlan` persists a caller-assumption budget keyed by field/crop/year, and `get_field_budget` reads the latest plan; `set_tillage_system` records whole-field strategy; `record_farm_plan` is a separate whole-farm surface that DOES forward `amend:true` (`farm-plan.ts:46`). Numeric/unit integrity is validated, but plan IDs/revisions are not exposed by the per-field tool — R-04. Caller yields/prices remain assumptions, never engine truth.

Finding link: [R-04](../findings-and-fixes.md#r-04--record_crop_plan-does-not-forward-amend-or-revision-fields).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) R-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
