# Stage 5 — Range premium

Question: check `RANGE_EGG_PREMIUM_PCT`; is it applied to eggs sold, or only scored on paper?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Alias | `grazing.ts#RANGE_EGG_PREMIUM_PCT` (122) | `= eggPremiumMultiplierFor('freerange') - 1` → 0.12. | source-verified |
| Callers of the alias | none found in `src/farmbench` | Two targeted greps returned no consumer. | source-verified (absence) |
| Live premium | `registry-livestock-sales.ts#eggHousingPremiumMultiplier` → `eggPremiumMultiplierFor` | Applies 1.12 directly. | source-verified |

## Trace

The range premium IS applied to eggs sold, but through `eggPremiumMultiplierFor` inside the sale
handler, not through the `RANGE_EGG_PREMIUM_PCT` alias. The alias is a derived convenience
constant with no reader. This is a dead-code defect, not a dead economic mechanic: the 12% still
reaches cash.

## Verdict: Functional (premium pays); alias is dead (F19-1)
