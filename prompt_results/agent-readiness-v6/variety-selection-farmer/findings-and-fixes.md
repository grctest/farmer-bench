# Findings and fixes - variety-selection-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| VS-01 | Medium | `rankVarieties` takes no field or market-destination input, and the tool's post-ranking soil multiplier cannot change the order; no ranking decision is persisted. | **source-verified**: `src/farmbench/engine/varieties.ts#rankVarieties(cropId, remainingSeasonGdd, frostRisk)`; `src/farmbench/tools/registry/observe.ts:1644-1649` maps `expectedYieldFactor * soilMultiplier` over every choice, a monotone scalar that preserves ranking; the handler writes no state. | Pass the field (or its soil class/compaction/water stress) and a destination price into `rankVarieties`/`rankVarietiesCanonical` so the score itself varies per field; optionally persist the chosen ranking id on the planting order. | Positive: two fields with different soil classes rank the same variety list differently. Negative: current code gives the same order with scaled values. |
| VS-03 | Low | The engine `rankVarieties` has exactly one caller (`rankVarietiesCanonical`), so its documented field-free signature is the only live contract. | **source-verified**: grep shows the sole call at `varieties.ts:293`. | Document the canonical wrapper as the public owner and keep the engine function private or annotate it as inner math. | Positive: docs cite the live owner. Negative: an audit inspects `rankVarieties` and misses catalog merging. |

## Resolved items re-checked (not re-reported)

- VS-02: `plant_field`/`bindRunnableCropWorkOrder` auto-bind capacity resources with a queue fallback (stage 4).
- VS-01 partial: `get_variety_ranking` accepts `fieldId` and applies the field's soil-class multiplier - confirmed, but the multiplier is order-preserving (this entry).
