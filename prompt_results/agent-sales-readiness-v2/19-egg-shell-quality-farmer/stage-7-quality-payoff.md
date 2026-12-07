# Stage 7 — Quality payoff

Question: under a fixed seed, compare broken and intact shells; must the revenue gap be real?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Shell gap | `eggShellQualityMultiplier` (225-274) | 70% shell → 0.70 multiplier, 100% → 1.0, on the same base price. | source-derived |
| Grade gap | `eggLotShellMultiplier` (218-222) | Stored grade B → 0.6, C → 0.5. | source-verified |
| Housing gap | `eggPremiumMultiplierFor` | Range 1.12 vs confinement 1.0. | source-verified |
| Actual seeded numbers | none | no authorized run | not re-probed |

## Source-derived analysis

For equal quantity and price, an intact-shell free-range flock clears roughly
`1.0 × 1.0 × 1.12 = 1.12` of base, while a 70%-shell confinement flock clears `0.70`. The gap is
multiplicative and therefore real in direction; the prompt's "broken vs intact" comparison is
guaranteed to favour intact shells on the shell term alone. Exact seeded cents were not computed.

## Verdict: Functional (direction source-derived; magnitude not probed)
