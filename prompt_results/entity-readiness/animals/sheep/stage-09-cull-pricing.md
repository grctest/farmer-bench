# Stage 9 - Sell or cull, and price by quality

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Cull class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` sheep branch: `lame_ewe` from health/condition/disease (or a bounded lameness score >= 2); `monthsLate` tracked | source-verified |
| Sale gate | `livestockSaleGate` (copper/treatment withdrawal, standstill, quarantine, traceability) | source-verified |
| Price by grade | lamb per lb with grade, wool per lb with fleece grade; cull ewe priced from condition | source-verified |
| No override | caller price keys ignored; cull handler re-quotes monthsLate | source-verified |

## Findings

None new. Early lamb sale forfeits weight under a per-lb price; holding past market wastes feed at FCR 5 once the growth curve caps.
