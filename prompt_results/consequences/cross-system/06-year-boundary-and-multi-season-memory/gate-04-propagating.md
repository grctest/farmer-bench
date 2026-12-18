# Gate 4 - Propagating

**Verdict: Fully functional.**

Legacies reach next-year fields, herds, lots, buyers and payables through persisted ids and persisted fields - not through closure state or a hidden cache.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` through work orders (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`); livestock sales/processing (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`); `settle_elevator` (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`); `get_upcoming_obligations` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`). |
| Registration and availability predicate | Registry superset filtered by `availableToolsForState`; elevator settlement requires a same-day `schedule_delivery` booking (`lat.md/tool-catalog.md`, committed-artifact). |
| Handler | Planting order builder; sale handlers; `settleElevator`; `upcomingObligationItems` reader. |
| Engine mutation | `src/farmbench/engine/field-history.ts#plantingRotationQuality` reads the four-season history; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` converts it to a quality factor; `src/farmbench/engine/crop-operations.ts` consumes the factor at planting. |
| Scheduler/Night caller | `src/farmbench/engine/tick.ts#runTick` invokes scheduler, agronomy, livestock, markets and finance in canonical order. |
| Persisted state | `FieldState.fieldHistory`/`zoneHistories`, `HerdState.disease`/`materialVectorEpisodeIds`, `market.contracts[].receivableCents`, `extendedSystems.marketSalePaths.counterpartyStanding`, `programsState.applications`/`funds`, `finance.termLoans`, `ledger.postings`. |
| Observation/alert | `carryOverFieldMarkers` (`src/farmbench/engine/scheduler/carry-over.ts`) surfaces unharvested/plow markers into `environmentalReadinessAlerts`; `namedDeadlines` publishes contract delivery/payment rows. |
| Recovery action | Correct rotation, paid cleanup, repayment, contract appeal. |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (herd sale/processor); `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (priced outlets); `src/farmbench/engine/lender.ts#lienSaleStatusForLot` (pledged lots). |
| Ledger/NAV settlement | `src/farmbench/engine/scoring.ts#computeNav` folds standing, soil and herd condition; `postLedgerEntry` books penalties and collections. |
| Exact source symbols | `src/farmbench/engine/field-history.ts#plantingRotationQuality`, `#unharvestedCarryoverFitnessFactor`, `#plowObligationFromHistory`; `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`. |
| Evidence class | source-verified. |

## Proof
- Rotation writes on harvest and reads on the next planting through the same bounded store: `src/farmbench/engine/crop-completion.ts` line 1616 (`withFieldHistoryOncePerCropYear`) and `src/farmbench/tools/registry-work-order-planting.ts` lines 1537 and 2112 (`plantingRotationQuality`).
- Prior-year unharvested stands and root-crop plow duties propagate from history alone: `unharvestedHistoryMarkers` and `plowObligationFromHistory` read `fieldHistory`, surfaced by `carryOverFieldMarkers` and `plowObligationResumeDecision` (a paused follower plant is held until the inversion pass is booked).
- A missed delivery window lowers the persisted buyer standing and the miss penalty is priced from `programsState.funds` (`market-system.ts#applyDeliveryWindowMisses`, lines 1023-1117); buyer standing is read back by every priced outlet through `buyerStandingKey`/`getBuyerStanding`.
- Uncovered obligations attach to `accounts_payable` and appear on the next-year payable wall (`upcomingObligationItems` walks `yearIndex` through `yearIndex + 1`).

## Gaps
None for propagation itself. The herd-episode identity gap (F-06-03) means one propagation edge - the episode to the replacement herd - is missing; it is recorded under gates 5 and 7.
