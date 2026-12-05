# 58 Stage 5 — Sufficiency (pH → growth/yield)

Gate verdict: **Functional** (source trace; runtime not re-probed).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| (internal) `applyLime` shift `min(1, t/ac/2)` toward 6.8, cap 8.5 | engine | `applyLimeWorkOrder` / `applyLimeToZones` / till incorporation (+20% of remaining gap, floor 4.5) | `field.soil.ph`, `field.lime.status` | scheduler completion; agronomy tick reads | persisted soil | `get_field_status.ph`, zone `ph` after zoned commit | yield→lot value at harvest | `engine/soil.ts#applyLime,#phQualityFactor`; `engine/spatial-nutrients-spray-health.ts#applyLimeToZones`; `engine/crop-operations.ts:1810` | source-verified | Pass |
| `phQualityFactor`: 1 in [6,7], →0.7 at 5/8 | engine | `createAgronomySystem` folds into `nutrientQuality` once; `nutrient-demand.ts` publishes same factor | daily quality product | Night agronomy | `cropStand` quality | field status | harvest `soilGradingQualityFactor` is a separate fold | `engine/agronomy.ts:1963-1965`; `engine/nutrient-demand.ts:760` | source-verified | Pass |

No double application found: class ceiling (`soilClassYieldMultiplier`, lat `enterprise-economics.md:55`) multiplies at harvest grading (`crop-completion-harvest.ts:688`, with `soilClass: undefined` there — class enters via the other completion fold at `crop-completion.ts:790`), pH sufficiency multiplies daily nutrient quality, stale-lime 0.97 multiplies grading. Three distinct channels, each once in its fold. `nutrientSufficiency` is uptake/demand, not re-multiplied by pH (pH scales `nutrientQuality` upstream).
