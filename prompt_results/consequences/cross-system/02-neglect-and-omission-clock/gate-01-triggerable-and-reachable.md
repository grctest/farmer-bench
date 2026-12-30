# Gate 01 — Triggerable and reachable

**Gate result: Partially functional.** The principal care, reserve, milking, work-window, maintenance and owner-workload omissions are reachable through public tools and persisted Night/tick writers. Waste collection is reachable but stops at a warning, and the notice-to-comply branch has no live producer.

## Reachability trace tuples

Each tuple names the public action and accepted schema, registration/availability, handler, mutation, scheduled caller, persisted state, observation, recovery, outlet gate, settlement and source evidence. Evidence class is `source-verified` throughout.

- **Herd care / feed-water-bedding-vet**
  - Public: `husbandry_task` (`{herdId, task: feed|water|bedding|clean|vaccinate|deworm|foot_trim|shear|inspect|vet|dispose, inventoryLotId?, instructionText?}`); available when `state.livestock.length > 0` (`animal-care.ts#animalCareEntries`).
  - Handler: `husbandry_task.invoke` → `recordCareTask` and `creditCareReserves` (`care.ts:515`, `:620`); `workforce.ts` work-assignment paths also call `recordCareTask`.
  - Tick caller: `createLivestockSystem` → `advanceHerdForTick` → `careStatus(herd, completedClock).healthPenaltyPerDay` at Night (`livestock-tick.ts:570-585`); `settleMortality` then runs in the same tick.
  - Persisted: `herd.care.lastFedYearIndex/lastFedDay`, `lastWaterCheck...`, `lastBedding...`, `lastVet...`, `recentTasks`; `healthPct`, `conditionScore`, `tickMortalityDebt`, movement `death` rows.
  - Observation: `buildObservation` → `readiness.herdCare` from `careStatus` plus `herdCareWithDueDay` (reasons, `overdueDays`, `dueDay`, `lastDone`, `healthPenaltyPerDay`, `enablingTool: husbandry_task`); `CARE_OVERDUE` notice on tick.
  - Recovery: `husbandry_task` feed/water/clean/vet/dispose; feed is inventory-backed by `creditCareReserves`.
  - Outlet: `livestockSaleGate` rejects `CLINICAL_SICK` / `DEADSTOCK_NOT_SALEABLE`; `lotConsumptionBlock` handles harvested/forage/honey lots.
  - Settlement/NAV: care cost/ledger via `payCost`; reserve transfer is ledger-neutral and inventory-backed; `livestockNavValueCents` reflects health/condition; `computeNav` includes the herd adjustment.
  - Evidence: `care.ts#careStatus/#recordCareTask/#careTaskClaimedThisTick`, `livestock-tick.ts#advanceHerdForTick`, `livestock-tick-helpers.ts#settleMortality`, `observe-views.ts#herdCare`, `livestock-sale-gate.ts#livestockSaleGate`.

- **Feed/water reserves and mortality**
  - Public: `manage_livestock` actions that buy/credit feed or water (e.g. `feed`), plus `husbandry_task`; daily depletion is automatic, not a separate omission tool.
  - Handler/tick: `herdSufficiency` in `livestock-tick.ts` calls `reserveCoverageDays`, `conditionDrift`, `dailyMortality` (`livestock-reserves.ts:136,194,272`); `settleMortality` writes integer loss and fractional debt.
  - Persisted: `feedReserveKg`, `waterReserveL`, `conditionScore`, `healthPct`, `tickMortalityDebt`.
  - Observation: `reserveAlerts` (`reserve:feed:<id>`, `reserve:water-frozen:<id>`, `reserve:condition:<id>`) and `herdDecisionProjection.hungerTier/thirstTier/feedShare/waterShare`.
  - Recovery: buy/credit feed and water, then restore condition through negative drift; mortality debt is settled by later fractional loss.
  - Outlet/settlement: health/condition feed `livestockNavValueCents`; dead-head loss is written down through `settleHerdBookValue` / `herdValueAfterMortality`; no separate NAV mint.
  - Evidence: `livestock-reserves.ts#reserveCoverageDays/#conditionDrift/#dailyMortality/#hungerTierForShare/#thirstTierForShare/#reserveAlerts`, `livestock-tick-helpers.ts#settleMortality`.

- **Milking**
  - Public: `manage_livestock action=collect` with `{herdId, product:'milk', animalIds?, unit?}` (plus `manage_livestock action=report_disease`, `manage_dairy action=treat_mastitis|cool_tank|service_cooler` as recovery); availability is the livestock tool plus a delivered parlor or robotic milker.
  - Handler: `collectLivestock` in `registry-livestock.ts`; tick writer in `livestock-tick.ts:1040-1098`; `dairyTankTick` and `tankDumpNotice` in `dairy-operations.ts:594,626`.
  - Persisted: `missedMilkings`, `milkingsToday`, `lastMilkingOrdinal`, `lastMilkDay/Year`, `lactationDay`, `scc`, `mastitis`, `tankTempC`, `productUnits`, `milkingQueued`.
  - Observation: `parlourCrew` row (`milkingsDue/Done/Missed`, `scc`, `tankTempC`, `mastitisCases`, `enablingTool`); `reserveAlerts` and `dairy:tank`/`WARM_TANK`/`COOLER_FAILURE` alerts; milk-grade reasons through `milkGrade`.
  - Recovery: paid `manage_dairy action=cool_tank`, `service_cooler`, `treat_mastitis`; `manage_livestock action=collect` clears missed counter after a real session.
  - Outlet: `milkOutletBlock` read by processor and alternate outlets; `lotConsumptionBlock` for other lots.
  - Settlement: collected milk lot is booked through inventory plus ledger; dump loss posts `losses` debit and `livestock_sales` credit at Night; NAV uses paid lot value and `dairy` state.
  - Evidence: `dairy-operations.ts#missedMilkingFactor/#dailyMilkKg/#milkGrade/#dairyTankTick/#tankDumpNotice/#milkOutletBlock`, `livestock-tick.ts:1040-1098,1547-1600`, `registry-livestock.ts#collectLivestock`.

- **Planting/harvest window and work orders**
  - Public: `start_work_order`, `plant_field`, `harvest_field`, `activate_work_order`, `resume_work_order`/`end_day`; schemas use the operation-specific fields and `effectData`.
  - Handler/mutation: `createWorkOrder`, `advanceWorkOrder`, `cancelWorkOrder`, `applyResumeCancel`; `finalPlantingCoverage` prices late planting in `crop-completion.ts:863`.
  - Scheduler/Night callers: `runScheduler` (`scheduler/index.ts:2375`) checks paused age and `overdueCancelDue`, and calls `autoResumeDecision`; `autoResumeDecision` cancels at `AUTO_CANCEL_PAUSED_DAYS`.
  - Persisted: `workOrders[].status/pausedDay/pausedYearIndex/overdueBumps/priority/dueDay/dueYearIndex`, `coverage`, `fieldHistory`, `finalPlantingOverride`, `fieldHistory` residue markers.
  - Observation: `namedDeadlines`, `workOrders` observation (`dueDay`, `dueYearIndex`, `overdueBumps`, `bumpsRemaining`), `OVERDUE_ORDER` and `WEATHER_WINDOW_CLOSED` notices with `get_work_order_resume`/`plant_field` enabling tools.
  - Recovery: paid/re-scheduled order before cancellation; `finalPlantingOverride` is a priced caller override only where accepted; no post-cancel completion path.
  - Outlet: crop grade/buyer/processing gates read harvested lot fields; cancelled orders produce no lot.
  - Settlement: order cancellation posts no phantom revenue; crop completion applies `FINAL_PLANTING_VOID_FACTOR` in planting fitness, and cancelled coverage remains absent.
  - Evidence: `timing-curves.ts#finalPlantingCoverage/#FINAL_PLANTING_VOID_FACTOR`, `scheduler/carry-over.ts#autoResumeDecision/#cancelParityKindForOrder/#OVERDUE_AUTO_CANCEL_DAYS`, `scheduler/index.ts#runScheduler`, `work-orders.ts#cancelWorkOrder`.

- **Maintenance and calibration**
  - Public: `schedule_maintenance` (`{machineId}`; phase E, available on owned machines), `calibrate_equipment` (`{machineId, kind, workerId?}`; phase M/A/E); `repair_machine` is the repair path.
  - Handler/tick: `machinery-system.ts#runScheduledMaintenance` checks hours/odometer and Night service; `applyMachineWear`, `breakdownHazard`, `rollBreakdown`; `calibrationOverdue` in `regimeFuelUplift` and crop completion.
  - Persisted: `machine.engineHours`, `lastServiceEngineHours`, `odometerKm`, `condition`, `outOfService`, `readyTick`, `calibrationDays`, `maintenanceScheduled`.
  - Observation: `service-due:...` deadlines, `SERVICE_DUE`, `CALIBRATION_STATUS`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `machine:condition_service:<id>` with `schedule_maintenance`/`calibrate_equipment` tools.
  - Recovery: paid service resets `lastServiceEngineHours` and odometer, `repairMachine` restores condition only, `calibrate_equipment` stamps one kind.
  - Outlet: `machineWorkRateFactor` and jobs use condition; repair quotes and `resaleValueAtCondition` value the machine; `machineServiceOverdue` blocks bad-capability dispatch.
  - Settlement: service cost separates `repairs` debit/cash credit; wear and repair change machine resale and therefore NAV; calibration accrues worker pay.
  - Evidence: `machinery.ts#machineHoursUntilService/#machineServiceOverdue/#applyMachineWear/#breakdownHazard/#repairMachine/#MACHINE_SERVICE_INTERVAL_HOURS`, `machinery-system.ts#runScheduledMaintenance`, `calibration.ts#calibrationOverdue/#CALIBRATION_KINDS`.

- **Waste and deadstock**
  - Public: `collect_waste` (`{collected:true, duty?}`), `contain_spill` (`{spillId, dutyKind?}`), `get_waste_status`; immediate waste is recorded by `record_spill`/operations.
  - Handler/tick: `advanceWasteNightTick` from `finance/lending-night.ts:237`; `wasteInspectionOutcome`; `chargeWasteDuty`; `recordViolation` is available but not called by this path.
  - Persisted: `extendedSystems.waste.lastCollectionDay/YearIndex`, `spills[].containedAt`, `programsState.applications/funds`, `notices`, ledger postings, `livestock.movements[].kind='death'`.
  - Observation: `COLLECTION_MISSED`, `SPILL_PENALTY`, `NOTICE_FINE`, `WASTE_INSPECTION`, `DEAD_STOCK_OVERDUE`; `get_waste_status`; `deadStockDisposalGate` and `predationAlerts` only when the herd has `predation`.
  - Recovery: `collect_waste` (idempotent same day), `contain_spill`, `manage_predation action=dispose`, `file_report`/`get_waste_status`.
  - Outlet: `lotConsumptionBlock`/`sharedOutletLotBlock` for unsafe forage and consumption lots; dead/unsound lots are refused by `livestockSaleGate` and `lotGradeHoldQuarantineBlock`.
  - Settlement: `chargeWasteDuty` posts `utilities/cash`; spill liability posts `fines/cash` with `wasteChargeOnceKey`; missed pickup currently posts no ledger mutation.
  - Evidence: `waste-system.ts#wasteCollectionDue/#advanceWasteNightTick/#deadStockDeadlineHours/#noticeFineCents/#wasteNightLiabilityAccrualCents/#chargeWasteDuty`, `compliance.ts#recordViolation`.

- **Owner workload**
  - Public: `get_owner_status`, `get_wellbeing_status`; workload is accumulated from work-order operator hours, not a separate omit tool.
  - Handler/tick: `advanceOwnerWellbeingTick` in `labor-system.ts:436` calls `advanceOwnerWellbeing`; `capacityResourcesForState` feeds `fatigueCapacityMultiplier` and `capacitySlipRisk`; `slipForOperator` feeds `runScheduler`.
  - Persisted: `extendedSystems.wellbeing.fatigue/sleepDebt/stress/consecutiveWorkDays/workedHoursToday`.
  - Observation: owner status (`band`, `score`, `slipRate`, `restDayRecommended`), `WELLBEING_STATUS`, capacity resources.
  - Recovery: a day with `<0.5` owner hours is a rest day; `advanceOwnerWellbeing` reduces fatigue by 18 and sleep debt by 25, bounded at zero.
  - Outlet: health/worker outcomes and work-order throughput; no buyer gate for the owner.
  - Settlement: no direct ledger posting; capacity/slip affects work completion and therefore later sales/COGS.
  - Evidence: `wellbeing-system.ts#advanceOwnerWellbeing/#workOrderSlipRate/#heroScheduleDetected`, `scheduler/capacity.ts#fatigueCapacityMultiplier/#capacitySlipRisk`, `scheduler/index.ts#slipForOperator`.

## Gate 01 gaps

- `advanceWasteNightTick` never posts a missed-collection fine or `recordViolation`; the missing pickup exists only as a notice. **Not fully reachable as a consequence.**
- `NOTICE_TO_COMPLY` is read by `advanceWasteNightTick` but no current source writer emits it. **The fine clock is not reachable in a normal run.**
- `heroScheduleDetected` has no production caller. **The named overload detector is not reachable as an observation.**

**Positive control:** every other listed writer has a concrete handler and a persisted state mutation, so those clocks survive a replay of the specified public action.

