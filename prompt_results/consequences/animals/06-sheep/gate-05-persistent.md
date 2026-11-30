# Gate 5 — Persistent (sheep)

Health, care ages, copper stamps, withdrawal, quarantine, parasite score, shear year, wool grade history and mortality debt survive their documented ticks, phases and years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | No tool offers a flock reset; replacement uses fresh ids while old stamps retire with the old herd | Buy/replace schemas with generated ids |
| Registration/availability certificate | Persistence is structural across tick, phase and `advancePhase` year rollover | `src/farmbench/engine/clock.ts#advancePhase` |
| Handler | Shear mints `WOOL-<yearIndex>-<herdId>` once per year from `woolLastShearYearIndex`; re-shear refused | `src/farmbench/engine/animal-enterprises.ts#shearWool` |
| Engine mutation | Copper dose stamps (capped at 16 retained), withdrawal ticks and quarantine days decrement but never vanish early | `src/farmbench/engine/livestock-nutrition.ts#MAX_COPPER_DOSE_STAMPS`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Scheduler/Night caller | Every Night re-reads the same stamps; unshorn years carry into a dirtier, lower-grade next clip | `src/farmbench/engine/livestock-husbandry.ts#fleeceConditionGrade`, `#daysSinceShearFor` |
| Persisted state | Fleece band derives from days since shear plus moisture taint, floored by health — carry-over cannot mint premium wool | `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` |
| Observation/alert | Post-boundary alerts re-emit copper, disease, shear and debt state with the same ids | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Paid recovery stamps fresh care without rewriting dose, disease or shear history | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Next-season sales read the carried withdrawal, quarantine and grade history | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Ledger rows, mortality debt and lot history survive snapshots, replay and rollover | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
