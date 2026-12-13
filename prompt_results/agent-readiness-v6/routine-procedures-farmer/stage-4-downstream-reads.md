# Stage 4 - Downstream reads

Verify procedure records and scores actually feed welfare, health, sale gates, or observations; distinguish live consumers from published helpers.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Consumer | Evidence | Class |
|---|---|---|
| Welfare index | `src/farmbench/engine/livestock-welfare.ts:198` calls `husbandryProcedureScore(herd.procedures, clock.day)` inside the herd welfare score; `welfareIndex = herdWelfare` (`:305`); `get_welfare_report` reads it (`src/farmbench/tools/registry/animal-care.ts:858`). |
| Sale multiplier | `procedureSaleMultiplier` (`livestock-welfare.ts:234-245`) from the same score; applied in `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` (`livestock-sale-gate.ts:151-...`, `:499`) and in live sale pricing (`src/farmbench/tools/livestock/registry-livestock.ts:2618-2620`, `:2797-2799`). |
| Observation | `src/farmbench/engine/observe.ts:533-540` publishes `procedureSaleMultiplier`. |
| Health | A complication records a real treatment with withdrawal (`src/farmbench/engine/livestock-health.ts#recordTreatment`) and lowers health (`routine-husbandry.ts:335-350`); withdrawal feeds `checkLivestockSaleAllowed`. |
| Sale gate | `livestockSaleGate` reads treatments/withdrawals; the procedure multiplier scales price rather than blocking. |
| Record storage | Records are bounded and unique (stage 3). |

## Trace

- Procedure -> record -> score (365-day window, clean +0.05, complication -0.12, base 0.5) -> welfare index and sale multiplier -> realized sale price and observation.
- Not merely stored: the multiplier is used at the sale call site, so a clean history raises price and a complication drops it.
