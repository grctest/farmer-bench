# Spatial audit prompts

These prompts audit the zone and raster contract: burn thresholds, partial-coverage applications, per-cell weather, 1 m grids, zone rollups and NAV, sharded parity, standard-flag neutrality, grid snapshots and replay, level-of-detail degradation, delta replay and zone-aware settlement.

| Prompt | Audit lens |
|---|---|
| [01-burn-threshold-farmer.md](01-burn-threshold-farmer.md) | Per-cell burn thresholds match legacy scalars and never mean-dilute partial coverage. |
| [02-partial-coverage-application-farmer.md](02-partial-coverage-application-farmer.md) | Half-field applications burn locally, spread pests and respect buffers. |
| [03-cell-weather-farmer.md](03-cell-weather-farmer.md) | Seeded per-cell weather and storm correlation reach crop and spray outcomes. |
| [04-one-metre-grid-farmer.md](04-one-metre-grid-farmer.md) | A 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap. |
| [05-zone-rollup-farmer.md](05-zone-rollup-farmer.md) | Cell quality rolls into zone means, field quality and NAV. |
| [06-sharded-parity-farmer.md](06-sharded-parity-farmer.md) | Sharded and single-threaded night close are bit-identical. |
| [07-standard-flag-neutrality-farmer.md](07-standard-flag-neutrality-farmer.md) | Explicit standard flags do not change `stateHash` or enable realism-only physics. |
| [08-grid-snapshot-replay-farmer.md](08-grid-snapshot-replay-farmer.md) | Grid snapshots round-trip through a real SQLite commit and replay. |
| [09-lod-delta-farmer.md](09-lod-delta-farmer.md) | LOD coarsening is bounded, warned, and keeps dirty-chunk deltas replayable. |
| [10-zone-observability-settlement-farmer.md](10-zone-observability-settlement-farmer.md) | Paginated zone reads, critical wake and per-zone settlement stay consistent under standard. |

| [11-cell-kernel-close-farmer.md](11-cell-kernel-close-farmer.md) | The live `closeDayCell` kernel writes cell quality, not the diagnostic helper. |
| [12-zone-strip-geometry-farmer.md](12-zone-strip-geometry-farmer.md) | Uneven zone acreage maps to proportional cell strips with correct headland and zero-row handling. |
| [13-grid-world-isolation-farmer.md](13-grid-world-isolation-farmer.md) | Seed-and-field-keyed grid worlds keep concurrent sessions' rasters and caches isolated. |
| [14-layer-inventory-farmer.md](14-layer-inventory-farmer.md) | Every declared raster layer and quality channel is allocated, hashed and persisted. |
| [15-field-delta-codec-farmer.md](15-field-delta-codec-farmer.md) | Replay uses the live grid-chunk delta codec, not the bench codec. |
| [16-rollup-cache-coherence-farmer.md](16-rollup-cache-coherence-farmer.md) | Zone rollups are invalidated on every dirty tick so cell changes reach quality and NAV. |

All results go to `prompt_results/agent-extra-readiness/spatial/<scenario>/`.
