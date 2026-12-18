# Path 3 - The advisory kernel

Claim under test: `sprayDepositCell` must have no live system caller that
produces tissue damage.

Docs read:

- `lat.md/spatial-internals.md#Cell kernels` (line 7): "[[...sprayDepositCell]]
  computes deposit ...; it is advisory-only - no live engine system calls it,
  unlike the water/nutrient/quality kernels used by the grid tick" (line 15).
- `lat.md/spatial-realism.md#Grid truth` (line 17): "By default the live tick
  reads or writes only the N/P/K, moisture and compaction layers ... The
  remaining layers ... are not advanced or read ... unless a run opts into the
  reserved-kernel seam" (line 23).
- `lat.md/crops.md` line 21 says the opposite: "Grid truth is live in the tick
  ... and [[...sprayDepositCell]] feeds [[...accumulateQualityTick]] through
  the QUALITY_CHANNELS roll-up."

## Source evidence (source-verified)

### The kernel is live in the default tick

- `src/farmbench/engine/spatial/grid-tick.ts` imports `sprayDepositCell`
  (`:65`) and calls it unconditionally in the per-cell loop of
  `updateDirtyChunks` at `:1146-1150`:
  `rateVsLabel: sprayBefore`, `nozzleCoverage: 1`,
  `driftRetention: 1 - delta.driftExposure01`.
- The result is written to the live rasters every tick: `layers.sprayDeposit`
  (`:1151`) and `layers.damage01` (`:1152-1155`). `damage01` then becomes
  `physicalQuality = (1 - 0.5*hail) * (1 - damage01)` (`:1156-1158`) and is
  accumulated into the `physical` quality channel (`:1159-1167`).
- Nothing gates that call on `enableReservedKernels`. Only `gddAccum` has such
  a guard (`:1127-1133`).
- `src/farmbench/engine/spatial/layers.ts#DEFAULT_ADVANCED_LAYERS` (`:98-109`)
  lists `sprayDeposit` and `damage01` among the layers the default tick
  advances. That constant has no live consumer, but it states the intent.
- The opt-in seam is separate: `reservedRasterKernelsEnabled` defaults off
  (`src/farmbench/engine/run-config.ts:299-301`), the tick reads it at
  `grid-tick.ts:1582`, and `advanceReservedKernels` is applied only under the
  flag (`:1223-1237`). `lat.md`'s sentence about the reserved-kernel module
  never being called by the default path is true; its sentence about
  `sprayDepositCell` itself is not.
- The engine's own authority map classifies the kernel as
  `advisory-with-caller`: `src/farmbench/validity/authority-map.ts:104-110`
  says "Called at grid-tick.ts:712 on the live grid path to deposit spray and
  accrue cell damage" (the line number is stale - it is now 1146) and lists it
  in `VERIFIED_LIVE_ENGINE_CALLS` (`:161-169`).

### How deposit above 1.5x arises

- Zone commits queue spray deposit in x-label units:
  `src/farmbench/engine/crop-zone-commit.ts:1593-1603` divides the applied
  deposit by `label.maxRateLPerAcre`.
- The grid tick adds it to the raster: `grid-tick.ts:580-584`.
- One order cannot exceed the label: `src/farmbench/tools/registry/field-work.ts:424-438`
  returns `LABEL_RATE_EXCEEDED`. But the raster accumulates across orders,
  days and products, and the default tick never decays `damage01`. Two
  full-label passes on one cell therefore reach ~2x label.

## Runtime evidence (runtime-probed)

Pure kernel, Bun 1.4.5:

```
rate 1.5x -> {"deposit":1.5,"damage":0}
rate 1.6x -> {"deposit":1.6,"damage":0.04}
rate 2x   -> {"deposit":2,  "damage":0.2}
rate 3x   -> {"deposit":3,  "damage":0.5}
```

`closeDayCell` with the physical channel at 0.8 (damage 0.2) gives
`qDay = 0.977933`; at 0.5 (max damage) it gives `qDay = 0.933033`. So the live
kernel can cost up to ~6.7% of the closed quality factor, which multiplies
harvest yield and NAV.

## Observed state changes

`sprayDeposit` and `damage01` raster layers change on the default tick after a
spray; `damage01` is permanent in the default path (only the opt-in reserved
path supports `damageDecay`). `q_day` closes from the quality accumulators and
reaches `state.gridQuality`.

## Rejection codes

`LABEL_RATE_EXCEEDED` for a single over-label order (with `enablingTool:
"spray_field"`). There is no rejection for cumulative over-label deposit.

## Score effect

Physical channel (sensitivity 0.1) -> `qDay` -> `gridQualityFactorFor` ->
harvest yield/quality and NAV. Bounded at 0.5 damage (~6.7% quality loss), but
not zero.

## Verdict

**FAILS the stated claim (finding M1).** The kernel has a live default-path
caller that produces tissue damage. Either `lat.md` is stale (`spatial-internals`
and `spatial-realism` say it is not live; `crops.md` and `authority-map.ts` say
it is) or the grid-tick call is unintended. The economic effect is bounded but
real.
