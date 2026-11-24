# Stage 4 — Downstream reads (v4, seed 1)

**Still-open (F5/F7).** Procedure records are appended to `herd.procedures` (`src/farmbench/engine/routine-husbandry.ts:178-191`) but no production logic reads them: `src/farmbench/engine/livestock-welfare.ts` has no procedure channel, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` ignores `herd.procedures`, and sale gates read welfare via health/density/care/treatments. `get_herd_status` omits `procedures`, and `observe-views.ts#buildObservation` has no procedure alert.

**Partial improvement.** A complication now writes a treatment with withdrawal (`routine-husbandry.ts:168-177`), so the *complication* reaches `checkLivestockSaleAllowed` through the treatment channel — but the successful procedure itself still does not improve welfare or sale access.

**Agent impact.** Doing the procedure right yields a bounded record nothing scores; doing it wrong yields a treatment the sale gate sees. Source-verified, runtime not re-probed; no post-v3 fix landed for F5/F7.
