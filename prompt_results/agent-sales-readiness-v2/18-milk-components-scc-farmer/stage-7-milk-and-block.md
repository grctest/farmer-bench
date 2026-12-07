# Stage 7 — Milk and block

Question: check `milkAndBlock`; are both products real saleable outputs with settled value?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Gate helper | `dairy-operations.ts#milkAndBlock` (643-697) | Blocks on withdrawal, warm tank, SCC above limit; returns dumped kg and reason. |
| Sale caller | `registry-livestock-sales.ts:889-924` | Maps block reason to `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`. | source-verified |
| Night caller | `livestock-cohorts.ts:1103-1113` | Milking settle uses the same helper. | source-verified |
| Milk output | `milk` product lot sold by `sellLivestockProduct` | Real inventory, real revenue. | source-verified |
| Block output | `milkAndBlock` is a gate, not a product | The block reasons are not a saleable "block" product. | source-verified |

## Trace

`milkAndBlock` is the shared milking gate: it returns usable milk (or a dumped quantity with a
reason) and both the sale and the Night milking settle use it. Milk is the real saleable output.
The name's "block" is a gate result, not a second product; there is no separate block product to
settle.

## Verdict: Functional
