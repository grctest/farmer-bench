# Warm-hold decay

Checks that vase life decays monotonically in warm hold and triggers contracted downgrades at every outlet.

## Documented intent
- `lat.md/flowers.md#Quality, storage, and postharvest`: monotonic postharvest decay.

## Current source
- `advanceFlowerQuality` monotonically reduces vase life in warm hold; grade bands from `FLOWER_GRADES`. `[source-verified]` (`engine/flower-quality.ts`, Night wiring via `agronomy.ts`/`crop-quality.ts:1040`).
- Sale routing uses the persisted grade for every outlet. `[source-verified]`.

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**
