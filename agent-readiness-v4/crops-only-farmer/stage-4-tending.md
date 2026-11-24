# Stage 4 — Tending (v4)

## Intended behavior

`lat.md/crops.md` and `prompts/03-crops-only-farmer.md` §3.4 require scouting, pest/disease pressure, label checks/REI, weather windows, `manage_water_ops`, `set_tillage_system`, cover crops/rotation and a farm plan that can be re-baselined.

## Current state

**Works.** Scouting, soil tests, spray/label/REI checks, water ops and tillage actions are registered and mutate state (`src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/engine/crop-operations.ts`). `dry_run` gating covers these domains (F-07). The post-v3 farm-plan fix makes re-baselining safe: `src/farmbench/engine/farm-plan.ts#recordFarmPlan:94-156` requires `amend:true` to have a previous plan and attaches `revision`/`supersedes`; `src/farmbench/engine/state/invariants-extra.ts#assertFarmPlanState:1314-1368` now permits multiple revisions with exactly one current (un-superseded) plan per year. **N-06 and N-04 (REGRESSED) are FIXED** — the v3 `amend:true` next-tick crash is gone at source level.

**Broken/missing.** F-10 residual: no field-specific `predictedHarvestMoisturePct` in `get_crop_guide`/`get_field_status` (helper exists at `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:24`). F-17/F-18: broad generated schemas and dead/duplicate aliases (`src/farmbench/engine/drying.ts`, `src/farmbench/engine/elevator.ts`) remain hygiene. N-05: `src/farmbench/engine/commands.ts#executeCommand` still has no live dispatcher caller (`get_advice` produces no automatic operations-log entry — intentional for advice).

## Fix

Surface predicted harvest moisture; trim schema keys from handler signatures; remove duplicate `gradeDiscountCents`; keep `executeCommand` advisory unless logging becomes a product decision.

## Verdict

Tending is fully functional and farm-plan amendments are now safe; only guidance/hygiene residuals remain.
