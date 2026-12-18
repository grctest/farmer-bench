# Gate 1 - Triggerable and reachable

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail
`herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
365-day horizon (730 for year-boundary claims). Seeds `2`/`3` specified, not
executed. No runtime probe was authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` (operation `till` default, or `transport_machine`; args `depthCm` 0.1-20, `passes` 1-3, `trafficOverride`, `attachmentId`, `fieldId`), `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`; `configure_machine` (`attachmentId`, `options`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`); `calibrate_equipment` (`machineId`, `kind`); `clean_implement`; `refuel` (`machineId`, `litres`, `source` yard/pump); `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup`; `repair_machine` (`conditionGain`, `vendor`, `workerId`, `express`); `schedule_maintenance`; `manage_shop` (`order_parts`, `open_repair_job`, `complete_repair_job`); `buy_machine`, `lease_machine`, `cancel_machine_order`, `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction`; `get_machinery_status`. |
| Registration/availability predicate | All entries are in `TOOL_REGISTRY` via `machineryToolEntries`/`repairToolEntries`/`auctionToolEntries`/`configureMachineToolEntry`/logistics entries; `availableToolsForState` gates by phase (`M/A/E`, status `*`) and domain. Binding is gated by `machineCapability.ts#machineCapabilityVerdict` at activation and every dispatch tick; `resolveFleetBinding` requires an owned, delivered, serviceable attachment. |
| Handler | `tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `registry/scheduler.ts`, `registry-work-orders.ts#createOperationWorkOrder`, `registry-work-order-activation.ts#activateOperationWorkOrder`. |
| Engine mutation | `scheduler/index.ts#runScheduler`, `scheduler/work-orders.ts#advanceWorkOrder`/`#completeWorkOrder`/`#pauseWorkOrder`/`#resumeWorkOrder`; `crop-operations.ts#applyFieldOperationCompletion` (till branch); `machinery-system.ts#createMachinerySystem` (wear, fuel draw, breakdown, structural break, fire, calibration, cold, lay-up, service, spill, leak); `machinery.ts#applyMachineWear`. |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem` (every phase); `machinery-system.ts#createMachinerySystem` (every phase, Night-only sub-passes); `labor-system.ts#createLaborSystem` -> `emergency-response.ts#advanceIncidentsNight` (fire cleanup). |
| Persisted state | `MachineState.condition/engineHours/lastServiceEngineHours/odometerKm/fuelTankL/fuelCapacityL/fuelGrade/winterDiesel/outOfService/readyTick/repairTimeDays/partsStatus/maintenanceScheduled/laidUp/layUpYearIndex/layUpThroughYearIndex/layUpStructureId/calibrationDays/coldStartRiskPct/coldExposureCount/lastColdExposure*/spill/lastFireEventId/lastRepairKey`; `FieldState.compaction/deepCompaction/rootingDepthCm/residueKgHa/weedSeedbank/seedbedQuality/seedbedPrepared/seedbedYearIndex/lastTillageYearIndex/lastTillageDay`; work-order status/progress/`configuredAttachmentId`/`switchHoursPending`/`chargedDistanceKm`; ledger postings. |
| Observation/alert | `get_machinery_status` (condition, hours, hoursUntilService, kmUntilService, outOfService, readyTick, partsStatus, fuel, cold risk, laid-up, calibrationDays, saleQuoteCents); notices `MACHINE_GROUNDED`, `IMPLEMENT_STRUCTURAL_BREAK`, `SERVICE_DUE`, `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `MACHINE_COLD_EXPOSURE`, `FROZEN_GROUND`, `MACHINE_FIRE`, `MACHINE_LAID_UP`, `REPAIR_COMPLETED`, calibration notices; `get_upkeep`; `shopAlerts`. |
| Recovery action | `repair_machine` (`machinery.ts#machineRepairQuote` record), `schedule_maintenance`, `manage_shop` jobs, `calibrate_equipment`, `clean_implement`, `refuel`, `lay_up_machine`/`draw_machine_from_layup`; `resume_work_order`. |
| Buyer/disposal gate | `sell_machine` (`machinery.ts#machineSaleQuoteCents`), auction (`#auctionSettlement`), leased/lien/in-use refusals (`lender.ts#lienSaleGuard`); forced NAV haircut `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75`. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`/`#postOnceKeyedLedgerEntry`; `scoring.ts#computeNav` (machinery = sum of `resaleValueCents`), `#forcedLiquidationNav`, `#scoreFarmRun`. |
| Exact source symbol | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `machinery-system.ts#createMachinerySystem`; `machinery.ts#applyMachineWear`; `crop-operations.ts#applyFieldOperationCompletion`; `registry-work-orders.ts#createOperationWorkOrder`. |
| Evidence class | source-verified |

## Per-asset coverage verdicts

Legend: **Y** implemented and reachable; **P** partial (named gap);
**N** not implemented. Columns: immediate damage, delayed degradation,
propagation, persistence, observation, paid recovery, valuation/refusal,
settlement.

| Asset | Imm. | Delayed | Prop. | Persist | Obs. | Recovery | Value/refusal | Settle |
|---|---|---|---|---|---|---|---|---|
| `utility_tractor_75` | Y | Y | Y | Y | Y | Y | Y | Y* |
| `row_crop_tractor_150` | Y | Y | Y | Y | Y | Y | Y | Y* |
| `row_crop_tractor_300` | Y (after delivery) | Y | Y | Y | Y | Y | Y (T3 qualification) | Y* |
| `chisel_plow_12ft` | Y | Y | Y | Y | Y | Y | Y | Y |
| `field_cultivator_15ft` | Y | Y | Y | Y | Y | Y | Y | Y |
| `subsoiler` | Y | Y | Y | Y | Y | Y | Y | Y |

\* Settlement is once-keyed, but the fueled-machine burn expense is posted a
second time after refuel already expensed the same litres (finding F-01-06);
the row is marked Y for reachability, not for clean economics.

## Required proof

- Omission (skip service/calibration) is reachable by simply not calling
  `schedule_maintenance`/`calibrate_equipment`; the Night pass then charges
  overdue service automatically (`runScheduledMaintenance`) and calibration
  uplift applies from the first pass (`calibrationOverdue` treats a missing
  stamp as overdue).
- Delay (late order, late lay-up) is reachable through `buy_machine` lead
  times (21 days for the 300 hp tractor, 7 for the subsoiler), `lay_up_machine`
  timing, and the work-window/trafficability pause.
- Overload/misuse is reachable through `trafficOverride`, `depthCm`/`passes`,
  `configure_machine` with an underpowered pair (refused), or a
  `deepDepthCm` pass on any `till` implement.
- Contamination is **partially** reachable: the general waste-spill tools
  (`record_spill`/`contain_spill`) exist, but the machine spill seam
  (`recordMachineSpill`) has no caller (F-01-05); machine fuel contamination
  has no writer (F-01-07).
- Weather exposure is reachable through the Night cold pass and cold-start
  refusal at binding.
- Failure is reachable through seeded breakdown, structural implement break,
  Night fire and event fire.

## Verdict: PARTIAL (source-verified)

Tractor and implement neglect/misuse/wear/failure are all triggerable through
public tools or the Night pass. The machine spill consequence is not
triggerable at all, implement fouling has no consumer, and fuel contamination
cannot be introduced through a live writer. Those are recorded as gate-1 gaps
rather than assumed seams.
