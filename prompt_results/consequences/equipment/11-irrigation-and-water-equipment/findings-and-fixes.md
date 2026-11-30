# Findings and fixes — irrigation and water equipment

Severity order: Critical, High, Medium, Low. Prior IDs (F-W1…F-W6) re-checked against
current source; each finding cites exact file/symbol, caller chain, before/after,
ledger/NAV effect, evidence class, fix and paired regressions.

## Critical

None established. No state corruption, harness crash, mint or core-loop blocker found.

## High

### F-W1 (still open) — No water-contamination path with persistence and refusal

- Severity: High.
- Finding: no writer for contaminated source/lines reaching crops or livestock with a
  persisted flag, cleanup cost and refusal coupling. Flood/burst writers
  (`applyBurstToField`, `applyFloodAssetExposure`) move water and debit fields, but no
  contamination reader/refusal exists downstream. `WATER_CALLER_INPUT_HANDLING` /
  `resolveWaterCallerInput` (`src/farmbench/engine/water-rights.ts`) exist helper-only.
- Caller chain: absent.
- Before/after: contaminated vs clean water persist identically; no flag.
  Ledger/NAV: contamination is free; no refusal bites.
- Evidence class: source-verified absence.
- Fix: water-quality flag on field/water/herd set by source/line events, consumed by
  crop-quality and sale/refusal gates, cleared only by paid remediation
  (flush/replace water, line cleanout); observation with enabling tool.
- Positive regression: clean source + flushed lines → no flag, full grade.
- Negative regression: contamination event → flag persists into crops/herd, buyer
  refuses/discounts, remediation clears at cost, surviving rollover.

### F-W5 (still open) — Drought-damaged outlet parity partially closed

- Severity: High.
- Finding: verified outlets consume persisted moisture/drought truth
  (`settleVariableIrrigation`, grade gates, `auctionSettlement`), but donation, feed
  diversion, custom irrigation, insurance, salvage and collateral as alternate exits —
  and caller-override attempts (relabeled moisture, alternate buyer, forged
  grade/price) — were only partially verified to hit the same gate.
- Caller chain: verified outlets traced; alternate outlets partial.
- Before/after: damage truth persists; whether every outlet reads it is unverified.
  Ledger/NAV: potential unpriced exit.
- Evidence class: source-verified (core verified; parity partial).
- Fix: route every crop/water-dependent exit through the same moisture/drought/grade
  gate or a documented lawful fallback (zero-value disposal + posted cost); one
  negative regression per outlet plus caller-override attempts.
- Positive regression: sound output → full settlement at the buyer.
- Negative regression: drought-damaged lot per alternate outlet → same gate applies,
  no cash mint.

## Medium

### F-W2 (still open, narrowed) — No pivot-power/fire consequence path

- Severity: Medium.
- Finding: no pivot/power/fire writer reaching fuel, structures, crops or workers in the
  traced irrigation seams. The machine fire path (`rollMachineFireIgnition` →
  `applyMachineFireDamage`, live for machines) covers the pivot-as-machine only, with
  no irrigation-specific spread.
- Evidence class: source-verified absence in irrigation seams.
- Fix: pivot fire-exposure writer (condition, adjacent structure/crop loss,
  worker/liability) with observation, paid recovery and valuation coupling; or document
  as design boundary.
- Positive regression: maintained electrics/clearance → no fire exposure.
- Negative regression: fire event → condition/crop/worker loss, liability and
  discounted value persist and settle once.

### F-W3 (still open) — Burst/over-watering spill lacks containment/cleanup path

- Severity: Medium.
- Finding: `clearBurstFromField` + `BURST_PIPE_REPAIR_COST_CENTS` repair the pipe and
  debit the field, but no containment action, cleanup cost, runoff-reporting threshold
  or soil/water spread accounting beyond the field debit was verified. Volume alone not
  counted as spill. `drainageRunoffStampsFor`
  (`src/farmbench/engine/infrastructure-assets.ts`) is helper-only.
- Evidence class: source-verified (repair verified; containment partial/absent).
- Fix: spill containment/cleanup with cost, runoff spread via existing flood/soil
  writers, reporting-threshold hook, observation coupling; settle cleanup separately
  from pipe repair.
- Positive regression: intact pipes + metered rates → no spill state or cost.
- Negative regression: burst/over-watering → spill state, containment + cleanup
  charges, runoff spread and settlement, all once-only.

### F-W4 (still open) — Well/pump paired gating partially traced

- Severity: Medium.
- Finding: pump/well condition, overdue cycle (`infrastructureOverdueDays`,
  `infrastructureFailureCode`) and repair paths verified, and order gates refuse
  appropriately — but `pumpDependentOrdersGate`
  (`src/farmbench/engine/infrastructure-assets.ts`) has no verified caller, so a full
  paired-unit proof (broken pump blocks every dependent irrigation AND livestock-water
  order with one named recovery, no silent rebinding) is missing.
- Evidence class: source-verified partial trace.
- Fix: call the paired gate from order binding for crop and stock-water; one named
  recovery; paired negative regression.
- Positive regression: serviced pump → both crop and stock-water orders bind.
- Negative regression: broken pump → all dependent orders pause with one alert, repair
  re-enables once, downtime/cost posts once.

## Low

### F-W6 (still open, refined) — Caller-input/drift hardening helper-only at edges

- Severity: Low.
- Finding: caller-supplied inputs cannot override persisted authorities on verified
  paths (gate codes, `settleVariableIrrigation` reads persisted water), and sensor error
  (`BASE_MOISTURE_ERROR_MM` / `moistureNoiseMultiplier`) is correctly advisory — but
  `resolveWaterCallerInput` / `WATER_CALLER_INPUT_HANDLING`, `accrueSensorDrift` /
  `recalibrateSensor` (`src/farmbench/engine/sensor-irrigation.ts`) and
  `POWER_LOAD_SHEDDING_MODE` coupling have no verified live callers, so systematic
  override-resistance and drift economics are unwired.
- Evidence class: source-verified (core verified; edge helpers helper-only).
- Fix: wire caller-input resolution into order validation, accrue drift per Night tick
  with paid recalibration, enumerate one negative regression per caller-controlled input.
- Positive regression: honest inputs → work proceeds at published cost.
- Negative regression: forged moisture/right/grade/price or drifted sensor → refusal or
  priced consequence, no value created.

## Resolved since prior audit

- No prior finding fully closes: F-W1/F-W2/F-W3/F-W4/F-W5/F-W6 all re-confirmed open
  (F-W2/F-W3/F-W6 narrowed as the machine fire/spill and water-core seams around them
  went live). Core rights/water/winterization/burst/service/sensing/variable-rate and
  settlement seams re-verified live with callers (see Verified list) — these were never
  findings, and remain non-findings on fresh evidence.

## Verified as current (not findings)

- V-R1: pivot catalog row (`irrigate_run` + `winterise_irrigation`, T2, 12 L/h, 100 L,
  28-day lead, 12,000,000¢) and `EQUIPMENT_OPERATIONS` membership.
- V-R2: rights/water core — `applyIrrigateCompletion`, `irrigationVolumeLitres`,
  `irrigationEnergyKwh`, `irrigationEnergyCostCents`, `irrigationWindowAdvice`,
  `checkIrrigationFeasibility`, `NO_WATER_RIGHT_CODE`, `WATER_RIGHT_EXPIRED_CODE`,
  `acquireWaterRight`, `wellCapacityMm`, `DEFAULT_WELL_FLOW_LPM`,
  `droughtSeverityForState`, `pivotUniformityFactor`, `walkPivotInspection`,
  `parcelSupportsIrrigation`.
- V-R3: winterization/burst — `applyWinteriseCompletion`, `winterisationStatus`,
  `WINTERISATION_DEADLINE_DAY`, `WINTERISATION_COST_CENTS`, `burstActive`,
  `burstPipeOutcome`, `applyBurstToField`, `clearBurstFromField`,
  `pipeBurstIrrigationGate`, `PIPE_BURST_IRRIGATION_CODE`,
  `BURST_PIPE_REPAIR_COST_CENTS`, `BURST_REPAIR_WINDOW_DAYS`, `totalBurstRepairCostCents`.
- V-R4: water operations Night pass — `waterSystemStatus`, `servicePivot`,
  `PIVOT_SERVICE_COST_CENTS`, `PIVOT_SERVICE_GAIN`, `checkStockWater`,
  `STOCK_WATER_ICE_BREAKING_CENTS`, `advanceWaterOpsNight`, `recordWateringRound`,
  `waterOpsAlerts` (callers in registry + observe-views).
- V-R5: sensing/variable rate — `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM`,
  `moistureNoiseMultiplier`, `setVariableIrrigation`, `settleVariableIrrigation`,
  `variableIrrigationFactor` (callers in field-work + water-rights settlement).
- V-R6: public gates — `assertIrrigationOrderGates`, `waterToolEntries`, `waterOpsToolEntries`.
- V-R7: wear/failure/repair/settlement — `applyMachineWear`, `machineFuelBurnL`,
  `repairMachine`, `repairQuoteCents`, `applyStructureWeatherDamage`,
  `protectAssetsFromFlood`, `repairInfrastructureAsset`, `infrastructureOverdueDays`,
  `infrastructureFailureCode`, `buildObservation`, `runTick`, `postLedgerEntry`,
  `computeNav`, `scoreFarmRun`, `assertStateInvariants`.
