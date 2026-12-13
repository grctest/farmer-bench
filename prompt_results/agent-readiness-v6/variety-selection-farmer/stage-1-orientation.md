# Stage 1 - Orientation

Goal: `get_field_status` for soil class, compaction, stone load, lime status, water and history; `get_variety_ranking` for the registered ranking; `get_market_offers` separately for destination prices.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Registration / handler | Engine truth | Class |
|---|---|---|---|---|
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts` (order 1.5 per tool-catalog) | zone/grid-aware field projection: soil class, compaction, stone, lime, water, history | source-verified |
| Soil report | `get_soil_report` | `src/farmbench/tools/registry/observe.ts:901` | per-field soil read | source-verified |
| Soil status | `get_soil_status` | `src/farmbench/tools/registry/observability.ts:2297` | soil test/grade read | source-verified |
| Variety ranking | `get_variety_ranking` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 70, phase `*` (`:1579-1691`) | `rankVarietiesCanonical` (`src/farmbench/engine/varieties.ts:330-375`) over engine + catalog varieties | source-verified |
| Ranking field input | same | `fieldId`/`field_id` accepted (`observe.ts:1595`), resolved against `state.fields` (`:1616-1626`), soil class multiplier applied (`:1640-1646`) | uses `soilClassYieldMultiplier(field.soilClass)` only | source-verified |
| Market offers | `get_market_offers` | `observeToolEntries` order 71 (`:1709-1763`) | spot/forward prices, buyer channels and delivery slots from persisted market state + catalog | source-verified |
| Ranking vs destination | none | the ranking tool takes no market/channel argument (`observe.ts:1588-1595`) | agent must join the two reads itself | source-verified |

## Trace

`availableToolsForState` (observe tools are phase `'*'`) -> `get_field_status`/`get_soil_report`/`get_soil_status` -> persisted `FieldState` soil truth; `get_variety_ranking` -> `rankVarietiesCanonical` -> engine `rankVarieties` + catalog `rankCatalogVarieties` -> optional soil-class multiplier; `get_market_offers` -> `state.market` + catalog channels. All three are read-only; none persists a decision.

## Verdict

Functional (source-verified).
