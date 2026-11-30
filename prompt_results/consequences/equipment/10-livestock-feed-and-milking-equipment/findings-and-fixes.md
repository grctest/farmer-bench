# Findings and fixes — feed and milking equipment

Severity order: Critical, High, Medium, Low. Every finding cites an exact file/symbol,
caller chain, persisted before/after, ledger/NAV effect, evidence class, fix, and a
paired positive/negative regression.

## Critical

None established in the traced seams. No state corruption, harness crash, money mint,
or core-loop blocker was found for the feed/milking paths.

## High

### F-D1 — Chains are purchase- and enterprise-gated from the opening state

- Severity: High.
- Finding: none of `tmr_mixer`, `milking_parlor`, `bulk_tank` is in the opening
  `starting_fleet` (`src/farmbench/catalog/data/equipment.json`), and the opening herd
  `H-001` is `layer` (`src/farmbench/engine/scenario.ts#buildStartingState`). Every
  chain therefore requires public purchase (7/28/14-day leads, millions of cents) plus
  establishing a `dairy_cow` enterprise and milking workflow. If no public path creates
  the dairy enterprise, the chains are unreachable in practice; this is recorded as a
  gap rather than invented around.
- Caller chain: purchase -> lead-time wait -> configure -> ration/milking/tank Night
  tick (`src/farmbench/engine/livestock-tick.ts#dairyTankTick`).
- Persisted before/after: opening — no machines, no dairy herd, no tank; after
  purchase — machines/enterprise exist and chains run. Ledger/NAV: acquisition cost
  gates the economics.
- Evidence class: source-verified (catalog + scenario reads).
- Fix: either publish and verify the dairy-enterprise bootstrap path (herd acquisition
  + first-milking workflow) in the same audit scope, or document the intended
  acquisition order and lead-time economics so agents can plan the 28-day parlor lead.
- Positive regression: funded purchase + established dairy herd -> all three chains
  triggerable with live Night callers.
- Negative regression: no purchase / no dairy herd -> ration/milking/cooling
  consequences correctly unreachable (no phantom dairy output), verified by absent
  state.

### F-D6 — Refused/dumped milk outlet parity is unverified (laundering risk)

- Severity: High.
- Finding: `milkGrade` -> `milkSccDiscountFactor`/`milkSettlementMultiplier` ->
  `milkSettlementValueCents` and the dump path (`tankDumpShare`/`tankDumpNotice`/
  `dumpedMilkLossCents`) are verified at the processor gate, but donation, feed
  diversion, custom slaughter, insurance, salvage and collateral as alternate exits for
  dumped/refused milk were not verified to consume the same spoilage/quality gate in
  the traced seams. A weaker outlet could launder refused milk into value.
- Caller chain: (unverified outlets — the seam is absent from the traced paths).
- Persisted before/after: refused/dumped milk truth persists; whether alternate
  outlets read it is unverified. Ledger/NAV: potential unpriced exit.
- Evidence class: source-verified (core gate verified; outlet parity absent).
- Fix: route every milk exit (donation, feed diversion, custom slaughter, insurance,
  salvage, collateral) through `milkGrade`/spoilage truth or a documented lawful
  fallback (e.g. disposal at zero value with a posted disposal cost); add a negative
  regression per outlet.
- Positive regression: safe milk -> full settlement at the processor.
- Negative regression: dumped/refused milk routed to each alternate outlet -> same
  gate applies (refusal or zero-value disposal with cost), no cash mint.

## Medium

### F-D2 — No feed/milk/waste spill creation, containment, cost or reporting path

- Severity: Medium.
- Finding: no spill-state creator, containment/cleanup action, cost writer, soil/water
  spread hook or reporting threshold was found for feed/milk/waste in the traced seams.
  Wear is not a spill proxy and was not counted as one.
- Evidence class: source-verified (absence from traced paths).
- Fix: add spill state + contain/clean actions with cost, spread via existing
  soil/water writers, reporting hook, and observation/refusal coupling.
- Positive regression: intact handling -> no spill state or cost.
- Negative regression: mixer/tank spill -> spill state, cleanup charge, spread and
  settlement, all once-only and persistent.

### F-D3 — No fire consequence path to machines, feed or herd

- Severity: Medium.
- Finding: no event/fire writer reaching the mixer, parlor, tank, stored feed or herd
  was found in the traced seams. Recorded as an explicit gap per the prompt matrix.
- Evidence class: source-verified (absence).
- Fix: add a fire-exposure writer (condition loss, feed destruction, herd harm,
  liability) with observation, paid recovery and valuation coupling; or document the
  exclusion as a design boundary.
- Positive regression: maintained electrics/housing -> no fire exposure.
- Negative regression: fire event -> condition/feed/herd loss, liability and
  discounted value persist and settle once.

### F-D4 — Contamination persistence past hazard flags is partially traced

- Severity: Medium.
- Finding: `FEED_HAZARD_CODES` / `feedHazardFromCatalog` / `assessFeedHazard` flag
  contaminated feed, and unclean-changeover/dirty-water paths exist as flags, but
  persistence of contamination into stored milk, calves and water — and refusal
  driven by that persisted contamination rather than caller relabeling — is only
  partially traced to outlets.
- Evidence class: source-verified (flags verified; end-to-end outlet coupling partial).
- Fix: persist a contamination stamp on milk lots/herd/water through settlement and
  consume it in every sale/refusal gate; clear only via paid cleanout/remediation.
- Positive regression: clean changeover + clean water -> no stamp, full grade.
- Negative regression: contaminated ration -> stamp persists into milk inventory,
  processor refuses/discounts, remediation clears at cost.

### F-D5 — Mixer/parlor/tank cleanout as a persisted state/cost path is partial

- Severity: Medium.
- Finding: cleanout/clean-in-place behavior is described around the assets, but no
  distinct persisted cleanout state with cost, effect on ration/milk settlement, and
  observation coupling was fully verified in the traced seams (unlike service clocks
  and calibration stamps, which are verified).
- Evidence class: source-verified (partial trace).
- Fix: persist `lastCleanoutDay`/cleanliness per asset, read it in
  `evaluateRation`/`milkAndBlock`/`dairyTankTick` settlement, charge cleanout, and
  surface it in `bulkTankObservation`/health alerts.
- Positive regression: timely cleanout -> better intake/grade at real cost.
- Negative regression: skipped cleanout -> persisted cleanliness debt, degraded
  settlement, observable alert, paid recovery.

## Low

### F-D7 — Stale/forged configure-stamp handling relies on generic gates

- Severity: Low.
- Finding: missing/stale stamps are refused by the generic `checkMachineConfigure`
  path and cooler-capacity checks (`bulkTankServiceable`, `coolerForHerd`), which is
  correct but coarse: no asset-specific stale-stamp report naming the exact stamp,
  herd id, or cooler capacity delta was verified.
- Evidence class: source-verified.
- Fix: add asset-specific stale-stamp diagnostics (expected vs actual stamp, herd id,
  cooler capacity) to the configure refusal and observation payload.
- Positive regression: fresh stamps -> silent pass, work proceeds.
- Negative regression: stale/forged stamp -> refusal naming the exact stamp and the
  `calibrate_equipment` recovery tool.

## Verified as current (not findings)

- V-E1: catalog rows (capabilities, mounts, stalls, capacity, leads, prices) for all
  three ids.
- V-E2: ration core — `TMR_COMPONENTS`, `RATION_PRODUCTS`, `SPECIES_RATIONS`,
  `evaluateRation`, `herdRationStatus`, `FEED_HAZARD_CODES`, `feedHazardFromCatalog`,
  `assessFeedHazard`, `rationSwitchPenalty`, `sortingWastePct`, `assessBunkSpace`.
- V-E3: husbandry gating — `ROUTINE_PROCEDURES`, `applyRoutineProcedure`,
  `stockOperatorQualified`, `husbandryProcedureScore`.
- V-E4: milking/settlement — `dailyMilkKg`, `missedMilkingFactor`, `milkAndBlock`,
  `deriveMilkComponents`, `milkGrade`, `MILK_SCC_THRESHOLDS`, `mastitisSccUplift`,
  `milkSccDiscountFactor`, `milkSettlementMultiplier`, `milkSettlementValueCents`.
- V-E5: tank simulation with live tick callers — `dairyTankTick`,
  `nextTankTempC`, `headWeightedTankTempC`, `tankCoolingOk`, `BULK_TANK_CAPACITY_L`,
  `TANK_TEMP_SAFE_MAX_C`, `bulkTankCoolerCapacityCPerTick`,
  `servicedCoolerCapacityCPerTick`, `coolerForHerd`, `bulkTankServiceable`,
  `tankDumpNotice`, `tankDumpShare`, `dumpedMilkLossCents`, `bulkTankObservation`.
- V-E6: health/work Night passes — `HEALTH_TASKS`, `scheduleHealthProgramme`,
  `dueHealthTasks`, `recordHealthTaskOutcome`, `herdHealthAlerts`, `HERD_WORK_KINDS`,
  `advanceHerdWorkNight`, `herdWorkCompletionGate`, `herdWorkAlerts`.
- V-E7: wear/failure/repair/valuation/settlement loop — `applyMachineWear`,
  `breakdownHazard`, `machineGrounded`, `GROUNDED_CONDITION`, `repairMachine`,
  `repairQuoteCents`, `repairDowntimeDays`, `calibrateToolEntry`,
  `applyCalibrationConsequences`, `resaleValueAtCondition`, `auctionSettlement`,
  `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`,
  `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.
