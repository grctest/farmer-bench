# Verification — `flower_cutter`

## Evidence classes

- **source-verified** — read directly from current `src/` during this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not runtime proof.
- **runtime-probed** — none (no dispatcher probe, `bun test`, check chain, or provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening fleet, 365 days / 1,460 ticks. No probe executed.

## Stale/absent symbol table

| Prompt-cited item | Status | Evidence |
|---|---|---|
| "No `flower_cutter` entry" | **refuted** | `catalog/data/equipment.json:740-766` — one entry, full prices/scope/lead. |
| `parseEquipmentCatalog` | present | `catalog/equipment.ts:177-209` |
| `EQUIPMENT_OPERATIONS` exposes a cut action | present (`cut_flowers`) | `catalog/equipment.ts:29` |
| `machineryToolEntries` | present, no shadow tools | `tools/registry/machinery.ts:690`; status publishes catalog rows |
| `checkMachineConfigure` | present | `engine/machinery.ts:701-794` |
| `headerCoversCrop` | present, live flower-specific use | `engine/machinery.ts:797-802`; `scheduler/machine-capability.ts:404-429,652-694` |
| `buyMachine` / `leaseMachineCostCents` | present | `engine/equipment-acquisition.ts:53-112` |
| `WORK_ORDER_OPERATIONS` admits flower cut | **absent** | `scheduler/work-orders.ts:16-45` — FC-01 |
| `SPECIALTY_FOR_OPERATION` maps flower cut | **absent** | `scheduler/index.ts:234-254` — FC-01 |
| `operatorQualifiedForOperation`/`workerSkillFactor`/`fatigueGainForHours`/`settleWorkerPay`/`ownerLaborCostCents` | present for other domains, **not in the flower-cut path** | flower cut uses booked crew (`registry-work-order-harvest.ts:48-61,485-510`) — FC-03 |
| `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` | present, flower branch in crop-completion | `crop-completion.ts:994,1042,1416,1482,2633+`; `crop-operations.ts:1203+` |
| `harvestToInventory`/`storageCapacityAvailable` | present | `harvest.ts`; `storage-logistics.ts:371`; `registry/storage.ts#hold_flowers` |
| `applyMachineWear`/`weatherWearMultiplier`/`breakdownHazard`/`machineWorkRateFactor`/`machineGrounded`/`machineFuelBurnL`/`machineHoursUntilService` | present | `engine/machinery.ts` exact lines in stage files |
| `runScheduledMaintenance`/`applyCalibrationConsequences`/`CALIBRATION_KINDS` | present, generic `mower` only | `machinery-system.ts:511,931,1724+`; `calibration.ts:45-97` — FC-04 |
| `resaleValueAtCondition`/`auctionRealisedGrossCents`/`applyMachineLayUp`/`coldStartFailureRisk`/`repairToolEntries` | present | `machinery.ts`, `machinery-system.ts:1541+`, `registry/machinery-repair.ts` |
| `optionSettlementCashFlowCents` in `financial-lifecycle.ts` | present | `financial-lifecycle.ts:24,93` (cross-domain check, not cutter-specific) |
| `exportToolSchemas`/`buildObservation`/`runTick`/`postLedgerEntry`/`computeNav`/`assertStateInvariants` | present | cited in stage files |

## Cross-checks performed

Read all relevant lat.md design docs and root README/CHANGELOG; traced registry → schema → availability → dispatcher validation → handler → engine → scheduler/Night → observation → ledger/NAV → invariants for the cutter path; searched callers for every named helper; recorded a live caller where present (`applyStructureConstruction`, `flowerHarvestHeaderAllowed`, calibration consequences) and an absence where material (`cut_flowers` work-order op, `stemCutRate`, flower-specific calibration). Confirmed no duplicate registrations and no runtime probe.

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
