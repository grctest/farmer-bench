# Findings and fixes — feed and milking equipment

Severity order: Critical, High, Medium, Low. Prior IDs (F-D1…F-D7) re-checked against
current source; each finding cites exact file/symbol, caller chain, before/after,
ledger/NAV effect, evidence class, fix and paired regressions.

## Critical

None established. No state corruption, harness crash, mint or core-loop blocker found.

## High

### F-D6 (still open) — Refused/dumped milk outlet parity unverified

- Severity: High.
- Finding: `milkGrade` → `milkSccDiscountFactor`/`milkSettlementMultiplier` →
  `milkSettlementValueCents` and the dump path (`tankDumpShare`/`tankDumpNotice`/
  `dumpedMilkLossCents`) are verified at the processor gate, but donation, feed
  diversion, custom slaughter, insurance, salvage and collateral as alternate exits for
  dumped/refused milk were not verified to consume the same spoilage/quality gate.
- Caller chain: verified outlets traced; alternate outlets absent from traced paths.
- Before/after: refused/dumped truth persists; whether alternate outlets read it is
  unverified. Ledger/NAV: potential unpriced exit.
- Evidence class: source-verified (core gate verified; outlet parity absent).
- Fix: route every milk exit through `milkGrade`/spoilage truth or a documented lawful
  fallback (zero-value disposal + posted cost); one negative regression per outlet.
- Positive regression: safe milk → full settlement at the processor.
- Negative regression: dumped/refused milk per alternate outlet → same gate applies,
  no cash mint.

## Medium

### F-D1 (narrowed, still open as Low) — Bootstrap disclosure helper-only

- Severity: Low (downgraded from High: gating is intended catalog economics, and
  disclosure now exists).
- Finding: `tmr_mixer`/`milking_parlor`/`bulk_tank` remain absent from `starting_fleet`
  with 7/28/14-day leads and million-cent prices, and opening `H-001` is layer
  (`src/farmbench/engine/scenario.ts#buildStartingState`). `dairyBootstrapPath`
  (`src/farmbench/engine/dairy-operations.ts`) now discloses the five-step acquisition
  order mapped to public tools, but has no live caller, so planning guidance is unwired.
- Evidence class: source-verified + committed-artifact.
- Fix: surface the bootstrap disclosure in the acquisition/planning tool output, or
  document the intended order in tool help.
- Positive regression: funded purchase + dairy herd → all three chains triggerable.
- Negative regression: no purchase/dairy herd → consequences correctly unreachable,
  no phantom dairy output.

### F-D2 (still open, narrowed) — Feed/milk-product spill path missing

- Severity: Medium.
- Finding: machine-fluid spill is now live (Night `settleMachineSpills`), but no
  spill-state creator, containment/cleanup action, cost writer, soil/water spread hook
  or reporting threshold was found for feed/milk/waste product in the traced seams.
- Evidence class: source-verified absence.
- Fix: product-spill state + contain/clean actions with cost, spread via existing
  soil/water writers, reporting hook, observation/refusal coupling.
- Positive regression: intact handling → no spill state or cost.
- Negative regression: mixer/tank product spill → cleanup charge, spread, settlement,
  once-only and persistent.

### F-D3 (still open, narrowed) — Fire to feed/herd unwired

- Severity: Medium.
- Finding: machine fire damage/settlement scaffolding is live, but no event/fire writer
  reaching stored feed or the herd was found in the traced seams.
- Evidence class: source-verified absence.
- Fix: fire-exposure writer (feed destruction, herd harm, liability) with observation,
  paid recovery and valuation coupling; or document as design boundary.
- Positive regression: maintained electrics/housing → no fire exposure.
- Negative regression: fire event → feed/herd loss, liability, discounted value,
  settled once.

### F-D4 (still open) — Contamination persistence to outlets partial

- Severity: Medium.
- Finding: `FEED_HAZARD_CODES` / `feedHazardFromCatalog` / `assessFeedHazard` flag
  contaminated feed, but persistence of contamination into stored milk, calves and water
  — and refusal driven by that persisted contamination rather than caller relabeling —
  is only partially traced to outlets.
- Evidence class: source-verified (flags verified; end-to-end outlet coupling partial).
- Fix: persist a contamination stamp on milk lots/herd/water through settlement,
  consume in every sale/refusal gate, clear only via paid cleanout/remediation.
- Positive regression: clean changeover + clean water → no stamp, full grade.
- Negative regression: contaminated ration → stamp persists into milk inventory,
  processor refuses/discounts, remediation clears at cost.

### F-D5 (still open) — Cleanout/CIP as persisted state partial

- Severity: Medium.
- Finding: no distinct persisted cleanout state with cost, effect on ration/milk
  settlement and observation coupling was verified (unlike service clocks and
  calibration stamps, which are verified live).
- Evidence class: source-verified partial trace.
- Fix: persist `lastCleanoutDay`/cleanliness per asset, read in
  `evaluateRation`/`milkAndBlock`/`dairyTankTick`, charge cleanout, surface in
  `bulkTankObservation`/health alerts.
- Positive regression: timely cleanout → better intake/grade at real cost.
- Negative regression: skipped cleanout → persisted cleanliness debt, degraded
  settlement, observable alert, paid recovery.

## Low

### F-D7 (still open) — Stale/forged configure-stamp diagnostics coarse

- Severity: Low.
- Finding: missing/stale stamps refused by generic `checkMachineConfigure` and cooler
  checks (`bulkTankServiceable`, `coolerForHerd`); no asset-specific diagnostic naming
  the exact stamp, herd id or cooler-capacity delta was verified.
- Evidence class: source-verified.
- Fix: asset-specific stale-stamp diagnostics in the refusal + observation payload.
- Positive regression: fresh stamps → silent pass.
- Negative regression: stale/forged stamp → refusal naming stamp + `calibrate_equipment`.

## Resolved since prior audit

- Prior F-D1 (chains unreachable / no bootstrap path) → NARROWED, downgraded to Low:
  purchase-gating confirmed as intended catalog economics; bootstrap order now disclosed
  via `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath` (committed logic,
  helper-only caller status tracked above). No phantom-output mint found either way.
- Prior F-D3 (no fire path, machines) → RESOLVED for machines:
  `rollMachineFireIgnition` → `src/farmbench/engine/machinery.ts#applyMachineFireDamage`
  (Night + `src/farmbench/engine/events.ts`) with condition/downtime/NAV coupling.
  Remainder (feed/herd) continues as F-D3.
- Prior F-D2 (no spill path at all) → NARROWED: machine-fluid seam live
  (`recordMachineSpill`/`containMachineSpill`/`cleanMachineSpill` + Night
  `settleMachineSpills`); product-spill remainder continues as F-D2.
- Prior F-D4/F-D5/F-D6/F-D7 → unchanged, still open as above.

## Verified as current (not findings)

- V-E1: catalog rows (capabilities, mounts, stalls, capacity, leads, prices) for all three ids.
- V-E2: ration core — `TMR_COMPONENTS`, `RATION_PRODUCTS`, `SPECIES_RATIONS`,
  `evaluateRation`, `herdRationStatus`, `FEED_HAZARD_CODES`, `feedHazardFromCatalog`,
  `assessFeedHazard`, `rationSwitchPenalty`, `sortingWastePct`, `assessBunkSpace`.
- V-E3: husbandry gating — `ROUTINE_PROCEDURES`, `applyRoutineProcedure`,
  `stockOperatorQualified`, `husbandryProcedureScore`.
- V-E4: milking/settlement — `dailyMilkKg`, `missedMilkingFactor`, `milkAndBlock`,
  `deriveMilkComponents`, `milkGrade`, `MILK_SCC_THRESHOLDS`, `mastitisSccUplift`,
  `milkSccDiscountFactor`, `milkSettlementMultiplier`, `milkSettlementValueCents`.
- V-E5: tank simulation with live tick callers — `dairyTankTick`, `nextTankTempC`,
  `headWeightedTankTempC`, `tankCoolingOk`, `BULK_TANK_CAPACITY_L`, `TANK_TEMP_SAFE_MAX_C`,
  `bulkTankCoolerCapacityCPerTick`, `servicedCoolerCapacityCPerTick`, `coolerForHerd`,
  `bulkTankServiceable`, `tankDumpNotice`, `tankDumpShare`, `dumpedMilkLossCents`,
  `bulkTankObservation` (callers in `livestock-tick`, `observe-alerts`, `observe-views`,
  registry sale paths).
- V-E6: health/work Night passes — `HEALTH_TASKS`, `scheduleHealthProgramme`,
  `dueHealthTasks`, `recordHealthTaskOutcome`, `herdHealthAlerts`, `HERD_WORK_KINDS`,
  `advanceHerdWorkNight`, `herdWorkCompletionGate`, `herdWorkAlerts`.
- V-E7: wear/failure/repair/valuation/settlement loop — `applyMachineWear`,
  `breakdownHazard`, `machineGrounded`, `GROUNDED_CONDITION`, `repairMachine`,
  `repairQuoteCents`, `repairDowntimeDays`, `calibrateToolEntry`,
  `applyCalibrationConsequences`, `resaleValueAtCondition`, `auctionSettlement`,
  `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`,
  `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants`.
