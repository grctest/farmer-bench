# Stage 1 - Orientation

Does the agent see each field's erosion and runoff exposure: soil cover,
slope and drainage?

## What works

- The field observation publishes `soilLostKgHa` (stand or field),
  `standSoilLostKgHa`, `fieldErosionLossKgHa`, `runoffPKgHa`, `runoffKKgHa`,
  `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`,
  `waterwayConditionPct`, `rainMmLast24h/48h`, `seasonPrecipMm` and the soil
  texture/water constants (`src/farmbench/engine/observe-views.ts:2972-3055`).
  `source-verified`.
- The community block publishes average standing, band, the structured
  `complaintChain` with kind/source/standing delta, and neighbour count
  (`src/farmbench/engine/community.ts:1215-1312`). `source-verified`.
- Slope is derived from soil class (C 6%, B 3%, otherwise 1%) and cover from
  stand plus residue (`src/farmbench/engine/soil.ts:1359-1377`).
  `source-verified`.

## Gaps

- The observation re-implements slope and cover inline
  (`observe-views.ts:2989-2996`) instead of calling `slopePctForField` /
  `coverFractionForField`, so the read can drift from settlement.
  `source-verified`.
- The observation's runoff read uses the full-day `weatherView.precipMm` and
  skips the `managed` guard (`observe-views.ts:2997-3003`), while the settled
  tick uses quarter-day runoff depth on managed fields only
  (`src/farmbench/engine/agronomy-field-weather.ts:353-367`). The number the
  agent sees can be several times the settled loss. `source-verified`.
- `get_erosion_status` (order 1.92) and `get_drainage_risk` (1.91) do exist and
  publish per-field erosion, runoff P/K, waterway sediment and drainage
  condition (`src/farmbench/tools/registry/observability.ts:2451-2565`).
  What is missing is a join between field erosion and the community
  complaint/standing exposure; the agent must combine tool rows itself.
  `source-verified`.

## Agent consequence

The pieces are visible, but two of the read numbers (runoff P/K and slope/cover
derivation) are parallel implementations of the settlement math, not the same
authority.
