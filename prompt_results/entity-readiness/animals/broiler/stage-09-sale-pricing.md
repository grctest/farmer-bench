# Stage 9 - When to sell, and price by quality

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Maturity class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` broiler branch: `ready = weight/market >= 0.85 && !sick`; `monthsLate` derived from the weight share | source-verified |
| Sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (standstill, quarantine, withdrawal, clinical sickness, deadstock, traceability) | source-verified |
| No caller override | Processing/sale paths re-derive grade/price; caller price keys are ignored on catalog sales (`lat.md/tool-plumbing.md`, verified in the layer egg path) | source-verified |
| Settlement | one cash posting through `postLedgerEntry` | source-verified |

## Findings

None new. Early sale forfeits weight because price is per lb of persisted carcass; late sale wastes feed because weight caps at 3.5 kg while maintenance continues (see BR-F04).
