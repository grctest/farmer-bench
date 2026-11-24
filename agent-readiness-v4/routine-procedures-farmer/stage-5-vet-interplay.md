# Stage 5 — Vet interplay (v4, seed 1)

**Works (V2 still fixed).** Vet calls, pregnancy checks, and birth assistance (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:537-824`) post balanced fee entries and derive `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`, so they no longer fail the next tick's cash invariant. `src/farmbench/engine/livestock-health.ts#recordTreatment:32`, `#withdrawalTicksRemaining:62`, and `#checkLivestockSaleAllowed:88` remain the treatment authority used by the new complication path.

**Still-open (F9).** The prompt (§4) names `src/farmbench/engine/livestock-health.ts#assessTreatmentPrecision`; the symbol is actually exported from `src/farmbench/engine/livestock-husbandry.ts:688` and imported by `registry-livestock-husbandry.ts`. `livestock-health.ts` owns `recordTreatment`/`withdrawalTicksRemaining`/`checkLivestockSaleAllowed`. Documentation-only drift; no runtime impact.

**Agent impact.** Vet interplay is money-correct. Source-verified, runtime not re-probed.
