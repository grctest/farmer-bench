# Stage 3 — Work orders

## Intended behavior

Every field operation is a work order: the agent creates a proposal, activates it (or it queues), the capacity-bounded scheduler advances it, and a completion handler settles real state. `lat.md/scheduler#Work orders` enumerates `WORK_ORDER_OPERATIONS` and `createWorkOrder`/`advanceWorkOrder`/`completeWorkOrder` (`work-orders.ts:15,344,791,1053`); `#Coverage and zones` defines coverage masks and `isOrderCoverageComplete` (`:938`); `#Scheduling loop` and `#Crew capacity caveat` describe `runScheduler` binding machines/operators. `lat.md/crops#Crop development` says `applyCropWorkOrderCompletion` settles plant/spray/fertilize/harvest (`crop-completion.ts:1160`), and `lat.md/crop-operations#Operation handlers` says `applyFieldOperationCompletion` handles field ops (`crop-operations.ts:888`). `lat.md/tool-domains#Work-order tools` requires a `proposed` order never be silently paid for without running.

## What works now

Seed-1 probes and current source confirm:

- `plant_field({field_id:'F-001', crop:'corn_early', seed_units:10, frostOverride:true})` returned `OK` with work order `WO-001`, `status:"active"`, `machineId:"chisel_plow_12ft"`, `operatorId:"W-owner"` — a runnable machine/operator was auto-bound. The binding path uses `requireRunnable:true` (`src/farmbench/tools/registry-work-order-planting.ts:728,1017`) into `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1376`). **F-04 is FIXED** — no charged-but-unrun proposal.
- `spray_field`, `fertilise_field`, `apply_lime`, and `irrigate_field` all call `maybeActivateCropWorkOrder` with `requireRunnable:true` (e.g. `registry-work-orders.ts:734,1119`, `registry-work-order-lime.ts:174-175`). **F-05 is FIXED.**
- `start_work_order` rejects effectless `irrigate_run` without `effectData` (`registry-work-orders.ts:191-227`); `activate_work_order`, `pause_work_order`, `cancel_work_order`, `reorder_work_order`, `get_action_capacity` are registered (`registry/scheduler.ts:149,244,263,283,329,369`). **F-13 is FIXED.**
- `irrigate_field({field_id:'F-001', mm:10, machine_id:'utility_tractor_75', operator:'W-owner'})` returned `OK` with a bound/queued order, and the following `end_phase` **completed without throwing**. `src/farmbench/engine/water-rights.ts#normalizeWater:74-91` now writes both `lastIrrigationYearIndex` and `lastIrrigationDay: water.lastIrrigationDay ?? day`. **F-01 (v1/v2 critical run-ending crash) is FIXED and probe-verified.**
- `resume_work_order`, `get_work_order_resume`, and `set_resume_conditions` are registered (`registry/scheduler.ts:849,924,986`), and `autoResumePlan` is now called by the night scheduler (`src/farmbench/engine/scheduler/index.ts:1089`). **N-03 is FIXED.**

## What is broken or missing now

- **F-06 (High, still-open but advisory): `scheduleHaulBooking` is still not a registered tool.** `listTools()` on seed 1 shows `schedule_haul_booking` / `scheduleHaulBooking` NOT_REGISTERED; the helper remains internal (`src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking:175`). However the capability is now reachable through `haul_load` (`:253`), `schedule_delivery` (`:450`), and `sell_spot` with `scheduleHaul:true` (the scripted driver uses the last, `scripted.ts:594`). Downgraded from a functional blocker to an advisory naming mismatch.
- **F-14 (Medium, still-open; out of persona scope): explicit `standard` + `livestockDetail:'individual'` still crashes at tick 2.** Probe: `createRun({seed:'1', rulesetId:'standard', livestockDetail:'individual'})` → `TypeError: herd H-001 animal H-001-A0001 is invalid`. `resolveLivestockDetail` still returns any valid override for standard (`src/farmbench/engine/run-config.ts:111-126`). A crops agent that passes rule flags hits this; it breaks `lat.md/architecture#Rulesets and comparability`.
- **F-15 (Medium, FIXED): realism_v1 supply-shock physics is now properly gated.** `catalogSystemOptions` (`systems.ts:68-77`) wires equipment/supplyShocks/ecosystem catalog systems only for `realism_v1`; `standard` no longer gains the extra `supplyShocks` system. The v2 comparability finding is resolved.
- Work-order completion is real: plant/spray/fertilize/harvest settle through `crop-completion.ts#applyCropWorkOrderCompletion` and `applyFieldOperationCompletion`; coverage masks and proportional zone effects are implemented (`work-orders.ts#isOrderCoverageComplete`, `zone-commit.ts#zoneFactor`). No open functional defect found in the settlement path this pass.

## Exact fixes

1. **F-06:** either register a `schedule_haul_booking` tool entry in `logisticsToolEntries` wrapping `scheduleHaulBooking` (args: `lotId`/`fieldId`, `destination`, `day`), or formally amend `prompts/03-crops-only-farmer.md` stage 6 and `lat.md/marketing-channels#Elevator and freight` to name `haul_load` / `schedule_delivery` / `sell_spot scheduleHaul:true` as the supported surface.
2. **F-14:** in `resolveRunConfig` (`run-config.ts:190-202`), reject non-`herd` `livestockDetail` when `rulesetId === 'standard'`, or keep `runConfig` out of hashed state deterministically. Add a regression test for `createRun` with explicit standard flags advancing 2 ticks.
3. Keep the F-01 fix asserted by a regression test: fresh run → `irrigate_field` → `end_phase` → no throw, and assert `water.rights[].usedMl` increases after the order completes (the built-in `crops_only` driver never irrigates, so the suite would otherwise miss it).
