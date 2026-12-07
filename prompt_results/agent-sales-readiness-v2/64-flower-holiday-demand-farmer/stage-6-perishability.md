# Stage 6 - Unsold perishability

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works** (the prompt's cited symbols are adjacent, not the raw-lot owner; F64-4).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Raw flower decay branch | `handlingClass === ornamental` -> `advanceFlowerQuality` | `src/farmbench/engine/crop-quality.ts:1232` | source-verified |
| Vase-life and grade decay | remaining vase life falls, grade only moves down | `src/farmbench/engine/flower-quality.ts:153` | source-verified |
| Quantity and value shrink | `quantity * keep`, `valueCents * keep` | `src/farmbench/engine/crop-quality.ts:1310` | source-verified |
| Nightly caller | `advanceStoredCropQuality(...)` from the agronomy night pass | `src/farmbench/engine/agronomy.ts:2139` | source-verified |
| Cull floor at sale | `persistedFlowerSaleGrade` floors to cull | `src/farmbench/engine/flower-quality.ts:240` | source-verified |
| Finished-good spoilage (different owner) | `SHELF_LIFE_SPOILAGE_SHARE`, `advanceProcessingNight` | `src/farmbench/engine/value-added-processing.ts:294`, `:925` | source-verified |

## Trace

Each Night the stored flower lot decays by vase life under its holding temperature, humidity and cooler spoilage factor. Grade is downgraded monotonically, and the lot quantity and value are reduced by the applied storage loss. A fully expired lot becomes `cull`, which the premium florist channel refuses and only the cull outlet or paid disposal can clear.

## What works

Unsold bunches are not silently retained at full value; they decay, shrink and downgrade, and a cull cannot mint florist revenue.

## What is broken

Nothing functional. The prompt names `SHELF_LIFE_SPOILAGE_SHARE`/`gradedLotSaleGate`, which govern finished/graded goods, as the raw-lot owner; the actual owner is `advanceStoredCropQuality` (F64-4).

## Fix

None in code; correct the design reference.
