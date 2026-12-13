# Stage 6 — Weather coupling

Question: do field weather and downwind drift shift which cells receive the local spray, and does a hail day change the observed outcome?

## What works

- `cellDelta` (`src/farmbench/engine/spatial/weather-field.ts#cellDelta`) produces per-cell `precipFactor`, `tempDeltaC`, `hailSwath01` and `driftExposure01`, all keyed on the `weather` stream by `(seed, day, chunk phase, cell salt)`.
- `hailSwathForDay` (`weather-field.ts#hailSwathForDay`) draws one seeded band per field/day and `cellDelta` falls off linearly from its centre; `grid-tick.ts` applies `(1 - 0.5 * hailSwath01)` to `physicalQuality` (`grid-tick.ts:868-870`).
- `driftExposure01` is consumed by the grid tick's spray kernel as `driftRetention: 1 - delta.driftExposure01` (`grid-tick.ts:861,899`).
- The zone spray path has `sprayDriftTransport` (`spatial-nutrients-spray-health.ts:601`) which derives drift loss from wind, boom height, droplet class and receptor distance.

## What is broken

- In the live zone spray commit, `applySprayToZones` is called with neither `windMs` nor `driftLossFactor`, so `sprayDriftTransport` is not used. The downwind shift never changes which zone cells receive deposit.
- The grid's `driftExposure01` multiplies `rateVsLabel: sprayBefore`, but `layers.sprayDeposit` is never seeded by a spray application, so drift has no observable effect on damage in a fresh run (it can only decay a restored deposit).
- Hail affects `physicalQuality` on the grid, which is real, but it is not coupled to a spray application's local outcome.

## Assessment

Weather is genuinely per-cell and deterministic, and hail does reach physical quality. Drift exposure is wired to a kernel whose input is dead; spray weather coupling to the zone application path is absent.

Runtime behavior: **not re-probed**.
