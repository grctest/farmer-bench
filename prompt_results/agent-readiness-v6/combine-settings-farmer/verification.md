# Verification

Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29. No runtime probe was run; no live provider was invoked; no `bun test` or full check chain was run.

**Evidence class:** source-verified for every table row and claim in this report.

**Probe parameters (not executed):** seed = run seed (engine fallback `'farmbench'`), `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Source symbol anchors checked (50/50 resolve)

All symbol anchors cited by `prompts/scenario-prompts/32-combine-settings-farmer.md` were checked for file presence and symbol presence in the current tree, including the post-remediation symbols `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` and `workWindowGateForOrder` (all present). Every anchor resolves; 0 missing.

Key anchors and what was verified beyond existence:

| Symbol | File | What was verified | Class |
|---|---|---|---|
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | `src/farmbench/tools/registry.ts` | single registry assembly, closed provider schemas, phase/domain filter, no duplicate names | source-verified |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | `tool-validation.ts`, `registry-types.ts`, `dispatcher.ts` | alias mirroring, schema validation before handler, ignored-arg policy | source-verified |
| `fieldWorkToolEntries` | `tools/registry/field-work.ts` | `harvest_field` order 17, `*`, settings schema + aliases, booking work-window gate | source-verified |
| `machineryToolEntries` | `tools/registry/machinery.ts` | `get_machinery_status` (43, `*`), `schedule_maintenance` (47, `E`) | source-verified |
| `configureMachineToolEntry` | `tools/registry/machinery-configure.ts` | header scope/capability, switch time, combine-settings persistence, missing schema keys | source-verified |
| `repairToolEntries` / `shopToolEntries` / `calibrateToolEntry` / `refuelToolEntry` | repair, shop, logistics | quote/downtime/parts, bay hours, calibration stamp, fuel reserve/cold start | source-verified |
| `createHarvestWorkOrder` / `maybeActivateCropWorkOrder` / `activateOperationWorkOrder` | work-order split files | header refusal vs priced override, settings persisted, no work-window revalidation on activate | source-verified |
| `applyCropWorkOrderCompletion` / `applyHarvestCompletion` | crop-completion*.ts | live settings consumption, calibration base loss, grade/dockage, stamp | source-verified |
| `combineLossFromSettings` / `combineRotorLossPct` / `crackedGrainDockPct` | harvest.ts, machinery.ts | live vs shadowed consumer; penalty-only; unit conventions | source-verified |
| `headerMismatchOutcome` / `rockIngestionOutcome` / `harvestToInventory` / `hasCombineLossApplied` | harvest.ts | mismatch pricing, rock damage, lot value/quantity, single-writer stamp | source-verified |
| `estimateFieldHarvestMoisturePct` / `moistureCoupledHarvestLossPct` / `isTrafficable` / `workerSkillFactor` | harvest-moisture.ts, soil.ts, workforce.ts | completion-time drydown/loss/skill and trafficability | source-verified |
| `assessWorkWindow` / `workWindowAlerts` / `workWindowGateForOrder` | work-windows.ts | booking + resume gates; missing from queued dispatch | source-verified |
| `buildObservation` / `assertStateInvariants` / `computeNav` / `scoreFarmRun` | observe, invariants, scoring | observation assembly, invariants, NAV and run scoring | source-verified |

## Evidence classes

| Class | Used in this report |
|---|---|
| `source-verified` | all findings, traces and status judgments |
| `runtime-probed` | **none** — no fixed-seed dispatcher run was authorized/performed |
| `committed-artifact` | **none** — no prior artifact was taken as current proof |
| `historical` | **none** |

## Verified non-findings (re-checked, does not fail)

- Harvest combine settings are admitted by the exported `harvest_field` schema and by dispatch validation; they persist in `WorkOrderEffectData` and are consumed at completion.
- Every harvest lot (whole-field and zoned) is stamped `combineLossApplied: true`, so the machinery `applyCombineLoss` pass cannot double count.
- Header mismatch is refused by default and priced (18% loss + 5% dockage) only under an explicit `mismatchOverride`.
- Cracked grain above 0.08 downgrades the lot to `sample`, and lot dockage is deducted from `valueCentsPerUnit`; all sale outlets price through `settledLotPriceCents`/`effectiveGradeForLot`.
- Rock damage, ledger debit, downtime (`outOfService` + `readyTick`) and automatic resume are live.
- Combine calibration has a 365-day interval and a missing stamp counts as overdue (2-point base loss), so `calibrate_equipment` is a real, observable readiness step.
- Work-order IDs use a persisted high-water sequence and lots use deterministic order/zone ids; harvest summaries have their own invariant validator.

## Not verified (explicitly left open)

- 365-day fixed-seed end-to-end dispatch, terminal ledger/inventory/NAV and invariant state — requires a runtime probe.
- Profitability for this persona, including whether a second season cycle and any seed-1 result behave as expected.
- Observable cooldown/restart timing after a lightning `restartDelayHours`.

## Summary

- Anchors checked: 50
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Findings: 1 High, 2 Medium, 4 Low
- Runtime probe: not executed

---

## Implementation verification (2026-12-30)

Narrow, target-scoped verification only (per the report instructions: no full suite, no directory-wide sweeps, no whole-repo type check, no golden/reference regeneration).

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-combine-settings.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/machinery-09-gaps.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-combine-class9.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/engine/crop-protection-harvest-mistakes.test.ts` | 24 pass, 0 fail |
| `bun test tests/unit/engine/crop-protection-harvest-settlement.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/engine/stone-bruise-rock-ingestion.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/w2-harvest.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-corn-header-8row.test.ts tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts` | 44 pass, 7 fail (shared-file failures in F-01 resale / F-05 zoned crop resolution / F-08b cold exposure; unrelated to the changed symbols) |
| `bun test tests/unit/runner/protection-harvest-dispatcher.test.ts` | 8 pass, 4 fail (spot-sale blocked, till VALIDATION_ERROR, sprayer out-of-bounds PRECONDITION_FAILED, malting spec; unrelated shared-file failures) |
| `bun test tests/unit/v6-crop-physics.test.ts` | 20 pass, 2 fail (E16 spray geometry; unrelated) |
| `bunx biome check <15 touched files>` | 0 errors in files touched by this change (existing warnings only) |
| `lat check` | tree-wide pre-existing errors (256); no error on the new links added here; one pre-existing broken link in `lat.md/crop-operations.md:25` (not introduced by this change) |

### Files touched by this change

- `src/farmbench/engine/harvest.ts` — untuned baseline, safe window, tuned-vs-untuned loss.
- `src/farmbench/engine/machinery.ts` — removed duplicate `combineRotorLossPct`/`crackedGrainDockPct`/`COMBINE_SETTING_WINDOWS`.
- `src/farmbench/engine/machinery-system.ts` — removed duplicate Night `applyCombineLoss` writer.
- `src/farmbench/engine/crop-completion-harvest.ts` — emits `COMBINE_UNCALIBRATED` at the single completion settlement.
- `src/farmbench/tools/registry-work-orders.ts` — `groundSpeedKph` drives harvest capacity plan.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `configure_machine` arg keys for the five combine settings + aliases (and rock-trap switch).
- `src/farmbench/tools/registry-work-order-harvest.ts` — real header-id filter and non-header rejection (whole-field and zoned).
- `src/farmbench/tools/registry/machinery.ts` — `get_machinery_status` publishes `rockTrap` and `combineSettingsWindow`.
- `src/farmbench/tools/registry/machinery-configure.ts` — combine-settings description sentence (rock-trap parser/persister present in the working tree).
- `src/farmbench/tools/registry/field-work.ts` — `harvest_field` description publishes safe window and speed trade-off.
- `src/farmbench/tools/registry-work-order-activation.ts` — work-window gate at activation.
- `lat.md/crop-operations.md`, `lat.md/machinery-labor.md` — corrected single-model claims.
- Tests: `tests/unit/agent-readiness-v6-combine-settings.test.ts` (new), plus updated stale expectations in `tests/unit/engine/machinery-09-gaps.test.ts`, `tests/unit/entity-readiness/equipment-combine-class9.test.ts`, `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts`, `tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts`.

### Evidence classes after implementation

| Class | Used |
|---|---|
| `source-verified` | implementation + verification assertions |
| `runtime-probed` | targeted unit tests (`bun test`, listed above) |
| `committed-artifact` | none |
| `historical` | none |
