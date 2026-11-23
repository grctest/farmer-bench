# Stage 6 — Wiring

The prompt's suspected seam was that `stoneBruiseDockagePct` and `rockIngestionOutcome` might be advisory exports that `crop-completion.ts` never wires into quality or repair settlement. That suspicion is **disproved for the two named helpers**: `crop-completion.ts` imports and calls both at harvest, with real lot-value/quantity and cash effects. The true dead code is one seam down — the production *source* of stone load, the trap-engagement input, and the published combined grading-factor family are all unwired or test-only, so the wired helpers fire on a permanently empty input.

## What works

- Imports are real: `crop-completion.ts:44` imports `rockIngestionOutcome` from `harvest.ts`; `:63-69` imports `compactionUplift`, `STONE_SENSITIVE_CROPS`, `soilClassYieldMultiplier`, `stoneBruiseDockagePct`, and `stoneDamageProbability` via `soil.ts` (re-export block `soil.ts:1308-1318`).
- Calls are real: `stoneBruiseDockagePct` at `:893-895` (into `settledValueFactor` `:1067-1069` and quantity `:1081-1085`), `rockIngestionOutcome` at `:970-974` (report `:1129-1131` and cash ledger `:1218-1247`), `stoneDamageProbability` at `:1219`, `soilClassYieldMultiplier` at `:491`, `compactionUplift` at `:683` and in `crop-operations.ts:1095`. This is live work-order completion (`applyCropWorkOrderCompletion`), reached from the harvest tool path (`tools/registry-work-order-harvest.ts:354-361` → `registry/field-work.ts#harvest_field:432-439`). [[lat.md/crops#Crop development]]
- The picker path is wired too: `stone_pick` work orders reduce `field.stoneLoad` by one class (`crop-operations.ts:1182-1206`) and the zone-aware commit mirrors it (`scheduler/zone-commit.ts:154-162`); `stone_pick` is a declared operation (`scheduler/work-orders.ts:27`, `catalog/equipment.ts:21`).

## What is broken or missing for an AI agent

- **`initialStoneLoadForTexture` has no live caller.** The helper that "gives the stone dockage/damage/stone_pick tree a real production source" (`soil-grading.ts:142-159`) is imported only by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:34,286`. No `createSoil`/farm initializer calls it, so `field.stoneLoad` is `undefined` on a fresh farm and every consumer above sees zero. This is the decisive wiring gap. (F-01)
- **No tool creates a `stone_pick` work order.** The work-order creation tools are `plant_field`, `spray_field`, `irrigate_field`, `fertilise_field`, `harvest_field`, `start_work_order`, etc. (`tools/registry/field-work.ts:149-432`, `tools/registry/scheduler.ts`); `hire_contractor` validates only 9 services with no `stone_pick` (`machinery.ts:56-66,871-887`). So even a stony field could not be picked through the public surface — the picker path is engine-only/scripted. (F-01)
- **No trap writer.** `rockTrapEngaged`/`rockTrap.engaged` are validated but never written by a tool (stage 4), so the `trapEngaged` branch of the live `rockIngestionOutcome` call is unreachable. (F-02)
- **The published grading-combination helpers are dead.** `compactionYieldFactor` (`soil-grading.ts:125-130`), `stoneQualityFactor` (`:162-170`), `limeStalenessYieldFactor` (`:270-272`) and `soilGradingQualityFactor` (`:288-296`) are called only by each other and by `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,285-309`. `evaluateEnvironmentalLenses` (`runner/lifecycle-drivers.ts:718-723`) likewise has no caller anywhere (only `environmentalLensCounterfactual` is unit-tested at `tests/unit/scoring/environmental-quality.test.ts:114-115`). (F-07)
- **Simulation systems do not consume stone/rock.** The canonical tick order (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/systems.ts#createStandardSystems`) contains agronomy, machinery, markets and finance systems, but none advances a stone-load or rock-downtime seam; stone effects appear only inside harvest completion, so there is no per-tick observability or mitigation loop. [[lat.md/simulation#Tick ordering]]

## How to fix

- Call `initialStoneLoadForTexture(field.soil.texture, seededDraw)` in the farm/field creation path (using the dedicated RNG stream, [[lat.md/simulation#Determinism]]), persisting a 0..3 integer; add a seeded assertion that seed 1 opens with at least one stony root-crop field.
- Register a `stone_pick` work-order tool (or add `operation: 'stone_pick'` to a validated `perform_field_work` tool) and add `rockTrapEngaged` to `harvest_field` plus a trap-engage action, so both branches of the live helpers are agent-reachable.
- Either route `soilGradingQualityFactor` into `applyCropWorkOrderCompletion`'s `settledValueFactor` (replacing the hand-rolled `stoneDockage`) or delete the dead members; wire `evaluateEnvironmentalLenses` into a validity/driver band or remove it.
- Add a seeded integration test that goes tool-only (`createRun` → `invokeTool('harvest_field')` → `invokeTool('sell_spot')`) on a stony field and asserts dockage and rock cash in the result.

## Evidence

Source-verified caller traces: `crop-completion.ts:44,63-69,491,683,893-895,970-974,1067-1085,1129-1131,1218-1247`; `harvest.ts:261-289`; `soil-grading.ts:125-130,142-159,162-170,173-182,185-188,270-272,288-296`; `soil.ts:1308-1318`; dead callers in `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts:33-37,286,285-309` and `tests/unit/scoring/environmental-quality.test.ts:114-115`; `runner/lifecycle-drivers.ts:718-723`; `tools/registry/field-work.ts:149-432`; `tools/registry/machinery.ts:56-66,871-887`. Runtime seeded probe unavailable, see folder README. [[lat.md/agent-readiness]]
