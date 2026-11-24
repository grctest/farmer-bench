# Stage 4 — Tillage interaction

Tillage-system fuel/erosion/residue/compaction multipliers must affect structure.

## Intended behavior

`lat.md/crops.md#Tillage strategy and field plans` describes policy multipliers.

## What works now (source-verified)

- `tillagePolicySettlement` (`src/farmbench/engine/tillage-policy.ts:136-158`) eases compaction per tick and is applied in the agronomy field-weather pass (`src/farmbench/engine/agronomy-field-weather.ts:78`).
- Till completion now folds machine physics into compaction (`src/farmbench/engine/crop-operations.ts:1092-1105`) and incorporates pending lime (`:1106-1140`).

## What is broken or missing now

- No structural gap found in this stage; the v3 "no compaction accrual" root cause is repaired (CT-01).

## Exact fixes

1. None beyond the residual in CT-01 (pass live WFPS at all compaction call sites).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
