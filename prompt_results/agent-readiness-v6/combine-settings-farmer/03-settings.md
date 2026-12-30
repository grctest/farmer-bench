# 03. Settings

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Partially functional.** The five settings are admitted by the exported `harvest_field` schema, validated, persisted on the harvest order, and consumed by live settlement (not by the shadowed helper). But the mechanic is penalty-only and has no speed/time trade-off, so the persona cannot gain anything by tuning above the unconfigured default.

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| Exposed | `harvest_field` registered once at order 17, `phase: '*'`, domain `field_work`; provider/validation schema is `schemaWithExtraArgs('harvest_field', 'field_work', …)` | `src/farmbench/tools/registry/field-work.ts:655-705` | source-verified |
| Schema admits settings & aliases | Schema declares `cylinderConcave`/`cylinderConcaveMm`/`cylinder_concave_mm` (0–30), `fanRpm`/`fan_rpm`/`fanSpeed` (400–1500), `groundSpeed`/`groundSpeedKph`/`ground_speed_kph` (2–12), `rotorSpeed`/`rotorSpeedRpm`/`rotor_speed_rpm` (≥0), `sieveOpeningMm`/`sieve_opening_mm` (≥0). Dispatch validation uses `aliasExpandedSchema(inputSchema)` and `normalizeToolArgKeys` mirrors snake→camel | `src/farmbench/tools/registry/field-work.ts:663-694`; `src/farmbench/tools/registry.ts:899`; `src/farmbench/tools/registry-types.ts:354` | source-verified |
| Handler parse | `parseHarvestSettingFields` reads canonical + snake + short aliases, applies `combineSettingsInBounds` (0–30 / 400–1500 / 2–12) then typed range checks; returns `COMBINE_SETTINGS_OUT_OF_BOUNDS` / `COMBINE_SETUP_OUT_OF_BOUNDS` / `VALIDATION_ERROR` on failure | `src/farmbench/tools/registry-work-order-harvest.ts:58-170` | source-verified |
| Persistence | Parsed settings are copied into `WorkOrderEffectData` (`kind: 'harvest_crop'`) on the order, so they survive queuing and are read at completion | `src/farmbench/tools/registry-work-order-harvest.ts:355-380` | source-verified |
| Live consumer | `applyHarvestCompletion` merges `harvestMachine.combineSettings` then `effectData`, calls `combineLossFromSettings`, adds the calibration base loss, and applies `combineQuantityFactor = 1 - rotorLossPct/100`, `dockageCentsPerUnit` and `crackedDowngrade = crackedGrainPct > 0.08 ? 'sample'` | `src/farmbench/engine/crop-completion-harvest.ts:1100-1160`, `:1470` | source-verified |
| Zoned path parity | `settleZonedHarvest` calls the same `combineLossFromSettings` with machine + effect settings and the same calibration add; zoned lot multiplies yield and values with `combineLossPct` and stamps `combineLossApplied` | `src/farmbench/engine/crop-zone-commit.ts:480-520`; `src/farmbench/engine/crop-zones.ts:1276-1300`, `:1497` | source-verified |
| Single-writer stamp | `harvestToInventory` persists `combineLossApplied: true`; `hasCombineLossApplied` is the guard; completion always stamps it | `src/farmbench/engine/harvest.ts:42`, `:945`; `src/farmbench/engine/crop-completion-harvest.ts:1518` | source-verified |
| Shadow helper calls | `combineRotorLossPct` / `crackedGrainDockPct` are invoked only from `applyCombineLoss` in the machinery Night pass; every lot it inspects is already stamped, so it skips | `src/farmbench/engine/machinery-system.ts:1645-1658`; `src/farmbench/engine/machinery.ts:1799`, `:1828` | source-verified |
| Night double count blocked | `applyCombineLoss` tests `hasCombineLossApplied(lot)` before mutating; `combineLossApplied` is persisted on the lot | `src/farmbench/engine/machinery-system.ts:1656` | source-verified |
| Divergent shadow copy (C32-R1 reframed) | The Night copy uses different windows (`COMBINE_SETTING_WINDOWS`: 4–20 mm, 600–1200 rpm, ≤8 kph), ignores `rotorSpeedRpm`/`sieveOpeningMm`, and stores share-based loss; harmless today only because the stamp makes it unreachable | `src/farmbench/engine/machinery.ts:1778-1845`; `src/farmbench/engine/machinery-system.ts:1571-1685` | source-verified |
| Penalty-only (C32-R2) | `combineLossFromSettings` returns `{0,0,0}` for any in-window value; out-of-window only adds loss; no value in the in-bounds envelope reduces loss below the no-settings default | `src/farmbench/engine/harvest.ts:361-415` | source-verified |
| No work-rate cost (C32-R2) | `groundSpeedKph` is only read by the loss helpers and state invariants; `machinePhysicsForOrder` and `createOperationWorkOrder` derive speed from the header/implement catalog row or `speedKmh` arg, never from the combine setting | `src/farmbench/engine/crop-operations.ts:387-443`; `src/farmbench/tools/registry-work-orders.ts:650-705` | source-verified |
| `configure_machine` schema gap (C32-F3) | Handler parses the same five settings and persists `machine.combineSettings`, but the tool has no hand-written schema and `fallbackArgKeysFor('configure_machine')` contains none of the five keys (only `groundFrozen`), so the closed exported schema rejects them | `src/farmbench/tools/registry/machinery-configure.ts:590-720`; `src/farmbench/tools/input-schema-fallbacks.ts:1594`; `src/farmbench/tools/registry.ts:449-480` | source-verified |
| Observability | `get_machinery_status.combineSettings` publishes persisted defaults; the harvest order effect is visible in `get_work_orders`; no readout publishes the safe operating window (`3–20`, `600–1200`, `≤7`) | `src/farmbench/tools/registry/machinery.ts:717`; `src/farmbench/tools/registry/observe.ts:507` | source-verified |

## Trace

1. **Boundary:** `validateToolArgs` normalizes aliases and validates the `harvest_field` schema; all nine spellings (canonical/snake/short) are present in the expanded schema.
2. **Handler:** `createHarvestWorkOrder` → `parseHarvestSettingFields` → `combineSettingsInBounds`; accepted values land on `WorkOrderEffectData`.
3. **Activation:** `maybeActivateCropWorkOrder` / `activateOperationWorkOrder` preserve `effectData`; the machine-capability verdict and scheduler bind the order.
4. **Completion:** `applyCropWorkOrderCompletion` → `applyHarvestCompletion` (whole-field) or `crop-zone-commit.ts#settleZonedHarvest` (zoned). Both call `combineLossFromSettings`, add `COMBINE_ROTOR_LOSS_BASE_PCT` when calibration is overdue, multiply yield by `(1 - rotorLossPct/100)`, deduct `dockageCentsPerUnit` from the lot's per-unit value, and cap cracked grain > 0.08 at grade `sample`.
5. **Persistence / settlement:** `harvestToInventory` writes `combineLossApplied: true` and the docked lot value; cracked grade flows to `effectiveGradeForLot` and every sale outlet.
6. **Night:** `applyCombineLoss` runs but skips every stamped lot.
7. **Observability:** `get_machinery_status` shows persisted settings and calibration state; `get_field_status`/`get_work_orders` show the stand and order effect.

## Status

- Exposed: yes (harvest_field); **no** for `configure_machine` (C32-F3)
- Reachable: yes
- Executed: yes (settings to lot mutation, single count)
- Effective: yes (yield loss, grade downgrade, dockage reach the lot)
- Observable / recoverable: partly (safe band hidden; no benefit to find it)
- Settled / durable: yes (lot value + stamp persist)
- Economical: **no** — penalty-only, no speed/work-rate trade-off
- **Outcome:** partially functional.
