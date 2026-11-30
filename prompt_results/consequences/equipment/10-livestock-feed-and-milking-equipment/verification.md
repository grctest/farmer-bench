# Verification — livestock feed and milking equipment

Runtime NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains or
live providers were run. All claims are source-derived; none asserts runtime success.

## Source checks performed

- Read current prompt file and `prompts/consequences/README.md`; read non-test
  `lat.md/*.md` docs plus root README/CHANGELOG as the implementation map.
- Read `src/farmbench/engine/dairy-operations.ts` bootstrap region (lines 55–109):
  `dairyBootstrapPath` five steps with tool mapping.
- Searched `src/` for callers of `dairyBootstrapPath` (definition only),
  `consumeHerdIncidentTick` (definition only), `fishSpillContainmentQuote`
  (definition only), `bulkTankObservation` (live: observe, observe-views,
  observe-alerts, livestock registries), `tankDumpNotice` (live: livestock-tick,
  observe-alerts), `herdHealthAlerts`/`herdWorkAlerts`/`waterOpsAlerts` (live).
- Verified ration, milking, tank, health/work, wear/repair/valuation symbol definitions
  listed below via definition search.

## Symbols verified (definition + live caller unless noted helper-only)

`evaluateRation`, `herdRationStatus`, `assessFeedHazard`, `rationSwitchPenalty`,
`dailyMilkKg`, `missedMilkingFactor`, `milkAndBlock`, `milkGrade`, `milkSccDiscountFactor`,
`milkSettlementMultiplier`, `milkSettlementValueCents`, `milkSpoilageShare`,
`dairyTankTick`, `nextTankTempC`, `headWeightedTankTempC`, `tankCoolingOk`,
`bulkTankCoolerCapacityCPerTick`, `servicedCoolerCapacityCPerTick`, `coolerForHerd`,
`bulkTankServiceable`, `tankDumpNotice`, `tankDumpShare`, `dumpedMilkLossCents`,
`bulkTankObservation`, `recordHealthTaskOutcome`, `herdHealthAlerts`, `advanceHerdWorkNight`,
`herdWorkCompletionGate`, `herdWorkAlerts`, `applyMachineWear`, `breakdownHazard`,
`machineGrounded`, `repairMachine`, `repairQuoteCents`, `repairDowntimeDays`,
`calibrateToolEntry`, `applyCalibrationConsequences`, `resaleValueAtCondition`,
`auctionSettlement`, `recordMachineSpill`, `cleanMachineSpill`, `applyMachineFireDamage`,
`buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`,
`scoreFarmRun`, `assertStateInvariants`. Helper-only: `dairyBootstrapPath`,
`consumeHerdIncidentTick`, `fishSpillContainmentQuote`, `settleMachineFireCleanup`.

## Replay / year-boundary assertions (source-derived, not executed)

- Duplicate scheduler/shop completion and replay guarded by task gates, per-event fire
  stamps and per-spill `onceKey` — by code reading.
- Day-365 rollover: no silent reset of condition, hours, service debt, herd health, SCC,
  contamination flags, spoilage, temperature history, feed hazard, withdrawal or damaged
  output found; lay-up year-scoped without phantom slots — by code reading.

## Run identity

Seeds 1/2/3, `standard`, opening default (`H-001` layer), full observability, herd
detail, baseline, standard, pragmatist, 365 days (730 carryover). No probe authorized/run.

## Explicitly unverified

- Runtime success of any dispatcher path; magnitude economics beyond source bounds;
  donation/feed/slaughter/insurance/salvage/collateral parity for refused milk;
  caller-override resistance at every edge; feed/milk spill and feed/herd fire writers.
