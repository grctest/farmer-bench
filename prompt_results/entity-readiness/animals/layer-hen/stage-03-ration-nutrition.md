# Stage 3 — Ration and nutrition

Verdict: works. Evidence: source-verified.

`livestock-ration.ts#SPECIES_RATIONS.layer:58-62` requires `layer-ration`, substitute `cattle-grain`; `#evaluateRation:194` scores completeness; `#rationSwitchPenalty:380` charges an abrupt switch and is consumed at `livestock-husbandry.ts:372` (7-day window); `#heatIntakeFactor:795-842` and seasonal `layerFeedIndex:1011` are consumed at `livestock-tick.ts:236-237` and `grazing.ts:840`. Catalog constants: 0.11 kg feed and 0.25 L water per head/day.

Tick path: `advanceHerdForTick` (`livestock-tick.ts:663`) via `livestock.ts:519` and `advanceHerdDetail` (`livestock-detail-tick.ts:107`, called at `livestock-tick.ts:1491`) change condition and egg output; a starved flock loses condition through the reserve tiers (`livestock-reserves.ts#hungerTierForShare` etc.). Water/feed reserves are observed via `reserveQualityReport` in `observe-alerts.ts:2124-2161`.

Finding L-F2 covers the advisory observation figure; the engine accrual itself is live.
