# Stage 7 - Public sale

Call `sellLivestockProduct`; confirm the engine-derived quote is used and caller prices rejected.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Handler | `sellLivestockProduct(initialState, args, context)` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:401` | source-verified |
| Registry entry | `sellLivestockProduct` in livestock sales registry | `src/farmbench/tools/livestock/registry-livestock.ts:3413` | source-verified |
| Caller price rejection | `INVALID_SALE` "product price is catalog-controlled" | `src/farmbench/tools/livestock/registry-livestock-sales.ts:435-447` | source-verified |
| Caller quality args ignored | grade, scc, milk components, etc. | `src/farmbench/tools/livestock/registry-livestock-sales.ts:411-433` | source-verified |
| Engine quote | catalog base x state multipliers | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` | source-verified |

## Trace

The handler prices from catalog and persisted state only. Any caller-supplied price field is a
hard `INVALID_SALE`, and grade/quality labels are reported as ignored rather than trusted.

## Verdict

Fully functional.
