# Gate 5 — Persistent (broilers)

Health, weight, phase, litter, mortality, disease, withdrawal, quarantine and disposal history survive tick, phase and year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool offers a "reset batch" action; advancement is tick-driven | Night close schema |
| Registration/availability predicate | Persistence is structural: state rolls forward unless a writer mutates it | `src/farmbench/engine/clock.ts#advancePhase` |
| Handler | Year rollover increments `yearIndex`/`day` without clearing herds, ledger, disease or withdrawal | `src/farmbench/engine/clock.ts#advancePhase` |
| Engine mutation | Phase derives from persisted age; weight from the growth curve; disease keeps `daysRemaining`/severity | `src/farmbench/engine/livestock-ration.ts#broilerPhaseForAge`, `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Scheduler/Night caller | Every Night re-reads the same persisted stamps; nothing re-seeds litter, health or debt | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Litter pct, care ages, copper/dose stamps, withdrawal ticks, quarantine, mortality debt and removal history all persist | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Post-boundary alerts re-emit from the same residual state | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Residual damage stays visible after recovery; history is never rewritten | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Buyer/disposal gate | Maturity math uses `BROILER_MIN_MARKET_DAYS = 49` and the late-sale window against persisted age | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#BROILER_LATE_SALE_AFTER_DAYS` |
| Ledger/NAV settlement | Ledger rows and `disposalCompoundedMovementIds` single-writer keys survive replay and rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
