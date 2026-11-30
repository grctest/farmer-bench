# Gate 2 — Immediate and stateful (sheep)

The first material effect of grazing, mineral, parasite, foot, predation or wool neglect is a persisted mutation of `HerdState`, care age, dose stamp, parasite score, wool stamp, mortality debt or liability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Skip rest, dose `mineral-mix`, skip hoof/parasite checks, remove guardians, skip shearing | Chore, graze, mineral and predation tool schemas |
| Registration/availability predicate | One hoof/parasite claim per phase; rotation refuses unrecovered paddocks | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/grazing.ts#checkRotation` |
| Handler | Missed rest debits forage and residual; copper dose stamps per-head records; chores stamp `foot_trim`/`deworm` tasks | `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/care.ts#recordCareTask` |
| Engine mutation | Mineral tick applies copper poisoning with mortality share and withdrawal window; parasite pressure starts accruing | `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#COPPER_POISONING_MORTALITY_SHARE`, `#COPPER_TOXICITY_WITHDRAWAL_DAYS` |
| Scheduler/Night caller | Night tick settles the first health/mortality debit through the single death writer | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Care ages, copper stamps, parasite score, shear stamp and mortality debt change before any sale | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | `careStatus` neglect flag and pre-feed copper warning surface the first debit | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Same-season correction (rest, sheep-mineral, checks) stamps fresh care ages without erasing the debit | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Freshly dosed or newly sick flock already fails the sale gate on persisted flags | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES` |
| Ledger/NAV settlement | Paid corrections post once; the first debit already moved NAV via herd value | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
