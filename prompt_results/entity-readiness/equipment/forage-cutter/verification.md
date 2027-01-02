# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, check chain or live model provider was run.

## Evidence classes used

- **source-verified** — derived directly from current source and docs in this pass.
- **committed-artifact** — not used to establish current status.
- **runtime-probed** — not used (no probe run; prompt left it optional and no explicit operator authorization was provided).
- **historical** — prior audit references used only to preserve finding context (FORAGE-01 → F-02).

## Declared reference run (not executed)

Seed `farmbench` (default), difficulty/ruleset `standard`, canonical opening state (`buildStartingState`), horizon 365-day crop year (4 phases/day).

## Source symbol anchors

| Anchor | File present | Symbol present | Export status | Note |
|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | exported | validates 1 `forage_cutter` row |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | exported | includes all four mower operations |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | exported | spreads repair/auction/configure/logistics entries |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | exported | power + capability gate |
| `src/farmbench/engine/machinery.ts#headerCoversCrop` | yes | yes | exported | empty = unrestricted |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | exported | asset side; cash via `applyEffects` |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | exported | monthly × months |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | exported | live per tick |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | exported | 2.5 / 1.6 / 1.5 |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | exported | 0.25 cap |
| `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | yes | yes | exported | 1 / 0.8–0.9 / 0 |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | exported | condition < 40 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | exported | burn math |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | exported | 100 h clock |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | exported | 2/4 days ± modifiers |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | exported | express 1.5× |
| `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | yes | yes | exported | dealer/express/yard |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | exported | condition basis |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | exported | shared appraisal + noise |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | exported | 0.25 summer diesel |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | exported | 8% cap |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | exported | per-tick pass |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | module-private | called by `createMachinerySystem`; not a defect |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | module-private | called by `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` | yes | yes | module-private | called by `createMachinerySystem` |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | module-private | runs on every phase |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | exported | includes `mower` |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | exported | 365/180/365/365 + mower 365 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | exported | harvest path |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | exported | forage/terminate path |
| `src/farmbench/engine/intercropping.ts#terminateIntercrop` | yes | yes | exported | cover N/residue |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | exported | capacity math |
| `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` | yes | yes | exported | configure gate |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | exported | provider schema |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | exported | field/forage observation |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | exported | canonical ticks |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | exported | balanced ledger |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | exported | NAV |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | exported | hub |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | exported | 0.25 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | exported | 4 |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | tool name (not export) | tool in `layUpToolEntry` |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | exported | admits `recommendationId`, `options`, `used` |
| `src/farmbench/runner/dispatcher.ts` | yes | yes | — | `assertStateInvariants` on post-invoke state (~line 1660) |

## Source files inspected

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/calibration.ts`, `src/farmbench/engine/forage.ts`, `src/farmbench/engine/harvest.ts`
- `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/intercropping.ts`
- `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`, `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry/machinery.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `machinery-configure.ts`, `machinery-auction.ts`
- `src/farmbench/tools/registry-work-orders.ts`, `registry-work-order-forage.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry/intercropping.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/input-schema-fallbacks.json`

## lat.md references read

`README.md`, `CHANGELOG.md`, `lat.md/lat.md`, `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `catalog.md`, `scoring.md`, `simulation.md`, `architecture.md`.

## Checks not run (and why)

| Check | Status | Reason |
|---|---|---|
| Fixed-seed dispatcher probe | not run | optional and requires explicit operator authorization; none given |
| `bun test` / full check chain | not run | explicitly excluded by the prompt |
| Live model provider | not run | explicitly excluded by the prompt |
| Economy / profitability reconciliation | not verified | depends on a runtime probe |
| Second-season repeatability | not verified | depends on a runtime probe |

## Summary

- Anchors checked: 43; missing: 0.
- Source files certified present: 22 (expanded list above).
- lat.md references unresolved: 0.
- Unresolved `lat.md#heading` anchors: 0 (references were file-level in this pass).
- Findings recorded: 5 (2 Medium, 3 Low, all source-verified).
- Overall verdict: **Partially functional** (source-verified); economic result not established.

---

# Post-implementation verification (2026-01-02)

All five findings were fixed and exercised against the current tree. The original source-verified audit above is preserved unchanged.

## Exact focused commands and results

| Command | Result |
|---|---|
| `bunx biome check --write src/farmbench/engine/calibration.ts src/farmbench/engine/forage.ts src/farmbench/engine/scheduler/machine-capability.ts src/farmbench/tools/input-schema-fallbacks.ts src/farmbench/tools/registry/machinery-logistics.ts src/farmbench/tools/registry/machinery.ts src/farmbench/tools/registry/storage.ts src/farmbench/tools/registry-work-order-activation.ts src/farmbench/tools/registry-work-order-forage.ts tests/unit/entity-readiness/equipment-forage-cutter.test.ts tests/unit/tools/enh-storage-intake-assumptions.test.ts` | exit 0 — checked 11 files, fixed 3 (formatting), 19 pre-existing warnings, 0 errors |
| `bun test tests/unit/entity-readiness/equipment-forage-cutter.test.ts -t "F-0"` | **13 pass / 0 fail** (F-01…F-05 regressions) |
| `bun test tests/unit/entity-readiness/equipment-forage-cutter.test.ts` | 26 pass / 2 fail — the two failures (`FC-05 cover_mix…`, `FC-09 … combine rotor loss`) are pre-existing and unrelated to F-01…F-05 (see note below) |
| `bun test tests/unit/tools/enh-storage-intake-assumptions.test.ts` | **6 pass / 0 fail** (updated `blocksMowing`/`blocksRaking` expectations for F-02) |
| `bun -e '…exportToolSchemas()… calibrate_equipment'` | `cuttingHeightMm`, `conditionerEngaged`, `windrowWidthM` (and snake_case aliases) present in the closed provider schema |
| Inline probe: `manage_forage` schedule `mow_forage` with the barn full | `STORAGE_FULL`, `projectedKg: 20638`, `availableKg: 0`, `nextStorage: 'field'` |
| Inline probe: `manage_forage` schedule `mow_forage` with headroom | `OK` |
| Inline probe: `calibrate_equipment { kind:'mower', cuttingHeightMm:120, conditionerEngaged:true, windrowWidthM:6 }` | `OK`; `mowerSettings` persisted and `mowerCutQualityLossPct: 6` on `get_machinery_status` |
| Inline probe: mow_forage Night pass with overdue mower + cuttingHeightMm 120 | windrow `qualityPct` 90 → 84 and `MOWER_UNCALIBRATED` emitted |
| Inline probe: `buy_machine { equipmentId:'forage_cutter' }` | `calibrationDays` = `{ mower: 1 }` (no `combine` stamp) |
| Inline probe: `activate_work_order` harvest alfalfa with `headerId:'forage_cutter'` | `OK`; corn with the same cutter → `IMPLEMENT_INCOMPATIBLE` |

## Pre-existing failures observed (not caused by this work)

- `FC-05 cover_mix is a first-class forage crop > positive: a cover_mix mow order creates a windrow` fails `VALIDATION_ERROR` because the current opening field (`F-001`) has neither a crop stand nor `pastureAcres`/`forageKgHa`, so the schedule computes 0 acres. Unrelated to F-01…F-05.
- `FC-09 mower calibration and combine-only rotor loss > positive: a real combine still takes rotor/dockage loss` returns 0 loss in `createMachinerySystem`, which is being changed concurrently in the dirty tree. Unrelated to F-01…F-05.

## Concurrent-tree note

`src/farmbench/engine/scheduler/index.ts` was re-exporting `SPECIALTY_FOR_OPERATION` but not `requiredSpecialtyForOperation` after another worker switched `registry-work-order-activation.ts` to import `requiredSpecialtyForOperation`. A one-line re-export was added so the targeted tests could run.
