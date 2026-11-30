# Gate 10 — Repeatable and economical (feedlot cattle)

A second batch reaches terminal state without harness faults, guard paths fail safely, and technical support is separated from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | A second batch repeats `buy_livestock speciesId=feedlot` → `manage_livestock`/`manage_herd_work` → `send_to_processing`; `advance_one_day`/`rest_until_fit` are available for guard recovery. | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Registration/availability predicate | Cap 60 is fixed by `HERD_HOUSING_CAPS`; `processorDailyCapacity` scales with total head, at least the largest herd, capped at 500; `processorUsageKey` resets daily but health history does not. | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/engine/livestock-processing.ts#processorDailyCapacity`, `#DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#processorUsageKey` |
| Handler | Repeat handlers are idempotent on ledger ids, notice ids and movement ids; `processorPickupFromSale` carries `headAlreadyRemoved` so a second batch cannot inherit a paid-off load. | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`; `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | `disease`, `treatments`, `avgWeightKg`, `conditionScore`, `manureKg`, `vaccinations` and `feedLot.components` persist into a second batch; no clean-slate reset exists. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Scheduler/Night caller | The same Night chain runs on day 366+; `advanceDisposalCompounding` stays `realism_v1`-gated; `createMarketSystem` continues to settle due receivables. | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`; `src/farmbench/engine/market-system.ts#createMarketSystem` |
| Persisted state | `HerdState`, `scheduled`, `inventory`, `ledger`, `genetics.records` and `notices` survive snapshot/replay and year rollover. | `src/farmbench/engine/state/herd-state.ts#HerdState`; `src/farmbench/persistence/run-store.ts#scoreFarmRun` |
| Observation/alert | `buildObservation` and `enterpriseAlerts` remain live; `manageProcessorQueue` re-derives capacity for the new day; no terminal-loss-only alert. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#enterpriseAlerts`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` |
| Recovery action | Second-batch recovery reuses weigh, drench, treatment, vaccination, ration correction and disposal with the same bounds; resistance accumulator persists. | `src/farmbench/engine/herd-work.ts#runDrenchDecision`; `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`; `src/farmbench/engine/predation.ts#DISPOSAL_METHODS` |
| Buyer/disposal gate | `livestockSaleGate`, lot hold/residue/consumption gates and processor acceptance apply to every batch; clear flags remain ignored. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` |
| Ledger/NAV settlement | `computeNav`, `forcedLiquidationNav` and `scoreFarmRun` recompute deterministically; profit or loss is a run-level economic result, not support evidence. | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — no source-only proof of a second-batch terminal state or seed-level economics; no dispatcher probe was authorized.

Verdict: Partially functional
Evidence class: source-verified
