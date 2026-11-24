# Stage 6 — Hazards (v4)

## Intended behavior

`prompts/49` §3.6 requires contaminated-ration health cuts, feed-hazard triggers, mineral deficiency and copper-toxicity bounds to fire on real lots.

## Current state

**Works — RF-4 mostly FIXED.** The Night tick now fires on a real active lot when `probe.hazardous || wetHolding || damp || spoilage || copperMismatch` (`src/farmbench/engine/livestock-tick.ts:895-902`), applying `feedHazardHealthFactor` (`:905-911`) and a named `feedHazardLotNotice` (`:915-925`). Mineral balancing/copper paths are live (`src/farmbench/engine/livestock-nutrition.ts:100-132,225-242,420-483`). **Residual:** `feedHazard`'s ingredient table still lists only four legacy strings (`src/farmbench/engine/livestock-depth.ts:198-240`); probe `feedHazard('cattle-grain',100)` returned `Unknown ingredient`, so a catalog SKU only triggers via spoilage/damp/wet-holding/copper mismatch, not by name.

**Broken/missing.** RF-5: no hazard warning in `buildObservation` before the health cut lands. Source-verified, runtime hazard notice probe not re-probed in v4.

## Fix

Map shipped SKUs and `storageQuality` spoilage into the `feedHazard` table and publish hazard codes in `HerdObservation`.

## Verdict

Real lots can now poison and be reported; the ingredient-name table is still catalog-blind.
