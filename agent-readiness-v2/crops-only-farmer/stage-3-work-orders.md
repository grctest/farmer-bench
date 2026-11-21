# Stage 3 — Work orders

Work orders are the only mutation path for crop field work (`lat.md/scheduler`). The v1 charged-but-unrun proposal and activation-argument defects are **FIXED**. The single remaining hard blocker is irrigation: an otherwise valid `irrigate_field` order crashes the next phase tick. Effectless `start_work_order` orders are now rejected.

## Intended behaviour (design)

- Create proposal → `activate_work_order` → scheduler completes → `WORK_ORDER_OPERATIONS` handler settles into state (`lat.md/scheduler#Work orders`, `lat.md/scheduler#Scheduling loop`).
- `createWorkOrder` / `advanceWorkOrder` / `completeWorkOrder` / `isOrderCoverageComplete` provide deterministic, acres-exact progress (`src/farmbench/engine/scheduler/work-orders.ts`, `lat.md/scheduler#Coverage and zones`, `lat.md/scheduler#Coverage encoding and zone commits`).
- Capacity is state-derived; charging work must not leave a `proposed` order that the scheduler never runs (`lat.md/scheduler#Crew capacity caveat`, `lat.md/tool-domains#Work-order tools`).
- Paused orders carry forward with bounded auto-cancel and explicit resume rules (`lat.md/scheduler#Carry-over and resume`).

## What works now (verified, seed 1 / source)

- `WORK_ORDER_OPERATIONS` includes the real crop operations `till`, `plant`, `fertilize`, `spray`, `irrigate_run`, `harvest`, `terminate_cover`, `haul`, etc. (`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`). Tool actions `lime` and `irrigate` map to `fertilize` (`effectData.kind:'lime_soil'`) and `irrigate_run`.
- **F-04 FIXED — no charged-but-unrun proposals.** `createPlantingWorkOrder` calls `maybeActivateCropWorkOrder(args, context, proposed, {requireRunnable:true})` (`src/farmbench/tools/registry-work-order-planting.ts:654-655`, zoned path `:913-914`). `maybeActivateCropWorkOrder` binds a runnable machine/operator or returns `QUEUED` instead of leaving a charged `proposed` order (`src/farmbench/tools/registry-work-orders.ts:1376-1456`). Probe: `plant_field({field_id:'F-001',crop:'corn_early',seed_units:10,frost_override:true})` with **no** machine/operator returned `OK`, order `WO-001` `status:"active"`, `machineId:"chisel_plow_12ft"`, `operatorId:"W-owner"`.
- **F-05 FIXED — activation args now honoured.** `fertilize` (`registry-work-orders.ts:734-736`), `spray` (`:1119-1121`), `lime` (`registry-work-order-lime.ts:174-175`), and `irrigate` (`:1249-1251`) all call `maybeActivateCropWorkOrder` with `requireRunnable:true`. Probe: `irrigate_field({field_id,machine_id:'utility_tractor_75',operator:'W-owner'})` → `OK`, order `status:"active"`, `machineId:'utility_tractor_75'`, `operatorId:'W-owner'`.
- **F-13 FIXED — effectless orders rejected.** `createOperationWorkOrder` requires `effectData` for `spray`/`plant`/`harvest`/`irrigate_run` (`registry-work-orders.ts:191-227`). Probe: `start_work_order({operation:'irrigate_run',...})` → `VALIDATION_ERROR` with `enablingTool:'irrigate_field'`.
- **F4 (implementation-status) FIXED — recovery alerts.** A proposed order surfaces `activate_work_order`; a `machine breakdown` pause names `repair_machine` then `activate_work_order`; a weather pause names `activate_work_order` (`src/farmbench/engine/observe.ts:654-659`).
- Planting and harvest settle for real: `applyCropWorkOrderCompletion` → `applyPlantCompletion` writes `fields[i].cropStand` (`src/farmbench/engine/crop-completion.ts`), and `applyHarvestCompletion` mints graded inventory lots (stage 5).
- `runScheduler` posts fuel/wear and calls settlement handlers (`src/farmbench/engine/scheduler/index.ts#runScheduler`); `start_work_order`/`activate_work_order`/`cancel_work_order`/`get_action_capacity` are registered (`src/farmbench/tools/registry/scheduler.ts`).

## What is broken or missing now

- **F-01 (Critical, still-open): `irrigate_field` crashes the run.** Probe (seed 1): `irrigate_field` → `OK`, order `WO-001` `irrigate_run`, `status:"active"`, both ids bound; then `end_phase` **THREW** `water.lastIrrigation date is invalid`. Root cause: `src/farmbench/engine/water-rights.ts#normalizeWater` (`:74-81`) writes `lastIrrigationYearIndex: yearIndex` but omits `lastIrrigationDay`; `optionalDate` in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-405` requires both-or-neither. The **irrigation completion path** correctly writes both (`water-rights.ts:862-863`), so the defect is isolated to the yearly normalization that runs first on the tick. The built-in `crops_only` driver never irrigates, so the regression suite misses it.
- **N-03 (Medium, still-open): paused-order auto-resume is unwired.** `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330`) is only reached through `autoResumePlan` (`:387-394`), which has **no engine callers** — it is exported via `public/engine.ts#autoResumePlan` and `api-manifest.json` only. The night scheduler never invokes it, and no tool exposes resume gates, so a paused order has no programmatic recovery path beyond the alert text.
- Coverage masks are correct but dormant in `standard` runs (no cellM/zones), so whole-field legacy progress is the normal path (`src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder`).
- **F-14 (Medium, still-open; out-of-scope):** `src/farmbench/engine/run-config.ts#resolveLivestockDetail:111-126` still honours a non-herd `livestockDetail` override for `standard`, which risks the documented "standard hashes unchanged" guarantee (`lat.md/architecture#Rulesets and comparability`).

## Exact fixes

1. **F-01** — In `src/farmbench/engine/water-rights.ts#normalizeWater` (`:74-81`), set both fields atomically: `lastIrrigationYearIndex: yearIndex, lastIrrigationDay: water.lastIrrigationDay ?? state.clock.day` (pass the current day in), or skip the year-only write when no irrigation has occurred. Add a regression test: fresh run → `irrigate_field` → `end_phase` → no throw, and assert `water.rights[].usedMl` rises after the order completes.
2. **N-03** — Call `autoResumePlan` from the night carry-over pass in `src/farmbench/engine/scheduler/index.ts#runScheduler` (or `carry-over.ts` night hook), feeding the existing resume context; add a `resume_work_order` tool that re-checks `resumeConditionsMet` and activates an eligible paused order.
3. **F-14** — Reject non-`herd` `livestockDetail` when `rulesetId === 'standard'` in `parseRunConfig` (`src/farmbench/engine/run-config.ts:194-201`).

## Evidence

Dispatcher probes `/tmp/opencode/probe-crops-crashes.ts` (F01/F04 blocks) and `/tmp/opencode/probe-crops-marketing.ts` (F13 block); source lines cited above checked against current files.
