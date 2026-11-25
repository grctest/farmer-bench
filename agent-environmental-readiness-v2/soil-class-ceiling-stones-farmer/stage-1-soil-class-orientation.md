# Stage 1 — Soil class orientation

**Question:** does the agent see each field's soil class and its implied yield ceiling? **Verdict: works for the label; the implied multiplier is not stated.**

## Design intent
`lat.md/enterprise-economics.md#Varieties and soil grading` says `SOIL_CLASS_YIELD_MULT` pins a per-class ceiling table; `lat.md/tool-catalog.md#Observation and memory` requires observation tools to ground the agent before acting.

## What works
- `SOIL_CLASS_YIELD_MULT` is built from `catalog/data/realism/grading.json` with a fallback table (`A+ 1.00, A 0.97, B+ 0.92, B 0.85, C 0.72`) (`src/farmbench/engine/soil-grading.ts:13-62`). `soilClassYieldMultiplier` returns 1 for unknown/absent class (`:79-84`).
- The opening field carries `soilClass: lease.soil_class` (`src/farmbench/engine/scenario.ts:438`), which is `B` for the starting `home_place_40` parcel (`src/farmbench/catalog/data/parcels.json:5-14`) — a real 15% ceiling drag.
- `get_field_status` returns `soilClass` (`src/farmbench/tools/registry/observability.ts:273`) and `FieldObservation` carries `soilClass` (`src/farmbench/engine/observe.ts:141`, `observe-views.ts:1173`). Fallback schema exposes `fieldId` (`input-schema-fallbacks.json`).

## What is broken for an AI agent
- The observation returns the class **label** but not the numeric `ceilingMult` or the `soilCeiling` record that settlement writes (`src/farmbench/engine/crop-completion.ts:723-726`). The agent cannot see the size of the penalty it is planning around without consulting an external table.
- The grading table's provenance is explicitly `provisional / external-review-pending` (`soil-grading.ts:64-75`), which is documented but not surfaced to the agent.

## How to fix
1. Add `soilClassCeilingMultiplier: soilClassYieldMultiplier(field.soilClass)` and the persisted `field.soilCeiling.ceilingMult` to `get_field_status`/`FieldObservation`, with a short advisory that liming cannot lift a class ceiling (matching `lat.md/enterprise-economics.md`).
2. Include the evidence status in the read so the agent knows the magnitude is provisional.
