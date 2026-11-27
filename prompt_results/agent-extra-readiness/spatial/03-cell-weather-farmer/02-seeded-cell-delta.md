# Stage 2 — Seeded cell delta

Question: drive `cellDelta` twice at the same `--seed 1` and day — are the deltas identical?

## Source-verified addressing

`src/farmbench/engine/spatial/weather-field.ts#cellDelta:112-149` draws from the `weather` stream via `uniform(seed, 'weather', day, phase, salt)`, where `phase = chunkPhase(grid, chunkId)` (`grid.ts:145-150` → `grid/<fieldId>/chunk/<chunkId>`) and `salt = cellRngIndex(grid, cellIndex, 10)` (`grid.ts:157-166`; offset ×256 + purpose salt). It emits `tempDeltaC` (±0.5 °C), `precipFactor` (0.9–1.1), `hailSwath01` (linear falloff from swath centre) and `driftExposure01` (downwind edge mask).

`lat.md/simulation.md#Determinism` pins seed-addressed stateless draws; `lat.md/spatial-internals.md#Cell addressing and hashing` pins the canonical index.

## Runtime probe [runtime-probed]

`pure.ts`, `--seed 1`, day 100, same grid/chunk/cell/swath/wind:

```
delta1 = { tempDeltaC: -0.30766356427071806,
           precipFactor: 0.9778661629073427,
           hailSwath01: 0, driftExposure01: 0 }
delta2 = identical; deltaDeterministic: true
```

`cellDelta` is also called twice per tick path via `updateDirtyChunks` (once per dirty chunk cell), but the probe compared two independent calls at identical inputs, which is the determinism guarantee under audit.

## Verdict

**Works [source-verified + runtime-probed].** No mutable generator state or iteration-order dependence; chunk layout and worker count cannot change a cell's weather draw.

## Fix

No logic change. Add a regression test asserting two calls at the same `(seed, day, phase, cell, swath)` are byte-identical and that different `salt` values produce different streams.
