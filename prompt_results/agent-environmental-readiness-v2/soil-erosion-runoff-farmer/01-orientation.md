# Stage 1 — Orientation

Does the agent see each field's erosion and runoff exposure?

## What works

- `get_field_status` publishes `erosionLossKgHa`, `soilLostKgHa`, `trafficabilityReason`, `waterwayConditionPct` and drainage state (`src/farmbench/tools/registry/observability.ts:634-637`).
- `get_erosion_status` publishes `erosionLossKgHa`, `soilLostKgHa`, `standSoilLostKgHa`, `slopePct`, `coverPct`, `runoffPKgHa`, `runoffKKgHa` and waterway condition (`src/farmbench/tools/registry/observability.ts:2502-2519`).
- Slope is derived from soil class by `slopePctForField` (C=6 %, B=3 %, else 1 %) (`src/farmbench/engine/soil.ts:1359-1367`).

## What is broken or missing for an AI agent

- Cover is a coarse proxy: `coverFractionForField` returns 0.6 with any stand, 0.1 without, plus `min(0.2, residueKgHa/20000)` (`src/farmbench/engine/soil.ts:1369-1377`). It ignores the tillage system, living cover crop and prior erosion, so two fields with very different protection read the same. (Low, F-5.)
- `get_erosion_status`'s description promises "waterway sediment", but the payload only carries `waterwayConditionPct`; the sediment number is only in `get_drainage_risk` (`src/farmbench/tools/registry/observability.ts:2434-2469`). (Low, F-6.)
- Slope comes only from the soil-class letter, so a genuinely steep field on a B-class soil is under-priced.

## What is live

Orientation reads real persisted field state and the same `slopePctForField`/`coverFractionForField` authorities used by settlement.
