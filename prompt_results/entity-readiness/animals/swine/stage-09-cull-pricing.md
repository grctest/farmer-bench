# Stage 9 - Sell or cull, and price by grade

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Cull class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` swine branch: `aged_sow` from lifespan/health/open floor; pigs from weight/health | source-verified |
| Sale gate | `livestockSaleGate` (withdrawal, ASF/PRRS standstill, quarantine, traceability) | source-verified |
| Price by grade | pork grade from persisted state; piglet per head; cull priced distinctly | source-verified |
| No override | caller price keys ignored; cull re-quotes monthsLate | source-verified |

## Findings

None new. Every outlet routes through the same gate; an animal under standstill is unsellable.
