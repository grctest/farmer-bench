# Gate 1 — Triggerable and reachable

Requirement: public planting/configuration/maintenance/Night paths reach every omission, delay, wrong setup, contamination and failure for all three planters.

## Trace tuple

| Element | Source-verified trace |
|---|---|
| Public tools / actions | `plant_field` (order in `registry-work-order-planting.ts#plantFieldToolEntry`); `start_work_order`, `cancel_work_order`; `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`); `calibrate_equipment` and `clean_implement` (`machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`); `repair_machine` (`machinery-repair.ts#repairToolEntries`); `schedule_maintenance` (`machinery.ts` order 47); `manage_shop` (`registry/shop.ts#shopToolEntries`); `lay_up_machine` / `unlay_machine` / `draw_machine_from_layup` (`machinery-logistics.ts`); `sell_machine` (`machinery.ts`); Night `createMachinerySystem` (`machinery-system.ts`) |
| Registration / availability | All above are in `TOOL_REGISTRY`; `plant_field` availability requires crop/field/catalog; `calibrate_equipment` requires `calibrationKindsForMachine` match (planter→`planter`); `clean_implement` restrict `CLEANABLE_KINDS = {tillage, planter}`; `manage_shop` actions `due/order/open/complete/upgrade/status` |
| Handler → engine mutation | `plant_field` validates seed plate/meter substring (`PLATE_MISMATCH`/`METER_MISMATCH`), prior-crop cleanout (`TENDER_CLEANOUT_REQUIRED`), frost (`FROST_RISK` or `failedStandRisk`), cold soil (`COLD_SEEDBED_ZERO_YIELD` at predictedSeedQuality<=0) and creates a `plant` work order; completion is `crop-completion.ts#applyCropWorkOrderCompletion`; `configure_machine` mutates `machine.configure` (attachment/options/weight/plate); `calibrate_equipment` stamps `calibrationDays[kind] = dayOrdinal`; `clean_implement` stamps `lastCleanoutDay/Year`, `foulingPct=0`; `lay_up_machine` stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`; `repair_machine` stamps `outOfService`, `readyTick`, `workshopJobId`; Night applies wear, breakdown, fuel, fire, spills, cold exposure |
| Scheduler / Night caller | `createSchedulerSystem` dispatches `plant` via `machineCapabilityVerdict` + `operatorQualifiedForOperation`; `runScheduler` → `postWorkOrderCosts`; Night: `createMachinerySystem` (`deliverDueFuel`, `completeReadyRepairs`, `rollMachineFireIgnition`, wear/breakdown, fuel draw, `applyCalibrationConsequences`, `settleMachineSpills`, `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure`, `repossessExpiredLeases`) |
| Persisted state | `MachineState` (`condition`, `engineHours`, `calibrationDays`, `configure`, `laidUp`, `spill`, `outOfService`, `readyTick`), `FieldState` (`cropStand`, `compaction`, `frostRiskFlag`), `InventoryLotState` (`seedLot`), `WorkOrderState`, `NoticeState`, ledger |
| Observation / alert | `PLANTER_UNCALIBRATED`, `SERVICE_DUE`, `TYRES_UNCALIBRATED`, `MACHINE_SPILL`, `MACHINE_FIRE`, `cold_seedbed`, `outside_catalog_window`, `plantingWindowDeadlines` |
| Recovery | `calibrate_equipment`, `clean_implement`, `repair_machine`, `manage_shop`, `schedule_maintenance`, `plant_field` replant (`replant:true`), `buy_machine`/`sell_machine` |
| Buyer / disposal gate | `sell_machine` (lease, lien, in-use, sprayer residue/spill); crop sale/grade path does not consume seed contamination because the producer/gate is dead |
| Ledger / NAV | `postLedgerEntry` (seed, repairs, fuel, losses), `repairLedgerOnceKey`/`postOnceKeyedLedgerEntry`, `computeNav` |
| Evidence class | source-verified (catalog values committed-artifact) |

## Per-planter reachability

| Asset | Wrong setup | Omission / delay | Failure | Contamination |
|---|---|---|---|---|
| `planter_8row` | Underpowered power unit refused (`IMPLEMENT_INCOMPATIBLE`, `machineCapabilityVerdict`); wrong plate substring refused | Skip `calibrate_equipment` → overdue (missing stamp) → 12% seed error; skip service → 100 h `SERVICE_DUE` | Breakdown (`rollBreakdown`), wet soil compaction, frost stand fail (`plantingFrostStandFails`), fire (0.02/yr night), spill on breakdown | **Not reachable** — no producer of `SeedLotState.contamination`; `seedLotExitGate` has zero callers |
| `planter_16row` | Same + T2 tier gate (`machineTierAllowedFor`) on `buy_machine`/`lease`; 150 hp binding refusal | Same | Same + larger 4500 kg compaction | **Not reachable** |
| `potato_planter_4row` | `crop_scope: [potato]` refusal via `CROP_SCOPE_MISMATCH` (`machineCapabilityVerdict`) | Same | Same + potato window/replant trigger | **Not reachable** |

## Gate result

**Partially functional.** All setup, timing, wear, breakdown and maintenance triggers are reachable through public tools/Night. The required contamination trigger (N4) is not reachable: no writer stamps `SeedLotState.contamination` and `seedLotExitGate` is uncalled. Fouling refusal is reachable only after one `clean_implement` call establishes the `lastCleanoutDay` baseline.
