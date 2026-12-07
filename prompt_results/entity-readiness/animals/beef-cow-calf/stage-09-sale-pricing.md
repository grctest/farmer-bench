# Stage 9 - Wean, sell or cull, and price by quality

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Cull class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`: `open_cow` when status open, days open > 90 or BCS <= 2; `monthsLate = min(12, floor((daysOpen-90)/30))` | source-verified |
| Cull quote | state-derived `get_cull_quote` tool (`src/farmbench/tools/registry/quotes.ts`; prompt note says resolved) | source-verified |
| Prices | cull-cow 140,000c/head; beef-calf 150,000c/head | source-verified |
| Sale gate | `livestockSaleGate` before settlement | source-verified |
| Caller override | cull handler re-quotes and rejects a caller `monthsLate` below the quoted value (`registry-livestock.ts`) | source-verified |

## Findings

None new. Early cull forfeits future calves; late cull is priced by months-late. Selling a calf below wean weight forfeits value because the catalog price is per head and grade is weight-driven.
