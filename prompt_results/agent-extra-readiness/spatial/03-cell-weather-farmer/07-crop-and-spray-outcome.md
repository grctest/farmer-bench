# Stage 7 — Crop and spray outcome

Question: do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?

## What works

- **source-verified** `driftExposure01` is consumed: `driftRetention: 1 - delta.driftExposure01` feeds `sprayDepositCell` in both the default (`grid-tick.ts:1093`) and reserved-kernel (`:1131`) paths, so drift reduces deposit and therefore lowers damage (and efficacy is reflected in the deposit raster).
- **source-verified** the thermal/GDD channel feeds `qDay`, which reaches crop quality through `gridQualityFactorFor` (stage 4 of the burn audit), and the water channel feeds moisture, which drives water stress in the kernel.
- **source-verified** pest quality uses `fieldPestQuality` from the zone/field pressure, and the spillover producer updates zone pest levels.

## Gaps

- Drift is priced only through the deposit reduction; there is no off-target deposit on neighbouring fields, so the "downwind" side loses product but nothing gains it.
- Yield effect is indirect (quality factor), not a direct per-cell yield term; that may be intended.

## Fix

- If off-target deposition is intended, route `driftExposure01` to a downwind neighbour's deposit as well; otherwise document the one-sided loss.

## Evidence

source-verified (grep of `driftExposure01` shows exactly the two tick consumers).
