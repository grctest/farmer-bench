# Stage 9 - When to sell and price by grade

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Price | `FISH_CENTS_PER_LB = 500` (`src/farmbench/engine/animal-enterprises.ts`), bound to the `fish-cents-per-lb` catalog row (comment: catalog is runtime authority) | source-verified |
| Grade multiplier | 1.1 / 1.0 / 0.85 from persisted lot grade | source-verified |
| Weight | ~1.5 lb/fingerling (survivors) | source-verified |
| Sale tool | `sell_fish` consumes persisted lot grade/weight | source-verified |
| No override | buyer price/grade arguments are not read | source-verified |

## Findings

None new. The prompt's corrected 500c/lb matches current source; the older 180c/lb figure is stale.
