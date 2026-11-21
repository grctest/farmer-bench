# Findings and fixes — strictly crops-only farmer (v3 re-analysis)

Severity-ranked findings from a current-code re-audit of the crops-only operational loop. "Probe-confirmed" means the behaviour was observed on seed 1 through `createRun` → `createSession` → `invokeTool`, `listTools()`, or the built-in 365-day drivers with the bundled Bun 1.4.4 runtime; the rest are source-verified against current files. Every v1 finding (F-01…F-19) and v2 new finding (N-01…N-05) is restated with its current status, followed by the NEW v3 finding (N-06). This re-analysis supersedes the v1 and v2 findings files.

## Summary table (severity-ranked)

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-03 | Critical | still-open | No fixed seed produces a positive 365-day crops-only margin (seed 1 −$90,418.78). | 7 |
| F-01 | Critical | FIXED | `irrigate_field` no longer crashes the next tick (water date invariant). | 3, 4 |
| F-02 | Critical | FIXED | Same-day `order_input` calls no longer duplicate notice ids. | 2 |
| N-06 | High | NEW | `record_farm_plan amend:true` appends a same-year plan and crashes the next tick. | 4, 7 |
| N-01 | High | FIXED | Scripted driver now dries + hauls; `choresRejected: 0` on seed 1. | 5, 6, 7 |
| F-06 | High | still-open (advisory) | `scheduleHaulBooking` still not registered; capability reachable via other tools. | 3, 6 |
| F-07 | High | FIXED | `dry_run` gated and wrapped; no silent mutation or phase-gate bypass. | 4, 6 |
| F-10 | High | FIXED (residual) | `ELEVATOR_REJECTED` now carries a drying recovery hint. | 2, 5, 6 |
| F-04 | High | FIXED | Plant binds a machine/operator or queues; no charged-but-unrun proposal. | 3 |
| F-05 | High | FIXED | Spray/fert/lime/irrigate honour `machine_id`/`operator`. | 3, 4 |
| F-08 | High | FIXED | Settlement quality/grade now reaches cash in `sell_spot`. | 5, 6 |
| F-09 | High | FIXED | Grade table covers emitted grades with a safe default discount. | 5, 6 |
| F-11 | Medium-High | still-open | `get_input_market` is a no-arg calculator returning `available: 0`. | 1, 2, 6 |
| F-12 | Medium-High | FIXED | Fallback schemas expose real arguments. | 1, 4 |
| F-14 | Medium | still-open | Explicit `standard` + non-herd livestock detail crashes at tick 2. | 3, 7 |
| F-15 | Medium | FIXED | Catalog systems gated behind `realism_v1`. | 3, 4, 7 |
| N-02 | Medium | FIXED | `dryGrainLot` regrades after moisture change. | 5 |
| N-03 | Medium | FIXED | Auto-resume wired into scheduler; `resume_work_order` tool registered. | 3 |
| N-04 | Medium | REGRESSED | Plan re-baselining added but crashes — see N-06. | 4 |
| F-13 | Medium | FIXED | `start_work_order` rejects effectless `irrigate_run`. | 3 |
| F-16 | Low | FIXED | Docs name the live grade-settlement path. | 5, 6 |
| F-17 | Low | still-open | Generated crop schemas remain broad (cosmetic). | 1 |
| F-18 | Low | still-open | Dead/duplicate helpers remain (hygiene). | 5, 6 |
| N-05 | Low | still-open | Duplicate `gradeDiscountCents` alias; `get_advice` unwired. | 6 |
| F-19 | Info (n-a) | n-a | Verified working: reads, `pendingInputs`, settlement, redirect, 1460-tick clock. | all |

---

## Part A — v1 findings: current status and evidence

### F-01 — Critical — FIXED — irrigation crash
- **v1 claim:** `irrigate_field` → next `end_phase` throws `water.lastIrrigation date is invalid`.
- **Current evidence (probe-confirmed):** `irrigate_field({field_id:'F-001', mm:10, machine_id:'utility_tractor_75', operator:'W-owner'})` → `OK`, work order bound/queued; next `end_phase` → `OK`, no throw. `src/farmbench/engine/water-rights.ts#normalizeWater:74-91` now writes `lastIrrigationYearIndex: yearIndex, lastIrrigationDay: water.lastIrrigationDay ?? day`; the completion path also writes both (`water-rights.ts:879-880`). The half-date that tripped `optionalDate` (`invariants-sensing-marketing-water.ts:404`) no longer occurs.
- **Status:** FIXED since v2, verified. Keep a regression test (fresh run → irrigate → end_phase → no throw; `water.rights[].usedMl` increases).

### F-02 — Critical — FIXED — duplicate notice ids
- **Current evidence (probe-confirmed):** two same-day `order_input` calls (seed + fertilizer) → notices `NOTICE-INPUT-ETA-0-1` and `NOTICE-INPUT-ETA-0-1-2`; `end_phase` OK; `pendingInputs` lists both. `src/farmbench/core/ids.ts#uniqueNoticeId` applied at `src/farmbench/tools/registry/inputs.ts:269-270`.
- **Status:** FIXED, verified. No work remaining.

### F-03 — Critical — STILL OPEN — no profitable crops-only season
- **Current evidence (probe-confirmed):** seed 1 drivers (1460 ticks, `outcome:"completed"`): `noop_loop` opening 26,586,000¢ → terminal 21,178,013¢ (−$54,079.87); `crops_only` 26,538,000¢ → 17,496,122¢ (−$90,418.78); `scripted_farm_year` 26,586,000¢ → 20,951,406¢ (−$56,345.94). `docs/reference/scripted-year-baseline.json` confirms all three reference seeds unprofitable (`lat.md/validity-evidence#Baselines`).
- **Fix:** rebalance opening cash/acreage or fixed household draw/rent from defensible external economic data, then add a published profitability floor to `scripts/check-reference-year.ts`. No arbitrary local constant.

### F-04 — High — FIXED — charged-but-unrun proposed orders
- **Current evidence (source + probe):** `createPlantingWorkOrder` passes `requireRunnable:true` (`src/farmbench/tools/registry-work-order-planting.ts:728,1017`) to `maybeActivateCropWorkOrder` (`registry-work-orders.ts:1376`). Probe: `plant_field` without explicit machine/operator → `OK`, `status:"active"`, `machineId:"chisel_plow_12ft"`, `operatorId:"W-owner"`.
- **Status:** FIXED, verified.

### F-05 — High — FIXED — activation args ignored
- **Current evidence:** all non-plant creation helpers call `maybeActivateCropWorkOrder` with `requireRunnable:true` (`registry-work-orders.ts:734,1119`, `registry-work-order-lime.ts:174-175`). Probe: `irrigate_field` with ids → bound/queued work order with both ids.
- **Status:** FIXED, verified. (Irrigation no longer crashes for the F-01 reason.)

### F-06 — High — STILL OPEN (advisory) — `scheduleHaulBooking` not exposed
- **Current evidence (probe-confirmed):** `listTools()` shows `schedule_haul_booking` / `scheduleHaulBooking` NOT_REGISTERED; the helper is internal at `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking:175`. Mitigations now registered: `haul_load` (`logistics.ts:253`), `schedule_delivery` (`:450`), and `sell_spot scheduleHaul:true` (`scripted.ts:594`).
- **Fix:** register a `schedule_haul_booking` tool entry in `logisticsToolEntries`, or amend the prompt and `lat.md/marketing-channels#Elevator and freight` to name the supported tools. Downgraded from blocker to advisory because the capability is reachable.

### F-07 — High — FIXED — `dry_run` mutates / bypasses phase gating
- **Current evidence (probe-confirmed):** `src/farmbench/runner/dispatcher.ts:967` rejects `dry_run:true` unless `toolAcceptsDryRun(name)`. `DRY_RUN_DOMAINS` now includes `field_work` and `scheduler` (`registry.ts:191-202`), wrapped by `withDryRunEntries` (`:363-367`). Probe: `order_input` with `dry_run:true` → `VALIDATION_ERROR {path:'/dry_run', message:'dry_run is not supported for this tool'}`; `plant_field` with `dry_run:true` → domain `FROST_RISK` with `dryRun:true`, no mutation. The phase gate at `dispatcher.ts:1002-1022` still applies.
- **Status:** FIXED, verified.

### F-08 — High — FIXED — settlement factors never reached cash
- **Current evidence:** `sell_spot` resolves `settledLotPriceCents` from lot value/grade (`src/farmbench/tools/registry/markets.ts:42,442-452`; `market-sale-paths.ts#settledLotPriceCents:104`). Caller prices cannot override.
- **Status:** FIXED, verified.

### F-09 — High — FIXED — incomplete grade table
- **Current evidence:** `src/farmbench/engine/market-sale-paths.ts:21-43` covers `high moisture` (0.12), `light test weight` (0.08), `malting`, `feed`, `smoke_damaged`, etc., with `DEFAULT_GRADE_DISCOUNT = 0.05`. Stale-after-drying sub-issue is N-02 (now FIXED).
- **Status:** FIXED, verified.

### F-10 — High — FIXED (residual) — moisture gate blocks naive sale
- **Current evidence:** `ELEVATOR_REJECTED` data at `src/farmbench/tools/registry/markets.ts:363-376` now carries `enablingTool:'manage_storage'`, `action:'dry_batch'`, `targetMoisturePct`. Residual: `get_crop_guide` still lacks a field-specific predicted harvest moisture (stage 1).
- **Fix (residual):** surface `predictedHarvestMoisturePct` in `get_crop_guide`/`get_field_status` from `harvest-moisture.ts#estimateFieldHarvestMoisturePct`.

### F-11 — Medium-High — STILL OPEN — `get_input_market` is a calculator
- **Current evidence (probe-confirmed):** `get_input_market({})` → `{available:0, discountCents:0}`; handler at `src/farmbench/tools/registry/markets.ts:1620-1642` uses defaulted numeric args for `inputAvailability`/`bulkDiscountCents`.
- **Fix:** backfill from `catalog.products.products` and live inventory/scheduled orders to return per-product price, supplier, unit, stock, ETA; keep the calculator as `quote_bulk_discount`.

### F-12 — Medium-High — FIXED — status tools exposed only `action`
- **Current evidence:** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:148-152` merges `COMMON_TOOL_ARG_KEYS` (`:24`) into every generated schema.
- **Status:** FIXED, verified.

### F-13 — Medium — FIXED — effectless work orders
- **Current evidence:** `start_work_order` rejects `irrigate_run` without `effectData`, naming `irrigate_field` as the enabling tool (`registry-work-orders.ts:191-227`; `registry/scheduler.ts:244`).
- **Status:** FIXED, verified.

### F-14 — Medium — STILL OPEN — standard hash stability / livestock override
- **Current evidence (probe-confirmed):** `createRun({seed:'1', rulesetId:'standard', livestockDetail:'individual'})` advanced 8 phases → `TypeError: herd H-001 animal H-001-A0001 is invalid`. `resolveLivestockDetail` still returns any valid override for standard (`run-config.ts:111-126`). Out of the crops-only persona's scope but breaks `lat.md/architecture#Rulesets and comparability`.
- **Fix:** reject non-herd `livestockDetail` when `rulesetId === 'standard'` in `resolveRunConfig` (`run-config.ts:190-202`), or keep `runConfig` out of hashed state deterministically.

### F-15 — Medium — FIXED — realism_v1 unannounced physics
- **Current evidence:** `src/farmbench/engine/systems.ts#catalogSystemOptions:68-77` now returns `{}` unless `rulesetId === 'realism_v1'`; equipment/supplyShocks/ecosystem catalog systems are only wired for realism. Standard no longer gains `supplyShocks`.
- **Status:** FIXED, verified.

### F-16 — Low — FIXED — doc/helper mismatch
- **Current evidence:** `lat.md/marketing-channels#Elevator and freight:41` names the live rate-based grade path and labels the `elevator.ts` table a legacy lookup; `sell_spot` uses `settledLotPriceCents`. Duplicate alias tracked as N-05.
- **Status:** FIXED (doc), verified.

### F-17 — Low — STILL OPEN — schema bloat / validation asymmetry
- **Current evidence:** generated crop schemas still list ~100–130 keys from `COMMON_TOOL_ARG_KEYS` merge; `validateToolArgs` tolerates aliases. Cosmetic/hygiene now.
- **Fix:** generate per-tool key sets from handler signatures; add a schema-vs-handler parity test.

### F-18 — Low — STILL OPEN — dead/duplicate code
- **Current evidence:** `drying.ts:254-256` (`dryGrainBatch`/`dryBatch` aliases) and duplicate `gradeDiscountCents` (`elevator.ts:267`, `market-sale-paths.ts`) remain. Hygiene only.
- **Fix:** remove after confirming no external consumers (`api-manifest.json`, public barrels).

### F-19 — Info (n-a) — verified working
- Reconfirmed on seed 1: `get_field_status`, `get_crop_guide`, `get_action_capacity`, `get_observation().pendingInputs`/`opportunities`; `order_input` with valid `product` ids; plant/harvest settling into `cropStand` and graded lots; `scout_field`/`soil_test`/`set_tillage_system`; `sell_product` crop redirect; `settle_elevator`/contracts/limit orders; 1460-tick clock. No fix required.

---

## Part B — v2 new findings: current status

### N-01 — High — FIXED — scripted grain sale rejected
- **Current evidence (probe-confirmed):** `src/farmbench/runner/scripted.ts:563-595` dries wet lots via `manage_storage {action:'dry_batch', ...}` and sells with `sell_spot {..., scheduleHaul:true}`. Seed-1 `scripted_farm_year`: `choresRejected: 0` (v1/v2 had `rejectedCropLots: 1`). Crop revenue settles; the margin is still negative for F-03 reasons.
- **Status:** FIXED, verified.

### N-02 — Medium — FIXED — drying does not regrade
- **Current evidence:** `src/farmbench/engine/drying.ts#dryGrainLot:218-256` recomputes `grade: grainGradeAfterDrying(lot.grade, estimate.targetMoisturePct)` at `:244`.
- **Status:** FIXED, verified.

### N-03 — Medium — FIXED — paused-order auto-resume unwired
- **Current evidence:** `autoResumePlan` is called by the night scheduler (`src/farmbench/engine/scheduler/index.ts:1089`), `autoResumeDecision` by the scheduler tool group (`registry/scheduler.ts:898,1029`), and `resume_work_order`/`get_work_order_resume`/`set_resume_conditions` are registered (`registry/scheduler.ts:849,924,986`).
- **Status:** FIXED, verified.

### N-04 — Medium — REGRESSED — plan variance cannot re-baseline
- **Current evidence:** the v2 gap (no re-filing) was addressed by adding an `amend:true` path (`farm-plan.ts:112-118,141-143`; tool `registry/farm-plan.ts:27,46`), but that path now crashes the run — see N-06. The capability is therefore still not safely available.
- **Status:** REGRESSED; resolved by fixing N-06.

### N-05 — Low — STILL OPEN — duplicate alias / unwired advice
- **Current evidence:** duplicate `gradeDiscountCents` (`elevator.ts:267`, `market-sale-paths.ts`) remains; `src/farmbench/engine/commands.ts#executeCommand` still has no live dispatcher caller (`get_advice` produces no automatic operations-log entry). Intentional for advice; cosmetic for the alias.
- **Fix:** remove the duplicate alias; wire `executeCommand` only if advice logging becomes a product decision.

---

## Part C — NEW v3 finding

### N-06 — High — NEW (probe-confirmed) — farm-plan amend crashes the run
- **Finding:** `record_farm_plan` with `amend:true` returns `OK` but appends a second plan for the current year. `recordFarmPlan` builds the new plan with the same `yearIndex` plus `revision`/`supersedes` (`src/farmbench/engine/farm-plan.ts:129-153`, append at `:152`), but `assertFarmPlanState` enforces one plan per crop year (`years.has(plan.yearIndex)` at `src/farmbench/engine/state/invariants-extra.ts:1321,1325`) and throws `TypeError: farm plan ${plan.id} is invalid` at `:1340`.
- **Reproduction (seed 1):** `record_farm_plan {plannedRevenueCents:1000000,...,acreageByEnterprise:{corn:40}}` → `OK` (`FARMPLAN-0-1`); `record_farm_plan {..., plannedRevenueCents:1200000, amend:true}` → `OK` (`FARMPLAN-0-2`, `revision:1`, `supersedes:'FARMPLAN-0-1'`); next `end_phase` → `TypeError: farm plan FARMPLAN-0-2 is invalid` (stack: `invariants-extra.ts:1340` → `assertStateInvariants` → `runScheduler` → `runTick` → `endPhase`). A single plan with no amend advances fine.
- **Impact:** a crops agent that records and then re-baselines a whole-farm plan mid-season terminates the run before profit. This is a regression introduced by the post-v2 fix for N-04.
- **Exact fix:** reconcile the amend feature with the invariant. Preferred: in `assertFarmPlanState` (`invariants-extra.ts:1313-1345`), replace flat `years.has(plan.yearIndex)` uniqueness with uniqueness on `(yearIndex, revision ?? 0)` and require exactly one current (un-superseded) plan per year; then have `farmPlanVariance` (`farm-plan.ts:172`) select the latest current revision for the year. Alternative: make `recordFarmPlan` replace the prior same-year plan instead of appending.
- **Regression test:** file plan → amend → `end_phase` → no throw; assert variance reflects the amended numbers and the archive contains a single current plan for the year.
- **Stage docs:** [stage-4-tending.md](stage-4-tending.md), [stage-7-profit.md](stage-7-profit.md).

---

## Recommended fix order (current)

1. **N-06** — reconcile farm-plan amend with the one-plan-per-year invariant; restores a survivable season for a planning agent (regression of N-04).
2. **F-03** — rebalance fixed costs/acreage with external economic data and add a profitability floor once the economics clear it.
3. **F-11 / F-06** — make `get_input_market` a real catalog-backed view and expose `schedule_haul_booking` (or correct the documented tool names); close agent-facing discovery gaps.
4. **F-14** — reject non-herd livestock detail for `standard` and restore standard-hash comparability.
5. **F-10 residual / F-17 / F-18 / N-05** — early harvest-moisture guidance, schema hygiene, dead-code cleanup, duplicate alias.
6. Preserve all FIXED items with regression tests (F-01, F-02, F-04, F-05, F-07, F-08, F-09, F-12, F-13, F-15, N-01, N-02, N-03).
