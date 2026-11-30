# Gate 5 — Persistent (swine)

Swine health, care, disease, withdrawal, debt and grade history survive ticks, phases and the day-365 rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool offers a herd reset; splits and replacements get fresh ids while old stamps retire | Buy/replace/split schemas with generated ids |
| Registration/availability predicate | Persistence is structural across tick, phase and `advancePhase` year rollover | `src/farmbench/engine/clock.ts#advancePhase` |
| Handler | Gestation fractional-litter accumulator and disease `daysRemaining`/severity decrement but never vanish early | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Engine mutation | Withdrawal ticks, quarantine days and vaccination records (last five, one-year) persist to expiry | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, `#VACCINATION_MIN_INTERVAL_DAYS` |
| Scheduler/Night caller | Every Night re-reads the same stamps; manure debt and grade inputs carry forward | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Ration stamps, care ages, disease, quarantine, withdrawal, manure/mortality debt and carcass inputs persist | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Post-boundary alerts re-emit the same residual state with the same ids | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Paid recovery stamps fresh care without rewriting disease, withdrawal or debt history | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Next-cycle sales read carried withdrawal, quarantine and grade history; splits cannot launder it | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Ledger rows, debt and lot history survive snapshots, replay and rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
