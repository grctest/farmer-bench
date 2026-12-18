# Stage 7 - Profit

Evidence: **source-verified** stages 2-6 plus **committed-artifact**
`docs/reference/scripted-year-baseline.json`; **historical** where it cites the
previous report. No fixed-seed 365-day run was executed for this audit, so no
profit number is claimed.

## Assessment

- **The edge exists but is narrow.** Field location changes the stand hail
  intensity through a genuine farm-plane swath (`weather.ts` ~1576-1625), and
  the damage is stage-weighted into `cumulativeQuality` and harvest. Two fields
  kilometres apart can receive different hail intensity, and a young stand can
  be killed.
- **The edge is weakened on four fronts.**
  1. The 30% background share gives every field damage on a hail day (H3).
  2. Grid settlement uses a one-day `qDay` snapshot, so the per-cell swath is
     mostly cosmetic (H1).
  3. Zone stands take no partial hail damage and zoned harvest skips the grid
     factor (H4).
  4. `hailDamagePct`, the alert and the replant flags are unit-mixed, so the
     response signal cannot rank fields (H2).
- **The agent cannot see the swath.** Geometry is unpublished (M3) and the
  microclimate geometry/risk input is free to edit (M2), so an agent can either
  dodge the hazard for free or fail to identify it from a forecast wind.
- **The benchmark's own hail lens does not test this.** `hail-swath-farmer`
  is a generic crop-yield counterfactual (`lifecycle-drivers-environmental.ts`
  ~851-854 via `cropLens` ~529-543 and `cropTransform` ~313-322), and
  `paired-hail-farmer` is marked `proxy: true` (~1848-1853). It cannot
  demonstrate that swath placement changes the bottom line.
- **Baseline profitability is unproven.** The reference scripted year is the
  committed baseline (`docs/reference/scripted-year-baseline.json`); this audit
  did not run it. Hail is a loss channel, partially offset by insurance.

## Assessment of the edge

Swath placement is consequential in the stand channel, but only partially
legible and only partially carried to settlement. The cheapest improvements:
publish swath geometry and field distance, make the background share calibrated
or zero, fix the damage units, carry grid quality across the season, and make
the benchmark lens actually arm a hail event.
