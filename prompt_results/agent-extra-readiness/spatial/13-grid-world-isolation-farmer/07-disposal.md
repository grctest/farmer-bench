# Stage 7 — Disposal

`src/farmbench/engine/spatial/grid-tick.ts#resetGridTickStore:275-278` clears the resolved store and `lastStats`; a session disposes its world by dropping the reference (`GridWorld` comment at `:240-246`). The cache registry holds `WeakRef`s (`rollup-cache.ts:49`), so a dropped world's cache is collected and no longer bumped by `notifyZoneCommits`. `[SOURCE]`

## Probe [RUNTIME]

Two worlds were created; after the A-world bump, B retained its own version and entries and still computed its own zone mean — dropping or isolating A does not affect B's tick-time reads. A full two-season interleaved `endPhase` run was not executed (F5).

## Verdict

PASS at world level; F5 records that the full-season interleaving is source-verified plus world-level probe only.
