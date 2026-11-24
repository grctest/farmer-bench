# Stage 4 — Planting settlement

Stand opening must price establishment, and seed must be consumed only on orders that run.

## Intended behavior

`lat.md/scheduler`, `lat.md/crop-operations.md` describe work-order bind/queue and settlement.

## What works now (source-verified)

- `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts`) builds `yieldPotentialPerAcre` from seed quality, population factor and `plantingSeedbedFactor` (`:581-607`).
- Orders bind a machine/operator or queue; seed posting and the population-out-of-band warning are at `src/farmbench/tools/registry-work-order-planting.ts:445-454,727+`.
- **SB-01 FIXED (residual):** order-time `predictedSeedQuality`/`settlementRisk` at `:745-759,929-936`.

## What is broken or missing now

- Settlement still recomputes `seedQuality` from completion-day soil temperature (`crop-completion.ts:530,587`), so the prediction can diverge.

## Exact fixes

1. Persist the order-time prediction on the effect as a bounded settlement floor.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
