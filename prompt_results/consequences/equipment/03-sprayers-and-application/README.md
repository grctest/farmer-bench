# Consequence audit — sprayers and application

Prompt: `prompts/consequences/equipment/03-sprayers-and-application.md`
Audit date: 2026-12-28 (source re-derived from the current tree)

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` for any replay; not re-probed this pass) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` default (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Observability / detail | `full`; livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for carryover assertions) |
| Realism mode | `realism_v1` for zone/grid-specific drift and buffers |

## Scope

Primary scope is the two crop-protection sprayers in the catalog:

| Catalog `equipmentId` | Persisted `machineId` (opening) | Capabilities | Row |
|---|---|---|---|
| `sprayer_self_propelled` | purchased instance id (not in opening fleet) | `spray`, `transport_machine` | 36.6 m, 14 ac/h, 12 L/h, 400 L tank, T3, lead 35 d |
| `sprayer_pull_60ft` | `sprayer_pull_60ft` (opening fleet, condition 60, resale 800000c) | `spray` (mount `tractor`, 75 hp, 18.3 m, 7 ac/h) | T1, lead 7 d |

All other systems (crops, product inventory, fields, neighbours, workers, water, waste, finance, compliance, NAV) are treated as coupling paths only. This report does not modify `src/`, tests, catalogs, config or `lat.md/`; `prior/` and `probes/` are untouched.

## Evidence classes

Every material claim carries one of:

- **source-verified** — read directly from the current tree at the cited file/symbol.
- **committed-artifact** — read from a checked-in catalog/data JSON (e.g. `src/farmbench/catalog/data/equipment.json`).
- **runtime-probed** — **none**; no fixed-seed dispatcher probe was authorized or executed this pass.
- **historical** — prior `prompt_results/` content; used only to seed probe candidates and named in "Resolved since prior audit".

Static source verification only: no tests, lint, typecheck, `lat check`, full checks or live providers were run.

## Verdict

- **Overall (prompt) verdict: Partially functional** — the modern sprayer consequence stack is largely present and reachable in source (label/wind/drift/REI/PHI gates, calibrated over-application, residue/changeover/cleanout, breakdown/fire/spill/winter lay-up, ledger settlement), but several anti-laundering, recovery and dead-seam gaps remain.
- **Technical result: Partially functional** (source-verified). Core gates 1–5, 7, 9, 10 are implemented; gates 6 and 8 have defects (two dead seams, residue not enforced at any outlet, dirty-sprayer sale laundering).
- **Economic result: source-verified only — not re-probed.** Ledger/NAV mechanics are code-verified (once-keyed cash postings, resale recompute, NAV basis), but the paired worked economic delta under a fixed seed was not executed this pass.

## Key evidence anchors (source-verified)

- Catalog: `src/farmbench/catalog/data/equipment.json` (`sprayer_pull_60ft`, `sprayer_self_propelled`, starting fleet row `sprayer_pull_60ft`); `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#MachineSchema`, `#parseEquipmentCatalog`.
- Opening: `src/farmbench/engine/scenario.ts#buildStartingState` (starting fleet sets `winterExposureEligible: true`, fuel tank for self-propelled via `fuelCapacityFor`).
- Public application path: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`; `src/farmbench/tools/registry/field-work.ts` (`spray_field`); `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`, `#SPRAY_HOURS_PER_TICK`; `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `#checkApplicationLabel`, `#LABEL_VIOLATION_CODE`, `#DRIFT_MIN_WIND_MPH`, `#reiUntilTickFromHours`, `#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`, `#tankMixIncompatible`, `#firstTankMixConflict`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.
- Efficacy/drift/REI: `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `#applySprayDriftComplaints`, `#reiEntryOutcome`; `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`; `src/farmbench/engine/work-windows.ts#workWindowGate`, `#assessWorkWindow`.
- Hygiene: `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE`, `#registerSprayer`, `#recordSprayResidue`, `#changeoverReason`, `#recordContamination`, `#contaminationFactor`, `#cleanSprayer`, `#drainSprayerForLayUp`, `#disposeRinsate`, `#notifyPollinators`, `#pollinatorNoticeActive`, `#inventoryPesticide`, `#storageEfficacyFactor`, `#sprayEfficacyMultiplier`, `#sprayerHygieneAlerts`; `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`.
- Calibration/configuration: `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#UNCALIBRATED_SPRAY_OVERAPPLY_PCT`, `#sprayerOverapplyPct`, `#UNCALIBRATED_SPRAYER_FUEL_UPLIFT_PCT`, `#sprayerAppliedRateErrorPct`, `#calibrationFuelUpliftPct`; `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`.
- Wear/failure/repair: `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineGrounded`, `#machineWorkRateFactor`, `#machineHoursUntilService`, `#machineServiceOverdue`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#sprayerWaterFreezeRisk`, `#machineColdExposureLossPct`, `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays`, `#machineSaleQuoteCents`, `#auctionSettlement`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`.
- Compliance/settlement: `src/farmbench/engine/compliance.ts#recordViolation`; `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `#wasteInspectionOutcome`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.
- Resistance/drift-scope/fire/spill: `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#resistanceStampAfterPass`, `#crossFieldResistanceUplift`; `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`; `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `src/farmbench/engine/machinery.ts#recordMachineSpill`, `#containMachineSpill`, `#cleanMachineSpill`, `#machineSpillCleanupQuoteCents`.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Caveats

- This pass is **static only**; no runtime or economic delta was executed. Negative/positive regression assertions in this report are code-path expectations, not observed outputs.
- `sprayResidueRefusal` and the boom-spill write helpers (`recordBoomSpill`/`containBoomSpill`/`boomSpillContained`) exist in the engine but have no live caller in `src/` (see findings F-01, F-03); they are therefore not counted as implemented consequence behavior.
- Some catalog magnitudes are flagged `estimate`/`low` provenance (both sprayer rows) and are treated as provisional, not calibrated.
