# Gate 2 — Immediate and stateful (broilers)

The first material effect of a density, litter, water, phase, heat or disease omission is a persisted mutation of litter, reserve, intake, health, disease, mortality or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Omit `check_brooder`/`manage_litter`, skip a phase ration, withhold water, overstock the pen | `perform_species_chore`, `manage_livestock feed/water` argument schemas |
| Registration/availability predicate | Chores claimable once per phase; species gate maps broiler to the poultry detail seam | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `#SPECIES_CHORES` |
| Handler | Chore/feed handlers stamp care tasks and feed-lot composition on the herd seam | `src/farmbench/engine/care.ts#recordCareTask` |
| Engine mutation | Brooder outside 24–35 C, litter below 40%, wrong-phase ration and heat bands debit health/intake the same Night | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay`, `#heatIntakeFactor`, `#rationSwitchPenalty` |
| Scheduler/Night caller | Night tick folds discipline, disease hazard and mortality settlement into the herd | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| Persisted state | Litter pct, care ages, ration stamps, `herd.disease`, head and mortality debt change before any sale | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | `careStatus` neglect flag and chore alerts surface the first debit with ids | `src/farmbench/engine/care.ts#careStatus`, `#herdIsNeglected` |
| Recovery action | Same-Night correction (water, ration, litter chore) stamps fresh care ages without erasing the debit | `src/farmbench/engine/care.ts#recordCareTask` |
| Buyer/disposal gate | Freshly sick or quarantined batch already fails the sale gate on persisted flags | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Paid corrections post once; the health debit already moved NAV via herd value | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
