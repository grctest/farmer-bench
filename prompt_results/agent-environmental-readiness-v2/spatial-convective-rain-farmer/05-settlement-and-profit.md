# Stage 5 - Settlement and profit

Goal: a fixed-seed 365-day year rewards spatial diversification (or at least makes the
correlation consequential), and the agent can turn a profit with it.

Status: **consequential; not demonstrated profitable.**

## What works

- Field-level correlation reaches real settlement. `fieldWeather` changes `precipMm` and
  temperature, which feed `settleFieldWeatherAndSoil`
  (`src/farmbench/engine/agronomy-field-weather.ts:136`-`150`) and
  `updateSoilWithFlux` (`agronomy-field-weather.ts:321`). Soil water drives water stress and
  the ET-deficit yield path (`lat.md/crops.md#Yield and harvest`), and ponding feeds the
  drown gates `DROWN_POND_MM = 10` / `DROWN_WFPS = 0.75`
  (`src/farmbench/engine/crop-kill-gates.ts:44`-`45`, `:221`).
- Per-cell quality reaches settlement: Night closes `q_day`, and `gridQualityFactorFor`
  (`src/farmbench/engine/spatial/grid-tick.ts:232`) is consumed at planting completion
  (`src/farmbench/engine/crop-completion.ts:1412`), harvest completion
  (`src/farmbench/engine/crop-completion-harvest.ts:427`) and the field read
  (`src/farmbench/engine/observe-views.ts:2406`).
- Wet and dry years therefore both matter: shared wet weather can drown neighbouring fields
  together, shared dry weather can stress them together. Correlation is a real risk input,
  not a label.

## What is broken or missing for an AI agent

1. **The diversification reward is unmeasured and uncalibrated.** There is no engine term or
   committed evidence that a dispersed footprint beats a clustered one. The lens named for
   this persona prices `soil.waterMm + N` directly
   (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1094`-`1100`), so it exercises the
   result, not the correlation mechanism.
2. **The reference year is unprofitable on every published seed** (`README.md:3`: -23,045,970 /
   -27,508,202 / -16,597,981 cents). A persona whose whole edge is rain diversification cannot
   be shown to "turn a profit" from the shipped evidence; the benchmark is not yet a
   playability proof.
3. **Grid quality is the only per-cell settlement channel**, and it is multiplicative with
   the field-level path that already priced the same correlation (SCR-01). That makes the
   measured grid effect hard to attribute to spatial spread versus duplicated decay.
4. **No outcome audit ties a footprint choice to terminal NAV.** `get_spatial_exposure` and
   the microclimate tools are read-only/advisory except the free profile write, so an agent's
   diversification decision leaves no priced record that a report could compare.

## Fix

- After SCR-01 is fixed, add a paired counterfactual that runs the same seed with the field
  centroids clustered and dispersed (using the existing `runLensCounterfactual` harness and
  the `set_field_microclimate` seam), pricing the NAV delta. Publish the delta in the
  reference artifact so the edge is evidence rather than prose.
- If the delta is not positive, say so in the lens/band metadata rather than implying a
  diversification bonus.
- Add the realized-exposure read (stage 4) so the agent's decision has an observable before
  and after.

Positive regression: a committed artifact shows (or explicitly refutes) a positive
diversification delta on a fixed seed.

Negative regression: the existing `soilLens` proxy and all 120 published lenses keep their
hashes and deltas.
