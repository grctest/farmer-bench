# Gate 7 — Recoverable at real cost (sheep)

Grazing rest, hoof/parasite checks, `sheep-mineral`, vet treatment, cull, shear and disposal are reachable, bounded and charged once, without erasing history or restoring full value free.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `graze_paddock` rest, `perform_species_chore` checks, mineral switch, treat, cull/depopulate, `shear_wool`, dispose | Chore, husbandry, predation and enterprise tool schemas |
| Registration/availability predicate | One chore claim per phase; treatment precision gates dose/route/script; lethal trapping needs a permit | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` |
| Handler | Paid hygiene round restores bedding to 95; hoof/parasite checks stamp care and add bounded health | `src/farmbench/engine/predation.ts#checkBarnHygiene`, `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` |
| Engine mutation | Recovery gains bounded (health deltas 1–3); lameness, disease and fleece history untouched | `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd`, `#fleeceConditionGrade` |
| Scheduler/Night caller | Night applies stamped recovery on the next tick; retries cannot double-heal or double-charge | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Fresh care stamps coexist with residual grade, debt and removal history | `src/farmbench/engine/care.ts#recordCareTask` |
| Observation/alert | Paid rounds announced with cost; completion confirms the bounded gain | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Rest, checks, mineral correction, vet, cull, shear, disposal — each priced once; MISSING tool caller for `applyPenRemediation` (helper-only; hygiene round is the live equivalent) | `src/farmbench/engine/livestock-husbandry.ts#applyPenRemediation` |
| Buyer/disposal gate | Recovered-but-marked stock still faces grade/withdrawal truth; recovery never launders a flag | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Each paid action posts one balanced entry; once-keys block double-charge on retry | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Fully functional** — every required recovery path is paid and live; the uncalled helper is recorded as a Low drift finding, not a missing consequence.

Evidence class: **source-verified**.
