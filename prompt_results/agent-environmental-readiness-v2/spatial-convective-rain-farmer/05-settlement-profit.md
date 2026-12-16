# Stage 5 - Settlement and profit

## Assessment

- Per-field weather reaches settlement: `weatherForStateRead` -> `weatherForField`
  -> agronomy soil water, ponding, disease and work windows; the grid adds
  per-cell detail. Zone means roll into quality and NAV
  (`src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor`), so the
  spatial rain is not cosmetic (source-verified).
- Profit from diversification is indirect: less ponding/crust/drowning on the
  wet side, less drought stress on the dry side, and smoother work windows. All
  of that settles through crop yield and costs.
- No fixed-seed 365-day run was executed. The reference year's lenses price soil
  and structure seams rather than rain correlation, and the three reference seeds
  are unprofitable (`docs/reference/scripted-year-baseline.json`), so committed
  evidence does not isolate a diversification edge (committed-artifact).

## Assessment of the edge

The spatial mechanism is live, but the agent has no quantitative readout of its
own exposure (no centroids, no correlation, no per-field rain history), and the
multiplicative attenuation means "diversify" can lower total rain for
non-conservative reasons. A careful agent can still diversify by acquiring
parcels far apart, but it cannot verify the benefit before committing capital.
