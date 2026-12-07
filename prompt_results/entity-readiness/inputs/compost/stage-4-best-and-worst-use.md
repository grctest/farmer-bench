# Stage 4: Best and worst use

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Stage window | Blocked at `flowering`/`grain_fill`/`mature` ([[../../../src/farmbench/engine/soil-amendments.ts]]:102-111, 235-237). | source-verified |
| Stacking cap | Third simultaneously active record of one id books a 900 ¢/acre waste penalty (soil-amendments.ts:214-218, 263-275). | source-verified |
| Record cap | Six records per field (soil-amendments.ts:71, 247-249). | source-verified |
| Expiry disclosure | `amendmentAlerts` reports expiring and over-applied records with `apply_soil_amendment` as the enabling tool (soil-amendments.ts:387-430; wired at [[../../../src/farmbench/engine/observe-views.ts]]:3430). | source-verified |
| Effect ceiling | Uptake is capped at 1.2 combined (soil-amendments.ts:74, 488-490); water uplift at 0.3 (498-504). | source-verified |
| No burn/leaching term | Compost itself has no burn penalty; its N enters the shared soil pool where normal leaching can act. | source-verified |

## Trace

- Good use: one application pre-plant on a low-OM field → 1.04 uptake, +0.08 water, 18 kg N/ha spread over the year.
- Bad use: a third stack → 900 ¢/acre penalty and no additional profile effect beyond the cap; applying during grain fill → `OUT_OF_WINDOW`.

## Stage verdict

**Pass.** Good and bad use are distinguishable, bounded and observable.
