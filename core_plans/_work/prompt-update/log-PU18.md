# Prompt update log — PU18 (spatial 01-12)

- prompts/extra-prompts/spatial/01-burn-threshold-farmer.md | changed | Replaced stale standard/realism split wording with the single realism ruleset and grid-ref+zones gate; seam now points at burn never reaching tool-driven applications.
- prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md | verified | All lat.md anchors and src symbols (applyFertilizerToZones, applyManureToZones, bufferMaskBlocked, sprayDamageForDeposit, spreadPestZoneToZone, workedFraction) resolve.
- prompts/extra-prompts/spatial/03-cell-weather-farmer.md | changed | `cellWeatherInputs` is now consumed by the tick (grid-tick.ts), so removed the "intentionally unwired" premise and the "no-op in standard" framing.
- prompts/extra-prompts/spatial/04-one-metre-grid-farmer.md | verified | createGridRef/cellRngIndex/CHUNK_CELLS, allocFieldGrid, gridTickEnabled, GRID_TICKS_PER_YEAR (1460), applyGridTickToState and WORK_ORDER_MASK_CELL_CAP all resolve.
- prompts/extra-prompts/spatial/05-zone-rollup-farmer.md | verified | qDayRollup/qDayForCell, zoneCropValues, rollupZoneScalars, createRollupCache and scoreFarmRun all exist at the cited paths.
- prompts/extra-prompts/spatial/06-sharded-parity-farmer.md | changed | `benchNightClose` no longer exists (replaced by scripts/bench/parallel-bench.ts); shard count is caller-selected, and the runner tick does reach both close paths via the opt-in shard-parity notice.
- prompts/extra-prompts/spatial/07-standard-flag-neutrality-farmer.md | changed | STANDARD_SPATIAL/REALISM_SPATIAL/parseRulesetId are gone; re-grounded on SPATIAL_DEFAULTS, resolveSpatialConfig and resolveRunConfig with the single realism_v1 ruleset.
- prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md | verified | snapshotFieldGrid/restoreFieldGrid/encodeFieldDelta, persistGridSnapshots/readLatestGridSnapshots, commitSessionPhase, invokeTool and lat.md anchors all resolve.
- prompts/extra-prompts/spatial/09-lod-delta-farmer.md | verified | decideLOD/estimateGridMB/enforceLOD/DEFAULT_MAX_GRID_MB, lodBriefingWarning, encodeDelta/computeDirtyChunks/decodeDelta and doc anchors all resolve.
- prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md | changed | Dropped the "zones/VRA unavailable under standard" premise (single realism ruleset) in persona and guardrail.
- prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md | changed | get_grid_status lives in src/farmbench/tools/registry/grid.ts, not registry/observability.ts.
- prompts/extra-prompts/spatial/12-zone-strip-geometry-farmer.md | changed | get_grid_status lives in src/farmbench/tools/registry/grid.ts, not registry/observability.ts.
