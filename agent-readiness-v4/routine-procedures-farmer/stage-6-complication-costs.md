# Stage 6 — Complication costs (v4, seed 1)

**Works now (F3 FIXED).** The v3 variant-seed complication that produced only `healthPct 100→95` now also produces: a `recordTreatment` entry with a procedure-specific withdrawal window (`src/farmbench/engine/routine-husbandry.ts:167-177`), a `complicationCostCents` equal to half the base fee (`:164-166`), a `followUpDueDay` on the bounded record (`:184-190`), and a second balanced ledger posting (`:201-204`). The result/handler data now expose these fields (`registry-livestock-husbandry.ts:1260-1274` region).

**Still-open (F3 residual in scope F7).** Complication probability is still a per-procedure constant (`procedure.complicationRate`) and not scaled by `herd.head` as v3 suggested; there is still no `buildObservation` alert for a pending `followUpDueDay`. The treatment/withdrawal cost is now real but the follow-up workflow is not pushed to the agent.

**Agent impact.** Complications now carry treatment, withdrawal, and money — a substantive fix. Source-verified, runtime not re-probed.
