# Stage 2 — Establishment (v4)

## Intended behavior

`lat.md/livestock.md#Apiary` and `prompts/06-honey-farmer.md` §3.2 require a discoverable way to acquire hives (`establish` or `place`), `requireStandPlan`/`parseHiveBriefing`/`upsertApiarySeam`, siting via `assessHiveSiting`/`geographyForageFactor`/`bloomBonusForField`, and no dead-end on a fresh farm.

## Current state

**Works (source-verified, runtime not re-probed).** `manage_bees establish` is present in the routed action set. `requireStandPlan` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts`) now names `enablingTool`/`standPlanId` and the `plan_move` action upserts the plan id, unblocking `place` (HF-2 fixed). `place` and `reposition` share `apiaryPlacementFactor()` from `src/farmbench/engine/bees.ts` (HF-13 fixed). `get_apiary_quality` exposes siting/forage fields from `src/farmbench/engine/apiary-quality.ts`. Same-day rationed input orders use `src/farmbench/core/ids.ts#uniqueNoticeId` (HF-3 fixed).

**Broken/missing.** No establishment dead end remains in current source. HF-19 residual: the `manage_bees` description still does not advertise `plan_move` or `stand_upkeep`, so the stand-plan recovery depends on the error message rather than the tool description (the error does name `plan_move`, partially mitigating).

## Fix

Enumerate `plan_move`/`stand_upkeep` and the other routed actions in the `manage_bees` description.

## Verdict

Establishment is reachable and the stand-plan gate is no longer a dead end.
