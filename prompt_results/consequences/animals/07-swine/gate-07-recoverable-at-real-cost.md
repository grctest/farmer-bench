# Gate 7 — Recoverable at real cost (swine)

Swine recovery is reachable and bounded, but there is no dedicated paid pen-density recovery tool: relief is depopulate/cull, the predation-opt-in hygiene round, or the uncalled helper.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Feed/water repair, ration correction, vet/treat, cleanup, cull/depopulate, dispose, vaccinate | Husbandry, health, predation and sales tool schemas |
| Registration/availability predicate | Treatment precision gates dose/route/script; withdrawal runs its clock; lethal trapping needs a permit | `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` |
| Handler | Paid hygiene round restores bedding to 95; treatment clears disease only after withdrawal ticks | `src/farmbench/engine/predation.ts#checkBarnHygiene`, `src/farmbench/engine/livestock-disease.ts#clearHerdDisease` |
| Engine mutation | Recovery gains bounded; condition/grade recovers only through real state, capped by residual loss | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` |
| Scheduler/Night caller | Night applies stamped recovery on the next tick; retries cannot double-heal or double-charge | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Fresh care stamps coexist with residual disease, withdrawal, debt and removal history | `src/farmbench/engine/care.ts#recordCareTask` |
| Observation/alert | Paid rounds announced with cost; completion confirms the bounded gain | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | MISSING — no paid "thin/clean pen" tool; `applyPenRemediation` (stamps `clean`, restores bedding to 95 for 3,500 cents) has no tool caller, so density relief is head-reduction or the opt-in hygiene round | `src/farmbench/engine/livestock-husbandry.ts#applyPenRemediation`, `#PEN_REMEDIATION_FEE_CENTS` |
| Buyer/disposal gate | Recovered-but-marked pigs still face grade/withdrawal truth; recovery never launders a flag | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Each paid action posts one balanced entry; once-keys block double-charge on retry | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: **Partially functional** — treatment, cleanup, cull and disposal are paid and live, but the dedicated pen-density recovery seam is helper-only.

Evidence class: **source-verified**.
