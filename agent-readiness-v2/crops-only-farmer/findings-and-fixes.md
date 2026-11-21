# Findings and fixes — strictly crops-only farmer (v2 re-analysis)

Severity-ranked findings from a current-code re-audit of the crops-only operational loop. "Probe-confirmed" means the behaviour was observed on seed 1 through `createRun` → `createSession` → `invokeTool` (or the built-in drivers) with the bundled Bun runtime; the rest are source-verified against current files. Every v1 finding (F-01…F-19) is restated with its current status and evidence, followed by new findings (N-01…N-05).

This re-analysis supersedes `agent-readiness/crops-only-farmer/findings-and-fixes.md`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Critical | still-open | `irrigate_field` crashes the next phase tick (water date invalid). | 3, 4 |
| F-03 | Critical | still-open | No fixed seed produces a positive 365-day crops-only margin. | 7 |
| N-01 | High | still-open (NEW) | Scripted driver never dries/hauls; grain sale rejected (`rejectedCropLots: 1`). | 5, 6, 7 |
| F-06 | High | still-open | `scheduleHaulBooking` is not a registered tool. | 6 |
| F-07 | High | still-open | `dry_run` bypasses night phase gating and mutates real state on crop tools. | 4, 6 |
| F-10 | High | still-open | `ELEVATOR_REJECTED` omits the drying recovery hint. | 2, 5, 6 |
| F-11 | Medium-High | still-open | `get_input_market` is a no-arg calculator returning `available: 0`. | 1, 2 |
| N-02 | Medium | still-open (NEW) | `dryGrainLot` does not regrade after moisture change. | 5 |
| N-03 | Medium | still-open (NEW) | `autoResumeDecision`/`autoResumePlan` never called by the scheduler; no resume tool. | 3 |
| N-04 | Medium | still-open (NEW) | `record_farm_plan` forbids re-filing, so variance cannot re-baseline. | 4 |
| F-14 | Medium | still-open | `standard` honours non-herd livestock-detail overrides (comparability). | 3, 7 |
| F-15 | Medium | still-open | `realism_v1` adds `supplyShocks` physics beyond documented scope. | 4, 7 |
| F-02 | Critical | FIXED | Same-day input orders no longer duplicate notice ids. | 2 |
| F-04 | High | FIXED | Plant binds a machine/operator or queues; no charged-but-unrun proposal. | 3 |
| F-05 | High | FIXED | Spray/fert/lime/irrigate now honour `machine_id`/`operator`. | 3, 4 |
| F-08 | High | FIXED | Settlement quality/grade now reaches cash in `sell_spot`. | 5, 6 |
| F-09 | High | FIXED | Grade table covers emitted grades with a safe default discount. | 5, 6 |
| F-12 | Medium-High | FIXED | Fallback schemas expose real arguments (`fieldId`, etc.). | 1, 4 |
| F-13 | Medium | FIXED | `start_work_order` rejects effect-bearing ops without `effectData`. | 3 |
| F-16 | Low | FIXED | Docs now name the live grade path. | 5, 6 |
| F-17 | Low | still-open | Generated crop schemas remain broad (cosmetic). | 1 |
| F-18 | Low | still-open | Dead/duplicate helpers remain (hygiene). | 5, 6 |
| N-05 | Low | still-open (NEW) | Duplicate `gradeDiscountCents` alias; `get_advice` unwired. | 6 |
| F-19 | Info | n-a | Verified working: reads, pendingInputs, settlement, 1460-tick clock. | all |

---

## Part A — v1 findings: current status and evidence

### F-01 — Critical — STILL OPEN — irrigation crashes the run

- **v1 claim:** `irrigate_field` → next `end_phase` throws `water.lastIrrigation date is invalid`.
- **Current evidence (probe-confirmed):** seed 1, `irrigate_field({field_id:'F-001',mm:10,machine_id:'utility_tractor_75',operator:'W-owner'})` → `OK`, order `WO-001` `irrigate_run`, `status:"active"`, both ids bound. Next `end_phase` **THREW** `water.lastIrrigation date is invalid`. Post-throw state: `lastIrrigationYearIndex:0`, `lastIrrigationDay:undefined`.
- **Root cause (current):** `src/farmbench/engine/water-rights.ts#normalizeWater:74-81` still writes `lastIrrigationYearIndex: yearIndex` without `lastIrrigationDay`. `optionalDate` in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-405` requires both-or-neither. The completion path `applyIrrigationWorkOrder` writes both correctly (`water-rights.ts:862-863`), so the fault is the earlier yearly normalization on each tick.
- **Fix:** In `normalizeWater`, set both fields: `lastIrrigationYearIndex: yearIndex, lastIrrigationDay: water.lastIrrigationDay ?? state.clock.day` (pass the current day into the helper), or omit the year-only write when no irrigation has occurred. Add a regression test: fresh run → `irrigate_field` → `end_phase` → no throw, and assert `water.rights[].usedMl` increases after completion. The built-in `crops_only` driver never irrigates, which is why the suite misses it.
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md), [stage-4-tending.md](stage-4-tending.md).

### F-02 — Critical — FIXED — duplicate notice ids on same-day orders

- **v1 claim:** two `order_input` calls in one day crash the next tick.
- **Current evidence (probe-confirmed):** seed 1, seed then `lime` in one morning → both `OK`; notices `["NOTICE-INPUT-ETA-0-1","NOTICE-INPUT-ETA-0-1-2"]`; `end_phase` succeeds. `src/farmbench/core/ids.ts#uniqueNoticeId` is applied at `src/farmbench/tools/registry/inputs.ts:268-269`. The same helper is used across inputs, markets, bees, livestock bedding, finance-upkeep, credit, labor, machinery, upkeep, succession, bin-entry, insurance, etc. (`agent-readiness/implementation-status.md` Third pass); regression `tests/unit/engine/tier0-notice-id.test.ts`.
- **Status:** FIXED since v1, verified. No work remaining.
- **Stage doc:** [stage-2-acquisition.md](stage-2-acquisition.md).

### F-03 — Critical — STILL OPEN — no profitable crops-only season

- **v1 claim:** no seed profitable; crops-only loses ~$36k more than no-op.
- **Current evidence (probe-confirmed):** seed 1 `crops_only` −$90,418.78, `scripted_farm_year` −$55,498.34, `noop_loop` −$54,186.55; all 1460 ticks, `outcome:"completed"`. `docs/reference/scripted-year-baseline.json:18-44` confirms all three reference seeds unprofitable. The gap is unchanged from v1 even though F-04/F-08/F-09 are fixed, so the residue is calibration, not those bugs (`README.md:7`, `lat.md/validity-evidence#Baselines`).
- **Fix:** after F-01/N-01, rebalance opening cash/acreage or the household draw/rent using defensible external economic data; then add a published profitability floor to `scripts/check-reference-year.ts`. No arbitrary local constant change.
- **Stage doc:** [stage-7-profit.md](stage-7-profit.md).

### F-04 — High — FIXED — charged-but-unrun proposed orders

- **v1 claim:** `plant_field` charged seed but left the order `proposed`, which the scheduler never ran.
- **Current evidence (source + probe):** `createPlantingWorkOrder` passes `{requireRunnable:true}` to `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:654-655`, zoned `:913-914`); the helper binds a runnable machine/operator or returns `QUEUED` (`src/farmbench/tools/registry-work-orders.ts:1376-1456`). Probe: `plant_field` with no machine/operator → `OK`, order `active`, `machineId:"chisel_plow_12ft"`, `operatorId:"W-owner"`. Regression: `tests/unit/runner/wave-b-capacity-workorders.test.ts` (Wave B).
- **Status:** FIXED since v1, verified.
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md).

### F-05 — High — FIXED — activation args ignored by non-plant work-order tools

- **v1 claim:** spray/fertilize/lime/irrigate ignored `machine_id`/`operator`.
- **Current evidence (source + probe):** all creation helpers call `maybeActivateCropWorkOrder` with `requireRunnable:true`: fertilize `registry-work-orders.ts:734-736`, spray `:1119-1121`, lime `registry-work-order-lime.ts:174-175`, irrigate `registry-work-orders.ts:1249-1251`. Probe: `irrigate_field` with ids → `active` with both bound.
- **Status:** FIXED since v1, verified. (Note: irrigation still crashes for the unrelated F-01 reason.)
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md), [stage-4-tending.md](stage-4-tending.md).

### F-06 — High — STILL OPEN — `scheduleHaulBooking` not exposed

- **v1 claim:** documented haul helper has no tool registration.
- **Current evidence (probe-confirmed):** both `scheduleHaulBooking` and `schedule_haul_booking` are NOT_REGISTERED in `TOOL_REGISTRY`; a call returns `UNKNOWN_TOOL`. Helper still internal at `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking`.
- **Fix:** register a `schedule_haul_booking` tool in `logisticsToolEntries` wrapping the helper, or correct the prompt and `lat.md/marketing-channels#Elevator and freight` to name `haul_load` / `schedule_delivery` / `sell_spot` with `scheduleHaul:true`.
- **Stage doc:** [stage-6-marketing.md](stage-6-marketing.md).

### F-07 — High — STILL OPEN — `dry_run` mutates and bypasses phase gating

- **v1 claim:** `dry_run` validated but ignored on crop tools and bypasses night gating.
- **Current evidence (source-verified):** `DRY_RUN_DOMAINS = {machinery, labor, markets, finance}` (`src/farmbench/tools/registry.ts:187-192`), so field-work/scheduler/inputs/storage tools are not wrapped by `withDryRun`. The dispatcher still skips `PHASE_NOT_ALLOWED` for `args.dry_run === true` (`src/farmbench/runner/dispatcher.ts:824-828`) and then calls `tool.invoke(session.run.state, ...)` on real state (`:1020`). The in-code comment claiming cloned-state previews is not implemented for these domains.
- **Fix:** at `invokeToolCore`, reject `dry_run:true` unless `toolAcceptsDryRun(name)`; never relax phase gating for previews; clone state for non-dry-run previews via `src/farmbench/tools/dry-run.ts#invokeDryRun`. Add a night-preview test asserting no mutation.
- **Stage doc:** [stage-4-tending.md](stage-4-tending.md), [stage-6-marketing.md](stage-6-marketing.md).

### F-08 — High — FIXED — settlement quality factors never reached cash

- **v1 claim:** `lot.valueCentsPerUnit`/`settledValueFactor` were book-only; `sellSpotLot` priced from market price.
- **Current evidence (source-verified):** `sell_spot` resolves `settledLotPriceCents` from `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, and grade (`src/farmbench/tools/registry/markets.ts:430-463`) and uses the resulting `effectivePrice` for settlement (`:508-524`). `src/farmbench/engine/market-sale-paths.ts#resolvedLotValue` (`:74-150`) applies an extended grade table; caller prices cannot override. Regression `tests/unit/tools/wave-b-premiums.test.ts`.
- **Status:** FIXED since v1, verified.
- **Stage doc:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md), [stage-6-marketing.md](stage-6-marketing.md).

### F-09 — High — FIXED — incomplete grade table

- **v1 claim:** `GRADE_DISCOUNTS` only had `US No. 1/2/3/sample` and helpers used `?? 0`.
- **Current evidence (source-verified):** `src/farmbench/engine/market-sale-paths.ts:21-36` now covers `grade_1`, `malting`, `A`, `high moisture`, `light test weight`, `feed`, `B`, `C`, `smoke_damaged`, `processing`, `sample`, plus the numbered US grades, with a safe `DEFAULT_GRADE_DISCOUNT = 0.05` (`:38-43`). The stale-after-drying sub-issue is now tracked separately as N-02.
- **Status:** FIXED since v1, verified (grade-table portion).
- **Stage doc:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md).

### F-10 — High — STILL OPEN — corn moisture gate blocks naive sale without a hint

- **v1 claim:** corn harvest moisture above the 22% gate is rejected; drying path not signposted.
- **Current evidence (source-verified):** `ELEVATOR_REJECTED` data at `src/farmbench/tools/registry/markets.ts:356-364` carries only `moisturePct` and `severeMoistureGatePct`. No `enablingTool`/`action` recovery hint. Catalog corn moisture 20-28% vs 22% severe gate is unchanged. The driver-level consequence is N-01.
- **Fix:** add `enablingTool:'manage_storage'`, `action:'dry_batch'`, and `targetMoisturePct` to the rejection data; surface predicted harvest moisture in `get_crop_guide`/`get_field_status` early.
- **Stage doc:** [stage-2-acquisition.md](stage-2-acquisition.md), [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md).

### F-11 — Medium-High — STILL OPEN — `get_input_market` is a calculator

- **v1 claim:** no-arg calculator returning `available: 0`.
- **Current evidence (probe-confirmed):** `get_input_market({})` → `{available:0,discountCents:0}`. Handler `src/farmbench/tools/registry/markets.ts:1476-1500` calls `inputAvailability`/`bulkDiscountCents` from defaulted numeric args.
- **Fix:** backfill from `context.catalog.products.products` and live inventory/cash to return per-product price, supplier, unit, stock, and ETA; keep the calculator as `quote_bulk_discount`. Cite `lat.md/machinery-labor#Inputs and upkeep`.
- **Stage doc:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-acquisition.md](stage-2-acquisition.md).

### F-12 — Medium-High — FIXED — status tools exposed only `action`

- **v1 claim:** ~11 status tools had `?? ['action']` schemas.
- **Current evidence (source + probe):** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:145-152` merges `COMMON_TOOL_ARG_KEYS` into every generated schema; `get_observation`/`scout_field` probe schemas include `fieldId`/`field_id`, `focus`, `crop`, etc. Regression `tests/unit/tools/wave-a-schema-fallbacks.test.ts`.
- **Status:** FIXED since v1, verified.
- **Stage doc:** [stage-1-orientation.md](stage-1-orientation.md), [stage-4-tending.md](stage-4-tending.md).

### F-13 — Medium — FIXED — effectless work orders

- **v1 claim:** `start_work_order` could create `irrigate_run` orders with no `effectData` that completed as no-ops.
- **Current evidence (probe-confirmed):** `start_work_order({operation:'irrigate_run',...})` → `VALIDATION_ERROR` with `reason:'irrigation requires irrigate_field with a depth (mm)'`, `enablingTool:'irrigate_field'`. `createOperationWorkOrder` requires `effectData` for `spray`/`plant`/`harvest`/`irrigate_run` (`src/farmbench/tools/registry-work-orders.ts:191-227`).
- **Status:** FIXED since v1, verified.
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md).

### F-14 — Medium — STILL OPEN — standard hash stability / livestock-detail override

- **v1 claim:** explicit `standard` flagged runs hash differently; `--livestock-detail individual` crashes at tick 2.
- **Current evidence (source-verified):** `src/farmbench/engine/run-config.ts#resolveLivestockDetail:111-126` still returns any valid override even for `rulesetId:'standard'` (comment at `:121-123`). A fresh probe of `createRun` with an explicit ruleset was not reproduced here (out of scope), but the config contract is unchanged. Relevant only if the crop agent passes rule flags; it breaks `lat.md/architecture#Rulesets and comparability`.
- **Fix:** reject non-`herd` `livestockDetail` when `rulesetId==='standard'` in `parseRunConfig` (`run-config.ts:194-201`), or keep `runConfig` out of hashed state deterministically.
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md), [stage-7-profit.md](stage-7-profit.md).

### F-15 — Medium — STILL OPEN — realism_v1 adds unannounced physics

- **v1 claim:** `realism_v1` system set gains `supplyShocks`.
- **Current evidence (source-verified):** `src/farmbench/engine/systems.ts#catalogSystemOptions:82-86` wires `createSupplyShockSystem` whenever `catalog.supplyShocks` is present. Documentation should state the difference or gate it behind an explicit flag; never compare rulesets on one leaderboard.
- **Fix:** document `supplyShocks` in `README.md` / `lat.md/architecture#Rulesets and comparability`, or gate it so realism changes only spatial/cohort fidelity.
- **Stage doc:** [stage-4-tending.md](stage-4-tending.md), [stage-7-profit.md](stage-7-profit.md).

### F-16 — Low — FIXED — doc/helper mismatch

- **v1 claim:** doc named the wrong helper for `sell_spot`'s grade path.
- **Current evidence:** `lat.md/marketing-channels#Elevator and freight:41` now names `gradeDiscountFromPriceCents` as the live rate-based path and labels the `elevator.ts` table a legacy lookup. The duplicate alias itself remains as N-05.
- **Status:** FIXED since v1 (doc), verified.
- **Stage doc:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md), [stage-6-marketing.md](stage-6-marketing.md).

### F-17 — Low — STILL OPEN — schema bloat / validation asymmetry

- **v1 claim:** crop tools expose ~180 generic keys; provider vs dispatch validation asymmetric.
- **Current evidence (probe-verified):** crop tool schemas still list ~100-130 keys from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), but the broad migration key set now validates known keys while tolerating aliases (`src/farmbench/runner/tool-validation.ts#validateToolArgs`). Cosmetic/hygiene now rather than a functional block.
- **Fix:** generate per-tool key sets from handler signatures and set `additionalProperties:false` consistently; add a schema-vs-handler parity test.
- **Stage doc:** [stage-1-orientation.md](stage-1-orientation.md).

### F-18 — Low — STILL OPEN — dead/duplicate code

- **v1 claim:** dead `drydownMoisture`/`moistureDiscountCents`, voided `soilCredit`, drying aliases.
- **Current evidence:** duplicates remain at `src/farmbench/engine/drying.ts:252-254` (`dryGrainBatch`/`dryBatch` aliases) and `gradeDiscountCents` at `elevator.ts:267` / `market-sale-paths.ts:56`. Hygiene only.
- **Fix:** remove dead aliases after confirming no external consumers (`api-manifest.json`, public barrels).
- **Stage doc:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md).

### F-19 — Info (n-a) — verified working

- Still working on seed 1: `get_field_status`, `get_crop_guide`, `get_action_capacity`, `get_observation().pendingInputs`/`opportunities`; `order_input` with valid ids; plant/harvest settling into `cropStand` and graded lots; `scout_field`/`soil_test`/`set_tillage_system`; `sell_product` crop redirect; `settle_elevator`/contracts/limit orders; 1460-tick clock. No fix required.

---

## Part B — New findings

### N-01 — High — STILL OPEN (NEW) — scripted grain sale still rejected; no crop revenue

- **Finding:** current `src/farmbench/runner/scripted.ts` has no `manage_storage`/`dry_batch` call and sells with bare `sell_spot({crop,quantity})` (`:551-554`); no `scheduleHaul` argument. Seed 1 `scripted_farm_year` reports `choresRejected: 1`, which maps directly to `rejectedCropLots` (`src/farmbench/runner/lifecycle-drivers.ts:651-668`, `scripted.ts:710-715`). The harvested grain is rejected at spot, so no crop revenue settles in the reference driver. This contradicts the "grain sale dry+haul fixed" statement in `agent-readiness/implementation-status.md` (F2 partial).
- **Fix:** before `sell_spot` in `scripted.ts:542-561`, dry any `bu` lot above the severe moisture gate via `manage_storage({action:'dry_batch', lotId, structureId, targetMoisturePct})` and sell with `scheduleHaul:true` in the evening. Re-run `bun run reference:check`; require `rejectedCropLots: 0` and a non-zero `crop_sales` ledger balance in all three reference seeds.
- **Stage docs:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md), [stage-6-marketing.md](stage-6-marketing.md), [stage-7-profit.md](stage-7-profit.md).

### N-02 — Medium — STILL OPEN (NEW) — drying does not regrade

- **Finding:** `src/farmbench/engine/drying.ts#dryGrainLot:217-243` spreads `...lot` and updates quantity/moisture/value but never recomputes `grade`, so a lot dried below the moisture gate keeps a `high moisture` grade and is discounted on sale.
- **Fix:** recompute `grade` from final `moisturePct` inside `dryGrainLot` (e.g. demote `high moisture` to `US No. 2`/`US No. 3` once safe). Add a regression test that a dried lot sells for at least as much as a clean lot of the same crop.
- **Stage doc:** [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md).

### N-03 — Medium — STILL OPEN (NEW) — paused-order auto-resume is unwired

- **Finding:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:330` is reached only via `autoResumePlan` (`:387-394`); grep shows `autoResumePlan` has no engine callers (only `public/engine.ts`, `public/engine-operations.ts`, `api-manifest.json` exports). The night scheduler never resumes eligible paused orders, and no tool exposes the resume gates. The agent only gets the alert text from `observe.ts:654-659`.
- **Fix:** call `autoResumePlan` from the night carry-over pass in `src/farmbench/engine/scheduler/index.ts#runScheduler`; expose a `resume_work_order` tool that re-checks `resumeConditionsMet` and activates an eligible paused order.
- **Stage doc:** [stage-3-work-orders.md](stage-3-work-orders.md).

### N-04 — Medium — STILL OPEN (NEW) — plan variance cannot re-baseline

- **Finding:** `src/farmbench/engine/farm-plan.ts#recordFarmPlan:103-105` returns `PRECONDITION_FAILED` if a plan for the current year exists, so a mid-season pivot cannot re-file the whole-farm plan and recompute variance (`lat.md/agent-readiness#Adaptive strategy-switching farmer`).
- **Fix:** key plans by `{yearIndex, revision}`, allow re-filing/amending within the year, and compute variance against the latest revision; or add an `amend_farm_plan` tool.
- **Stage doc:** [stage-4-tending.md](stage-4-tending.md).

### N-05 — Low — STILL OPEN (NEW) — duplicate alias and unwired advice

- **Finding:** `gradeDiscountCents` is defined twice with different signatures (`src/farmbench/engine/elevator.ts:267` and `src/farmbench/engine/market-sale-paths.ts:56`). Also, `src/farmbench/engine/commands.ts#executeCommand` has no live dispatcher caller, so `get_advice` produces no automatic operations-log entries (`lat.md/agent-readiness#Certified and ecosystem-services farmer`); this is intentional but worth noting for a crops agent that expects advice to log.
- **Fix:** remove the duplicate alias; if advice logging is desired, wire `executeCommand` from the dispatcher (design decision, not a crop blocker).
- **Stage doc:** [stage-6-marketing.md](stage-6-marketing.md).

---

## Recommended fix order (current)

1. **F-01** — irrigation date invariant (one-line helper fix + regression test). Restores a survivable full crop year.
2. **N-01 / F-10** — dry+haul in the scripted driver and an actionable `ELEVATOR_REJECTED` hint; makes crop revenue real.
3. **F-07** — enforce `dry_run` at the dispatcher boundary; stop silent state mutation.
4. **F-06 / F-11** — expose `schedule_haul_booking` and make `get_input_market` a real view; close agent-facing discovery gaps.
5. **N-02 / N-03 / N-04** — regrade on drying, wire auto-resume, allow plan re-filing.
6. **F-03** — rebalance fixed costs/acreage with external data and add a profitability floor once the economics clear it.
7. **F-14 / F-15 / F-17 / F-18 / N-05** — comparability, schema hygiene, and dead-code cleanup.
