# Gate 7 — Recoverable at real cost (broilers)

Thinning, water restore, ration correction, litter management, heat mitigation, treatment, pickup and disposal are reachable, bounded and charged once, leaving residual damage.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `perform_species_chore` (brooder/litter/pickup), `manage_livestock` feed/water/treat/depopulate, `manage_predation` hygiene round | Chore, husbandry and predation tool schemas |
| Registration/availability predicate | Chores claimable once per phase; treatment requires precision/vet-script checks; lethal trapping needs a permit | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` |
| Handler | Paid handlers stamp care tasks, restore bedding to 95 on a hygiene round, clear disease only with withdrawal clock running | `src/farmbench/engine/predation.ts#checkBarnHygiene`, `src/farmbench/engine/livestock-disease.ts#clearHerdDisease` |
| Engine mutation | Recovery gains are bounded (health deltas 1–3 per chore list); mortality and disease history untouched | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` |
| Scheduler/Night caller | Night applies the stamped recovery on the next tick; retries cannot double-heal | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Fresh care stamps coexist with residual health/weight loss and removal history | `src/farmbench/engine/care.ts#recordCareTask` |
| Observation/alert | Paid rounds are announced with cost; completion confirms the bounded gain | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Thin via depopulate/cull, water repair, ration correction, litter management, heat mitigation, withdrawal treatment, pickup, disposal — each priced once | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS` |
| Buyer/disposal gate | Recovered-but-marked birds still face grade/withdrawal truth; recovery never launders a flag | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Each paid action posts one balanced entry; once-keys block double-charge on retry | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
