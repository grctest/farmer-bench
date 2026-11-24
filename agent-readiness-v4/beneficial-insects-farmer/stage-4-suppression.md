# Stage 4 — Suppression

Active releases must scale pest damage in settlement, by guild.

## Intended behavior

`lat.md/crops.md#Yield and harvest` and `lat.md/precision-agronomy.md#Beneficial insects` describe pest-quality factors.

## What works now (source-verified)

- **BIF-01 FIXED:** `beneficialSuppression` filters by `targetPestIds` (`src/farmbench/engine/beneficials.ts:159-185`), `fieldPestSuppression` aggregates per pest (`:244-256`), and the factor is passed into `fieldPestQuality` at `src/farmbench/engine/agronomy.ts:874`.

## What is broken or missing now

- No structural break found in this stage in the current source.

## Exact fixes

1. None; keep a regression asserting an off-target pest is not suppressed.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
