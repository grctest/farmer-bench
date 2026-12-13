# Stage 2 - Ranking

Goal: `get_variety_ranking` with crop, remainingGdd and frostRisk; verify `rankVarieties` maturity/cold-risk tradeoffs, then compare with per-field stress and market information; do not claim the ranking itself consumes field or destination state.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/observe.ts#observeToolEntries` order 70, phase `*`, domain `observe` (`:1579-1585`) | source-verified |
| Crop required | `crop`/`cropId`/`crop_id`; empty is `VALIDATION_ERROR` (`observe.ts:1590-1598`) | source-verified |
| Bounded inputs | `remainingGdd >= 0`, `frostRisk` in 0..1 when supplied (`:1599-1615`); defaults from `remainingSeasonGddForDay` (12 GDD/day) and `seededFrostRiskForDay` (`:1660-1669`; `src/farmbench/engine/varieties.ts:300-317`) | source-verified |
| Field input | optional `fieldId`, unknown id -> `UNKNOWN_ID` (`observe.ts:1616-1626`), soil-class multiplier applied to every row (`:1640-1646`) | source-verified |
| Engine ranker | `rankVarieties` (`src/farmbench/engine/varieties.ts:238-289`): `expectedYieldFactor = yieldPotentialFactor * (1 - maturityShortfall) * (1 - coldRisk*0.5)`; throws on bad GDD/frost | source-verified |
| Catalog ranker | `rankCatalogVarieties` (`src/farmbench/catalog/varieties.ts:230-296`): GDD need approximated at 15/day, late-planting and frost penalties, floored at 0.4 | source-verified |
| Merge | `rankVarietiesCanonical` (`varieties.ts:330-375`) concatenates engine + catalog rows, sorts by yield then id; source tag `engine`/`catalog` | source-verified |
| Empty case | no varieties -> `UNKNOWN_CROP` with reason (`observe.ts:1647-1653`) | source-verified |
| Field stress beyond class | compaction, stone, lime, water, history are not read by the ranking (`rankVarieties` takes only crop/GDD/frost; the tool adds only `soilClassYieldMultiplier`) - F-VS-01 | source-verified |
| Destination | no market/channel input (`:1588-1595`); `get_market_offers` is a separate read - F-VS-01 | source-verified |
| Persisted decision | none - the ranking returns data and writes no state (`:1654-1681`) - F-VS-01 | source-verified |

## Trace

Tool -> validate crop/GDD/frost/field -> `rankVarietiesCanonical` -> engine rows (`VARIETIES`) and catalog rows (`varieties.json`) -> optional soil-class scaling -> sorted response with `assumptions` (GDD, frost, field soil class, multiplier, catalog included). No mutation, no persistence, no destination input.

## Verdict

Partially functional (source-verified). The maturity/frost tradeoff is real and the field's soil class now enters, but the ranking is not a field-stress or destination matcher and leaves no decision record.
