# Stage 6 — Rotation memory

Prior nitrogen and timing decisions must persist in observable state and carry into quality. Current source writes protein inputs, folds rotation quality nightly and ages stored lots.

## What works

- Nitrogen timing/rate and soil supply are written to `field.proteinInputs` by crop work completion (`src/farmbench/engine/crop-operations.ts:261-280`) and read at harvest (`src/farmbench/engine/crop-completion.ts:938-950`) to derive `proteinPct`. This is the state-derived basis of the malting spec. [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
- Rotation history is priced by `refinedRotationQualityFactor` (`src/farmbench/engine/crop-quality.ts:275`) using `ROTATION_INTERVAL_YEARS` (`:470,518,569`), and is applied in the agronomy night pass (`src/farmbench/engine/agronomy.ts:1214`).
- Stored quality ages nightly: `advanceStoredCropQuality` (`src/farmbench/engine/crop-quality.ts:410`) is called at `src/farmbench/engine/agronomy.ts:1265`, so a held lot's quality can change before sale.
- Harvest writes `cumulativeQuality` into the report, which settlement re-checks via `report.cumulativeDailyQuality >= 0.75` (`src/farmbench/tools/registry/markets-specialty.ts:1155-1159`). [[lat.md/simulation#Simulation core#Tick ordering]]

## What is broken or missing for an AI agent

- `proteinInputs` is written but not surfaced by `get_field_status` (grep finds no `proteinInputs` in observability/observation views), so the agent cannot see the input side of its nitrogen decision after the fact.
- `cumulativeQuality` is not published in any field or lot read; the agent sees the resulting `grade` but not the quality index that will be re-checked at settlement.
- The stored-quality aging runs nightly (`agronomy.ts:1265`) but no read reports the aging delta or a forecast, so a held barley lot's spec risk is invisible.
- Rotation quality is a nightly engine factor (`agronomy.ts:1214`) with no tool exposing the per-field factor or interval used.

## How to fix

1. Add `proteinInputs`, `cumulativeQuality` and `rotationQualityFactor` to `get_field_status` and lot reads with an `enablingTool` for nitrogen applications.
2. Publish the stored-quality aging rate/delta in `get_inventory` so an agent can decide when to sell.
3. Cover with a seeded test that a high-N/early-planted field yields an in-spec malting lot and a low-N/late field yields feed. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## Evidence

`crop-operations.ts:261-280`; `crop-completion.ts:938-950`; `crop-quality.ts:275,410,470,518,569,665-703`; `agronomy.ts:1214,1265`; `markets-specialty.ts:1155-1159`; grep finds no `proteinInputs` in observability/observation views. Source-verified; probe unavailable. [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
