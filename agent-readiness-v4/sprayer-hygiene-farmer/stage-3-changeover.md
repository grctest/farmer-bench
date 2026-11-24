# Stage 3 — Changeover

The persona's flagship mechanic: detect an uncleaned changeover, price cleanout, enforce the gate and accept a documented override.

## Intended behavior

`lat.md/compliance-trade#Sprayer hygiene and changeover` describes priced cleanout charging labour/water/disposal and enforcement at the spray work-order gate, including overrides.

## What works now (source-verified)

- **F-01 FIXED:** residue is written at spray completion via `recordSprayResidue` (`src/farmbench/engine/crop-operations.ts:899`). Booking stamps `sprayerMachineId` into `effectData` (`src/farmbench/tools/registry-work-orders.ts:933-943,1157-1159`); settlement reads it (`crop-operations.ts:893-895`). `changeoverReason` can now fire in normal play.
- **F-02 FIXED:** both `uncleanOverride` and `unclean_override` are accepted (`registry-work-orders.ts:937-938`) and recorded in `effectData` (`:1156`); settlement applies `recordContamination` on override (`crop-operations.ts:884-892`).
- Cleanout posts its real cost; `manage_sprayer clean` no longer throws (F-12 FIXED).

## What is broken or missing now

- **F-07:** contamination is still field-keyed and survives cleanout, so the efficacy debit lands on later sprays rather than the override pass.
- **F-05 residual:** same-mode resistance is not enforced at the booking gate (`SPRAY_RESISTANCE_GATE` uses `sprayApplications * 0.05`, `src/farmbench/tools/registry/field-work.ts:82,141-142`), even though settlement now models per-mode resistance (`src/farmbench/engine/agronomy.ts:215-241`).

## Exact fixes

1. Clear per-field contamination on verified cleanout or key it by `(fieldId, machineId, yearIndex)`.
2. Feed per-mode resistance into `sprayThresholdBlock` and rebase the gate to a 2–3-use streak.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
