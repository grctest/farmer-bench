# Stage 5 — Neonatal (conception to weaning, v4)

Missed colostrum now costs calves — the v3 "cosmetic" finding is partly closed.

**Works (PARTIAL CW-01).** `colostrumStatus` (`src/farmbench/engine/livestock-nutrition.ts:306-336`) derives `neonatalCover = calvesFed / newborns`; `colostrumMortalityInputs` feeds `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:202,242-247`) where uncovered newborns add a `colostrum missed` death rate, and the Night tick adds the same term (`src/farmbench/engine/livestock-tick.ts:945-949`). Fed versus missed calves no longer end identically.

**Also improved (PARTIAL CW-10).** `give_colostrum` now writes a `recordChainAudit` row with `evidenceTool: 'give_colostrum'` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:760-772`), but still posts no ledger cost. **Still broken.** No post-birth window alert (CW-07). The fed-vs-missed A/B was **not re-probed**.
