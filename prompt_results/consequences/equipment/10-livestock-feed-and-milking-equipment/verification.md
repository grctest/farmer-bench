# Verification

Static re-verification on 2026-12-28 against the current `src/`, `lat.md/`,
`README.md`, `CHANGELOG.md` and catalog tree. **No runtime probe, test, lint,
typecheck, `lat check`, full check chain or provider was run.** Claims are
**source-verified** or **committed-artifact**; no `runtime-probed` claims.

## Evidence contract compliance

- Read the non-test `lat.md/` implementation map: `tool-catalog.md`,
  `tool-plumbing.md`, `tools.md`, `livestock.md`, `livestock-systems.md`,
  `machinery-labor.md`, `scoring.md`, `invariants.md`, `state-model.md`,
  `finance.md`, `finance-night.md`, `catalog-domains.md`, `catalog-loaders.md`,
  plus `README.md` and `CHANGELOG.md` (dairy/milking entries).
- Source-first: read `equipment.json`, `equipment.ts`, `scenario.ts`,
  `livestock-ration.ts`, `dairy-operations.ts`, `herd-health-programme.ts`,
  `herd-work.ts`, `routine-husbandry.ts`, `machinery.ts`,
  `machinery-system.ts`, `shop.ts`, `grazing.ts`, `species-husbandry.ts`,
  `observe-alerts.ts`, `registry-livestock*.ts`, `registry/inputs.ts`,
  `registry/animal-care.ts`, `registry/machinery*.ts`, `emergency-response.ts`,
  `events.ts`, `tick.ts`, `scoring.ts`, `ledger.ts`, `invariants-livestock.ts`.
- Prior `prompt_results/` was consulted only for "Resolved since prior audit" in
  [findings-and-fixes.md](findings-and-fixes.md).

## Source anchor resolution

| Anchor | Present | Caller exists | Notes |
|---|---|---|---|
| `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | catalog equipment map |
| `engine/scenario.ts#STRUCTURES` | yes | yes (internal) | opening structures constant; not exported by design |
| `engine/livestock-ration.ts#TMR_COMPONENTS` | yes | yes (evaluateRation, mix) | |
| `#SPECIES_RATIONS`, `#evaluateRation`, `#herdRationStatus` | yes | yes | |
| `#FEED_HAZARD_CODES`, `#feedHazardFromCatalog`, `#assessFeedHazard` | yes | yes (feed handler) | |
| `#rationSwitchPenalty`, `#sortingWastePct`, `#assessBunkSpace` | yes | yes (feed/Night) | |
| `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes (routes/tools) | |
| `engine/dairy-operations.ts#dailyMilkKg` | yes | yes (Night helpers) | |
| `#missedMilkingFactor`, `#milkAndBlock` | yes | yes (Night/collect) | |
| `#deriveMilkComponents`, `#milkGrade`, `#milkSccDiscountFactor` | yes | yes (collect/sale) | |
| `#milkSettlementMultiplier`, `#milkSettlementValueCents` | yes | yes (sale) | |
| `#milkSpoilageShare`, `#dairyTankTick`, `#nextTankTempC` | yes | yes (sale/Night) | |
| `#headWeightedTankTempC`, `#tankCoolingOk`, `#bulkTankObservation` | yes | yes (sale/observe) | |
| `#BULK_TANK_CAPACITY_L`, `#TANK_TEMP_SAFE_MAX_C` | yes | yes | |
| `#bulkTankCoolerCapacityCPerTick`, `#servicedCoolerCapacityCPerTick` | yes | yes (cooler) | |
| `#coolerForHerd`, `#bulkTankServiceable` | yes | yes (Night/collect) | |
| `#tankDumpNotice`, `#tankDumpShare`, `#dumpedMilkLossCents`, `#bulkTankObservation` | yes | yes (Night/sale) | |
| `engine/herd-health-programme.ts#HEALTH_TASKS`, `#scheduleHealthProgramme`, `#dueHealthTasks`, `#recordHealthTaskOutcome`, `#herdHealthAlerts` | yes | yes (tools/observe) | |
| `engine/herd-work.ts#HERD_WORK_KINDS`, `#advanceHerdWorkNight`, `#herdWorkCompletionGate`, `#herdWorkAlerts` | yes | yes | |
| `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#breakdownHazard` | yes | yes | mixer/parlor |
| `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineWorkRateFactor` | yes | yes | |
| `#machineFuelBurnL`, `#machineHoursUntilService`, `#machineServiceOverdue` | yes | yes | |
| `#coldStartFailureRisk`, `#machineColdExposureLossPct` | yes | yes (Night) | |
| `#repairMachine`, `#repairQuoteCents`, `#repairDowntimeDays` | yes | yes (tools/shop) | |
| `#checkMachineConfigure` | yes | yes (work-order activation/configure tool) | not used by the three dairy assets |
| `#resaleValueAtCondition`, `#auctionSettlement` | yes | yes (sale/NAV) | |
| `#recordMachineSpill`, `#cleanMachineSpill` | yes | yes (machinery-system) | |
| `engine/machinery-system.ts#createMachinerySystem` | yes | yes | Night scheduler |
| `#runScheduledMaintenance`, `#applyMachineLayUp`, `#applyCalibrationConsequences` | yes (private) | yes (Night) | |
| `#rollMachineFireIgnition` | yes | yes (Night) | reachable only for work-order machines — F-02 |
| `#settleMachineSpills` | yes | yes (Night) | |
| `engine/shop.ts#openRepairJob`, `#completeRepairJob` | yes | yes (manage_shop) | |
| `engine/observe.ts#buildObservation` | yes | yes | |
| `engine/tick.ts#runTick` | yes | yes | |
| `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | yes | yes | |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | |
| `engine/grazing.ts#consumeHerdIncidentTick` | yes | yes (species-husbandry) | |
| `engine/species-husbandry.ts#fishSpillContainmentQuote` | yes | **no** | zero callers — F-13 |
| `engine/dairy-operations.ts#milkAndBlock`, `#shouldDryOff` | yes | yes | |
| `engine/dairy-operations.ts#createDairyProductSpill`, `#cleanDairyProductSpill` | yes | yes (machinery-system) | |

## Source-derived arithmetic checks (no execution)

- `tankDumpShare`: 4 °C → 0; 6 °C → 0.4; 9 °C → 1.0.
- `nextTankTempC` with failure on: 3 → 6 → 9 (2-tick event dumps the load);
  with default cooler 1.5 °C/tick at 20 °C ambient: passive gain at 3 °C is
  `min(4, (20−3)×0.12) = 2.04`, so steady state is `3 + 2.04 − 1.5 = 3.54`
  eventually to equilibrium 7.5 °C (passive 1.5 at 7.5) → dumpShare 0.7.
  Serviced capacity at 20 °C is `max(1.5, 2.04) = 2.04`, which holds 3 °C.
- `mastitisRiskFromMissedMilking(2, 200, 100)`: addedCases 1,
  `sccUplift = min(600, 300 + 80) = 380`.
- `missedMilkingFactor(3) = 0.55`.
- `milkSpoilageShare(9, 24) = 1.0`; `milkSpoilageShare(6, 24)`:
  warmth = 0.4, hours/12 = 2 → 0.8.
- `dairyIncidentCleanupCostCents(10) = 6,000c`; residual 25 pts → 18.75 after
  one CIP; full decay after repeated Nights.
- `auctionSettlement(1,000,000)` = 30,000 commission + 15,000 transport =
  955,000 net.
- Capital: 6 cows × 200,000 = 1,200,000; new assets = 14,700,000; cash
  10,000,000 → not affordable without financing/used/lease.

## Replay and year-boundary assertions (source-derived)

- **Replay:** `runTick` advances clock and systems in canonical order;
  deterministic seeds via `uniform(seed, …)`; once-keys in ledger prevent
  re-posting; `result` includes completed clock. No hidden state found that
  would break replay.
- **Year boundary:** `layUpYearIndex` is compared with `=== yearIndex` and
  `layUpThroughYearIndex` persists cover; calibration stored as absolute
  `dayOrdinal`; `readyTick` is absolute ticks; `fedTMRUntil` compares year and
  day; `tankTempC`, `scc`, `mastitis`, `feedLot`, `incident`, `productSpill`,
  `treatments`, `quarantine` are not reset on rollover.
- **Replay risk found:** non-once-keyed `cool_tank`/`service_cooler` (F-05);
  first-mix fuel tank grant (F-06).

## Non-re-probed statements

- Runtime behaviour of the fixed-seed public dispatcher was **not** observed.
- All `Evidence` cells in [causal-chain-matrix.md](causal-chain-matrix.md) are
  **source-verified** reasoning from current code, not runtime output.
- No source, test, catalog, config or `lat.md/` file was modified. Only the
  report files in this folder were overwritten.

## Summary

| Check | Count |
|---|---|
| Anchor groups checked | 40+ |
| Missing anchors | 0 |
| Zero-caller anchor | 1 (`fishSpillContainmentQuote`) |
| Findings (Critical/High/Medium/Low) | 0 / 4 / 8 / 2 |
| Gate verdict | Partially functional overall |
