# Verification — combine-settings-farmer (source-only)

## Method

Manual source audit only: `read`/`glob`/`grep` (plus lat tools where available). No shell, no tests, no lint/typecheck, no scripts, no providers, no runtime probe. Nothing outside `prompt_results/agent-readiness-v6/combine-settings-farmer/` was modified.

The prompt-named map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do not exist in this tree (glob; shared drift also reported as V31-08 in the dry-down audit). Intent was reconstructed from the remaining top-level `lat.md` files plus `README.md`/`CHANGELOG.md`.

Recorded parameters for all artifacts: no run executed (no seed); ruleset single mode `realism_v1`; opening scenario `standard`; horizon 365 days.

## Symbol reality check (prompt §4)

| Symbol | Location / note |
|---|---|
| `fieldWorkToolEntries` | `src/farmbench/tools/registry/field-work.ts` (`harvest_field:599`) |
| `machineryToolEntries` | `src/farmbench/tools/registry/machinery.ts:628` |
| `configureMachineToolEntry` | `src/farmbench/tools/registry/machinery-configure.ts:34` |
| `repairToolEntries` | `src/farmbench/tools/registry/machinery-repair.ts:44` |
| `refuelToolEntry`, `calibrateToolEntry` | `machinery-logistics.ts:755,110` |
| `shopToolEntries` | `src/farmbench/tools/registry/shop.ts:23` |
| `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts:966` |
| `createHarvestWorkOrder` | `src/farmbench/tools/registry-work-order-harvest.ts:111` |
| `maybeActivateCropWorkOrder` | `src/farmbench/tools/registry-work-orders.ts:2520` |
| `activateOperationWorkOrder` | `src/farmbench/tools/registry-work-order-activation.ts:133` |
| `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts` |
| `combineLossFromSettings` | `src/farmbench/engine/harvest.ts:355` |
| `headerMismatchOutcome` | `harvest.ts:454` |
| `rockIngestionOutcome` | `harvest.ts:517` |
| `harvestToInventory` | `harvest.ts:811` |
| `combineRotorLossPct`, `crackedGrainDockPct` | `src/farmbench/engine/machinery.ts:1636,1665` |
| `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine` | `machinery.ts:276,317,428,448` |
| `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays` | `machinery.ts:1025,980,994` |
| `machineGrounded`, `coldStartFailureRisk` | `machinery.ts:705,1494` |
| `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER` | `machinery.ts:1491,181` |
| `axleLimitLb` | `src/farmbench/engine/calibrated-livestock.ts:568` (current owner) |
| `createMachinerySystem` | `src/farmbench/engine/machinery-system.ts:258` (assembled `systems.ts:190`) |
| `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct` | `src/farmbench/engine/harvest-moisture.ts:30,373` |
| `assessWorkWindow`, `workWindowAlerts`, `workWindowGateForOrder` | `src/farmbench/engine/work-windows.ts:189,374,340` |
| `isTrafficable` | `src/farmbench/engine/soil.ts:677` |
| `workerSkillFactor` | `src/farmbench/engine/workforce.ts:1121` |
| `buildObservation`, `assertStateInvariants`, `computeNav`, `scoreFarmRun` | `observe.ts:2965`, `state/invariants.ts:118`, `scoring.ts:782,1033` |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | `tools/registry.ts:584,771,837,745` |
| `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool` | `runner/tool-validation.ts:106`, `tools/registry-types.ts:358`, `runner/dispatcher.ts:967` |

## Historical IDs re-verified

| ID | Status |
|---|---|
| V32-01 (combine settings unreachable at validation) | **Not reproduced as stated.** The schema is hand-written and admits the settings (`field-work.ts:607-623`; `tests/harvest-context.test.ts:73-88`). Re-framed as **V32-01 (High): settings are dropped on the zoned harvest path** (`registry-work-order-harvest.ts:752-757`). |
| V32-02 (double-count guard) | **Verified; stays Low** → V32-02. `combineLossApplied` is stamped at settlement (`crop-completion-harvest.ts:1319`) and checked by the Night pass (`machinery-system.ts:1518`). |
| V32-03 (header mismatch) | **Resolved for the whole-field path**: incompatible header refused at booking (`registry-work-order-harvest.ts:288-318`), acknowledged mismatch priced (`harvest.ts:842-849`). Still open on the zoned path → V32-04 (Medium). |

## Gate summary

- **Exposed** ✓: harvest/machine tools registered once with closed schemas; settings are in the provider schema.
- **Reachable** ✓: normal harvest needs no hidden state; zoned settings/header override are reachable as arguments but not effective.
- **Executed** Partial: order creation validates settings, but the zoned effect drops them (V32-01/V32-04); scheduler, repair and Night machinery systems run.
- **Effective** Partial: machine-level settings and all header/rock/timing consequences reach settlement; per-order settings do not.
- **Observable and recoverable** ✓ mostly: rejections are specific (`COMBINE_SETTINGS_OUT_OF_BOUNDS`, `IMPLEMENT_INCOMPATIBLE`, `FROST_RISK`, `FIELD_NOT_TRAFFICABLE`) and name enabling tools.
- **Settled and durable** ✓ in source: integer lot quantity, net value, cracked report, single combine-loss stamp, invariant guard.
- **Repeatable and economical** Not verifiable.

## Not verified

- Any dispatcher or runtime path (no probe).
- Whether the zoned-path gaps are observable in a real run beyond source reading.
- Realized yield, cash, NAV or profit for a combine persona at any seed.
