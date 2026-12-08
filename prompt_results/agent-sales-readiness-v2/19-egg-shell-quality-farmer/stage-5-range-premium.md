# Stage 5 — Range premium

Question: check `RANGE_EGG_PREMIUM_PCT`; is it applied to eggs sold, or only scored on paper?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Alias | `grazing.ts#RANGE_EGG_PREMIUM_PCT` (122) | `= eggPremiumMultiplierFor('freerange') - 1` → 0.12. | source-verified |
| Callers of the alias | `grazing.ts:1010` | Prices the free-range leg of the housing pair fixture: `Math.round(eggBase * (1 + RANGE_EGG_PREMIUM_PCT))` (`grazing.ts:1003-1022`). Not a sale-path caller. | source-verified |
| Live premium | `registry-livestock-sales.ts#eggHousingPremiumMultiplier` → `eggPremiumMultiplierFor` | Applies 1.12 directly. | source-verified |

## Trace

The range premium IS applied to eggs sold, but through `eggPremiumMultiplierFor` inside the sale
handler, not through the `RANGE_EGG_PREMIUM_PCT` alias. The alias is a derived convenience
constant read only by the housing pair fixture (`grazing.ts:1010`), so it is not dead code, and
the 12% still reaches cash through the sale path.

## Verdict: Functional (premium pays); alias has one fixture reader (F19-1 invalidated in the enhancement pass)
