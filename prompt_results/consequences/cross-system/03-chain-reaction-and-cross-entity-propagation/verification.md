# Verification

## Method

Source-only audit of `/workspace/farmer-bench` (git HEAD `688b1b415`). No test, lint, typecheck, `lat check`, dispatcher probe or provider was run.

## Authorized probe evidence

None. Runtime behaviour is **not re-probed**.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Matrix anchors exist | `grep` for each named symbol | All present: `HealthEpisodeState`, `HerdState`, `settleMortality`, `movementEvasionFromHerd`, `standstillStatus`, `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `lotConsumptionBlock`, `wetHoldingHours`, `wetBinSpoilageBu`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `dryGrainLot`, `storageAirForDay`, `applyMachineWear`, `breakdownHazard`, `machineServiceOverdue`, `capacityResourcesForState`, `autoResumeDecision`, `checkIrrigationFeasibility`, `pipeBurstIrrigationGate`, `applyBurstFromField`, `applyBurstToField`, `isTrafficable`, `checkApplicationLabel`, `DRIFT_MIN_WIND_MPH`, `DriftComplaintChain`, `recordDriftComplaint`, `communityTermsMultiplier`, `driftComplaintRisk`, `nearestSensitiveNeighbour`, `rollInjury`, `rollWorkerIllness`, `workerAvailable`, `createSchedulerSystem`, `runScheduler`, `postLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav`, `bankruptcyReason` |
| Drift chain is live | `grep` callers | Filed from `crop-interventions.ts:412`; terms read at `marketing-contracts.ts:1320`, `registry/community.ts:450`, `observe-views.ts:1315` |
| Drift risk is bounded | read `community.ts:824` | `Math.min(0.9, ...)` |
| Burst propagates | `grep` callers | `agronomy.ts:2140` applies burst; `water-rights.ts:1692` gates irrigation; `repair_burst_pipe` clears via `clearBurstFromField` (`:1081`) |
| Processor helper call sites gate first | read `markets.ts:1505,1722`, `registry-livestock-depth.ts:528,676` | Sale gate precedes; helper receives no disease booleans (F2) |
| Honey outlet coverage | `grep apiarySaleBlocked/honeyTradeBlocked` | `community.ts:400`, `apiary.ts:34`, `registry-apiary-harvest.ts:40`, `registry-livestock-sales.ts:464-468` (F3) |
| Ledger once/balanced | read `ledger.ts:147-260` | Closed-period throw, balance check, monotone ids, `onceKey` |
| Implementation-map docs | directory listing | Four named documents absent (coverage caveat) |

## Replay and year-boundary assertions (source-derived, not executed)

- Seeds 2/3: deterministic ordering and seeded draws; no replay run.
- 730 days: carriers use absolute ordinals or monotone counters; no replay run.
- `realism_v1` per-pen/zone/grid spread was not exercised.

## Explicit non-re-probed statements

- No tool, dispatcher call or provider call was made.
- No test/lint/typecheck/`lat check` was run (batch rules).
- F1–F3 are static findings; runtime impact is inferred from code.
- Economic results are source conclusions, not measured runs.
