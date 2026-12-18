# Stage 13 — Profit, invariants and repeatability (oats)

**Stage result: not verifiable.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified for plumbing; no runtime probe, no second-season execution, no economics lane.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | Tools for the full cost/revenue surface are registered: `order_input`, planting/fertilise/spray/harvest work orders, `manage_storage`, `sell_spot`, contracts, credit, insurance. | `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState` | source-verified |
| Reachable | Cash/credit/capacity gates can be satisfied in principle; no hidden state required by source inspection. | `scheduler/capacity.ts#capacityResourcesForState`; `credit.ts#creditDecision`; `finance.ts` | source-verified |
| Executed | Ledger double-entry, tick system order, Night finance composer and scoring are live and universally applied. | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `finance-system.ts#createFinanceSystem`; `scoring.ts#scoreFarmRun` | source-verified |
| Effective | Costs settle through the ledger: 2.5 bu/ac seed at 32 lb/bu, 60 lb/ac N, P/K, lime, crop protection, 340 L/ha planting, fuel, drying, freight, insurance, hired custom work; revenue through graded 400¢/bu grain plus straw. | `seed-populations.ts`, `crop-completion.ts`, `scheduler/index.ts#postWorkOrderCosts`, `drying.ts`, `elevator.ts`, `markets.ts`, `crop-completion-harvest.ts` | source-verified |
| Effective | Inventory/NAV/scoring include grain and straw lots, growing crop value and liabilities; `scoreFarmRun` folds NAV twice (holding + forced) and shares `bankruptcyReason` with snapshots. | `scoring.ts#scoreFarmRun/#computeNav/#forcedLiquidationBreakdown/#bankruptcyReason`; `state/nav.ts#navFor`; `crop-valuation.ts#growingCropValueCents` | source-verified |
| Durable | `assertStateInvariants` runs at run creation, each tick, dispatcher commit and persistence; harvest summaries retain four crop years. | `facade.ts` 218/278/333/382; `tick.ts` 117; `dispatcher.ts` 1620; `harvest-summary.ts#assertHarvestSummaryState` | source-verified |
| Repeatable | Rotation memory, pathogen pressure and stubble/residue state are persisted (`fieldHistory`, `field.cropQuality`, residue) and bounded to four seasons; a second-season path exists structurally. | `field-history.ts#rotationAcceptance`, `#withFieldHistoryOncePerCropYear`; `crop-quality.ts#rotationPathogenPressure`; `crop-completion-harvest.ts` residue | source-verified |
| Repeatable | Guard paths fail safely in source: late/frozen planting (`frostPlantingGate`, `soilTemperatureGate`), untrafficable field (`isTrafficable`), broken combine (`machineCapabilityVerdict`), wet/mouldy bin (`siloHeatingRisk`, `effectiveGradeForLot`). | `water-rights.ts#frostPlantingGate`, `soil.ts#isTrafficable`, `scheduler/machine-capability.ts#machineCapabilityVerdict`, `drying.ts#siloHeatingRisk` | source-verified |
| Repeatable | **No fixed-seed oats economics lane** and **no runtime probe**: `runner/scripted.ts#SCRIPTED_CROP_ROTATION` is `['corn_early','soybean']`; no oats-specific scripted season exists. No 365-day terminal-state claim can be made. | `runner/scripted.ts` 31; no probe run (operator constraint) | not re-probed |
| Repeatable | 32 lb/bu and 90 bu/ac produce sensible bushel accounting in source (seed conversion, grade bands, lot accounting, mould coefficient), but economic viability is not inferred from the scripted reference or one seed. | `core/units.ts`, `seed-populations.ts`, `crop-quality.ts#grainTestWeightBand`, `drying.ts#mycotoxinCoefficientForProfile` | source-verified (math); economic result not verifiable |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| full cost/revenue plumbing live | source-verified | ledger, scheduler, drying, markets modules |
| NAV/scoring include oats grain + straw | source-verified | `scoring.ts`, `state/nav.ts`, `crop-completion-harvest.ts` |
| invariants survive tick/year boundary | source-verified | `assertStateInvariants` callers, `harvest-summary.ts` |
| rotation/stubble durable 4 seasons | source-verified | `field-history.ts`, `crop-quality.ts` |
| guard paths fail safely | source-verified | cited gates |
| 365-day oats terminal run / profitability | **not re-probed / not verifiable** | no probe, no oats economics lane |

## Verdict

Technical support is source-verified end to end. **Economic viability is not verifiable**
without a permitted fixed-seed runtime probe or an oats economics lane, and a second-season
run was not executed. A fixed-seed 365-day oats path reaching terminal state without
harness faults is **not claimed** by this source-only audit.
