# Stage 2 - Infiltration of a rain event

## What works (source-verified)

- `src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour` is a per-texture
  saturated conductivity (sand 120, sandy_loam 60, loam 25, silt_loam 15,
  clay_loam 8, clay 3 mm/h) scaled by `1 + OM/100`, and
  `#infiltrationCapacityMm` is exactly twice it.
- `updateSoilWithFlux` uses
  `infiltrationCapacityMm(texture, OM) * hours` to cap infiltration over the
  elapsed window; the excess becomes `runoffMm`. The agronomy pass supplies
  `hours: 6`, so the texture-limited cap is live (the prompt's resolved F1).
- Ponding and drainage follow: `pondingMmFromRunoff` and gravity drainage at
  `drainageRateMmPerHour(texture)`.

## Gaps for an agent

- Infiltration is a constant per texture; there is no surface-seal/crust or
  residue effect on infiltration capacity even though crusting exists elsewhere
  in the engine (Low).
- The readout does not publish infiltration capacity or today's runoff before a
  storm, so an agent cannot compare textures' flood behavior ex ante (Low).

## Verdict

**Exposed, reachable and functional**: rain really enters at a texture-limited
rate and the excess runs off.
