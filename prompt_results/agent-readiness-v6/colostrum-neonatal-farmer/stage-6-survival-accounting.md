# Stage 6 - Survival accounting

Trace births, colostrum coverage, neonatal mortality, head/value changes, movement records, and sale eligibility through weaning.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Births | Birth movements and head gain recorded in `src/farmbench/engine/livestock-tick.ts:1810-1850` and the husbandry tools; `recordHerdBirth` stamps the colostrum state (`livestock-nutrition.ts:410-433`). |
| Colostrum coverage | `calvesFed / newborns` inside the window (`livestock-nutrition.ts:375-391`). |
| Neonatal mortality | `newbornShare * (1 - cover) * 0.02` added to the mortality rate (`src/farmbench/engine/livestock-tick-helpers.ts:332-345`, settled in `:363-470`). |
| Head/value | `removeHead`/movement records update head and herd value; NAV reads herd value (`src/farmbench/engine/scoring.ts:832-840`). |
| Movements | `appendHerdMovement` writes birth/death/sale rows with day/year (`src/farmbench/engine/livestock-movements.ts` callers in the tick). |
| Sale eligibility | Withdrawal/standstill gates (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) block a treated newborn or copper-poisoned herd until withdrawal ends; a weaned animal is otherwise sellable. |
| Weaning | `weanFollowup` handles the `wean`/`wean_calves` actions (`registry-livestock-followups.ts:1596-1597`). |
| Bounded/durable | Colostrum counts reset on year rollover (`resetColostrumForYear`); treatment ids are unique (`assertLivestock`). |

## Trace

- Birth -> newborns n, reserve 2n L.
- `give_colostrum` k calves -> cover k/n -> mortality share `(n/head)*(1-k/n)*0.02` while the window is open.
- After the window closes (`ageDays > 2`) coverage no longer applies and mortality returns to the uncovered baseline - so a late feeding has no effect (correctly punishing a missed window).
- Death movements feed the disposal clock and reduce NAV.
