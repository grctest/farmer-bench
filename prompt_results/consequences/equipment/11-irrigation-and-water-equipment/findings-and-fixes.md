# Findings and fixes — irrigation and water equipment

Severity order: Critical, High, Medium, Low. Every finding cites an exact file/symbol,
caller chain, persisted before/after, ledger/NAV effect, evidence class, fix, and a
paired positive/negative regression.

## Critical

None established in the traced seams. No state corruption, harness crash, money mint,
or core-loop blocker was found for the irrigation/water paths.

## High

### F-W1 — No water-contamination path to crops/livestock with persistence and refusal

- Severity: High.
- Finding: no writer was found for contaminated water/source or dirty pivot lines
  reaching crops or livestock with a persisted contamination flag, cleanup cost, and
  refusal coupling. Soil/water spread exists for flood/burst debits
  (`src/farmbench/engine/water-rights.ts#applyBurstToField`,
  `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`), but no
  contamination reader/refusal was found downstream — exactly the reportable absence
  the prompt requires.
- Caller chain: (absent — the seam is missing from the traced paths).
- Persisted before/after: contaminated vs clean water persist identically; no flag.
  Ledger/NAV effect: contamination is free; no refusal bites.
- Evidence class: source-verified (absence established by reading the nearest writers
  and finding no contamination reader).
- Fix: add a water-quality flag on field/water/herd state set by source/line events,
  consumed by crop-quality and sale/refusal gates, cleared only by paid remediation
  (flush/replace water, line cleanout); add observation with enabling tool.
- Positive regression: clean source + flushed lines -> no flag, full grade.
- Negative regression: contaminated source event -> flag persists into crops/herd,
  processor/buyer refuses or discounts, remediation clears at cost, all surviving
  rollover.

### F-W5 — Drought-damaged output laundering through weaker outlets is partially closed

- Severity: High.
- Finding: verified outlets consume the persisted moisture/drought truth
  (`settleVariableIrrigation`, grade gates, `auctionSettlement`), but donation, feed
  diversion, custom irrigation, insurance, salvage and collateral as alternate exits
  for drought-damaged output — and caller override attempts (relabeled moisture,
  alternate buyer, forged grade/price) — were only partially verified to hit the same
  gate in the traced seams.
- Caller chain: verified outlets traced; alternate outlets not fully traced.
- Persisted before/after: damage truth persists; whether every outlet reads it is
  unverified. Ledger/NAV: potential unpriced exit.
- Evidence class: source-verified (core gates verified; outlet parity partial).
- Fix: route every crop/water-dependent exit through the same moisture/drought/grade
  gate or a documented lawful fallback (zero-value disposal with posted cost); add one
  negative regression per outlet plus caller-override attempts.
- Positive regression: sound output -> full settlement at the buyer.
- Negative regression: drought-damaged lot routed to each alternate outlet -> same
  gate applies (refusal/discount or costed disposal), no cash mint.

## Medium

### F-W2 — No pivot-power/fire consequence path

- Severity: Medium.
- Finding: no pivot/power/fire writer reaching fuel, structures, crops or workers was
  found in the traced seams. Recorded as an explicit gap per the prompt matrix.
- Evidence class: source-verified (absence).
- Fix: add a fire-exposure writer (pivot/machine condition, adjacent structure/crop
  loss, worker/liability state) with observation, paid recovery and valuation coupling;
  or document the exclusion as a design boundary.
- Positive regression: maintained electrics/clearance -> no fire exposure.
- Negative regression: fire event -> condition/crop/worker loss, liability and
  discounted value persist and settle once.

### F-W3 — Burst/over-watering spill has repair but no verified containment/cleanup path

- Severity: Medium.
- Finding: `clearBurstFromField` + `BURST_PIPE_REPAIR_COST_CENTS` repair the pipe and
  debit the field, but no containment action, cleanup cost, runoff-reporting threshold,
  or soil/water spread accounting beyond the field debit was verified in the traced
  seams. Volume alone was not counted as a spill path.
- Evidence class: source-verified (repair verified; containment partial).
- Fix: add spill containment/cleanup with cost, runoff spread via existing flood/soil
  writers, a reporting threshold hook, and observation coupling; settle cleanup
  separately from pipe repair.
- Positive regression: intact pipes + metered rates -> no spill state or cost.
- Negative regression: burst/over-watering -> spill state, containment + cleanup
  charges, runoff spread and settlement, all once-only.

### F-W4 — Well/pump breakdown gating of paired-unit work is partially traced

- Severity: Medium.
- Finding: pump/well condition, overdue cycle (`infrastructureOverdueDays`,
  `infrastructureFailureCode`) and repair paths are verified, and order gates refuse
  appropriately — but a full paired-unit gating proof (broken pump blocks every
  dependent irrigation AND livestock-water order with a named recovery, no silent
  rebinding) was only partially traced end-to-end.
- Evidence class: source-verified (partial trace).
- Fix: complete the paired-unit gate (pump `outOfService` blocks both crop and
  stock-water bindings with one named recovery), and add the paired negative
  regression.
- Positive regression: serviced pump -> both crop and stock-water orders bind.
- Negative regression: broken pump -> all dependent orders pause with one alert,
  repair re-enables once, downtime/cost posts once.

## Low

### F-W6 — Caller-supplied sensor/override hardening is advisory at the edges

- Severity: Low.
- Finding: caller-supplied moisture/weather/right/grade/price cannot override
  persisted authorities on the verified paths (published-gain rule, gate codes,
  `settleVariableIrrigation` reads persisted water), and sensor drift
  (`BASE_MOISTURE_ERROR_MM` / `moistureNoiseMultiplier`) is correctly advisory — but a
  systematic override-resistance proof for every caller-controlled field was not
  completed in this pass.
- Evidence class: source-verified (core verified; edge enumeration partial).
- Fix: enumerate every caller-controlled water input, assert each is either refused or
  repriced against the persisted authority, and add one negative regression per input.
- Positive regression: honest inputs -> work proceeds at published cost.
- Negative regression: forged moisture/right/grade/price -> refusal or priced
  consequence, no value created.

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
  `BURST_PIPE_REPAIR_COST_CENTS`, `BURST_REPAIR_WINDOW_DAYS`,
  `totalBurstRepairCostCents`.
- V-R4: water operations Night pass — `waterSystemStatus`, `servicePivot`,
  `PIVOT_SERVICE_COST_CENTS`, `PIVOT_SERVICE_GAIN`, `checkStockWater`,
  `STOCK_WATER_ICE_BREAKING_CENTS`, `advanceWaterOpsNight`, `recordWateringRound`,
  `waterOpsAlerts`.
- V-R5: sensing/variable rate — `sensorIrrigationAdvice`, `BASE_MOISTURE_ERROR_MM`,
  `moistureNoiseMultiplier`, `setVariableIrrigation`, `settleVariableIrrigation`,
  `variableIrrigationFactor`.
- V-R6: public gates — `assertIrrigationOrderGates`, `waterToolEntries`,
  `waterOpsToolEntries`.
- V-R7: wear/failure/repair/settlement — `applyMachineWear`, `machineFuelBurnL`,
  `repairMachine`, `repairQuoteCents`, `applyStructureWeatherDamage`,
  `protectAssetsFromFlood`, `repairInfrastructureAsset`, `infrastructureOverdueDays`,
  `infrastructureFailureCode`, `buildObservation`, `runTick`, `postLedgerEntry`,
  `computeNav`, `scoreFarmRun`, `assertStateInvariants`.
