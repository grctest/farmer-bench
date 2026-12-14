# Digest C23 - spatial-grid
Scope: 16 audits (agent-extra-readiness/spatial). Severity totals: C0 H17 M39 L39 I0.
Audits digested: burn-threshold-farmer, partial-coverage-application-farmer, cell-weather-farmer, one-metre-grid-farmer, zone-rollup-farmer, sharded-parity-farmer, standard-flag-neutrality-farmer, grid-snapshot-replay-farmer, lod-delta-farmer, zone-observability-settlement-farmer, cell-kernel-close-farmer, zone-strip-geometry-farmer, grid-world-isolation-farmer, layer-inventory-farmer, field-delta-codec-farmer, rollup-cache-coherence-farmer

## Clusters
### K1. Zone soil and spray commits never reach the grid rasters (H3 M1 L1; 5 findings across 4 audits)
- Root cause: `writeZonePlots` writes only `field.zoneSoils` and `zone.sprayDamage`; the N/P/K rasters are seeded once from `field.soil` and thereafter only debited by uptake, while `layers.sprayDeposit` is only ever read from its own prior value. Burn factors, phytotoxicity damage and drift retention therefore have no live input.
- Modules/files: `spatial/grid-tick.ts#allocSoilsForField`, `#allocFieldGrid`, `#updateDirtyChunks`; `crop-zone-commit.ts#writeZonePlots`; `spatial-nutrients-spray-health.ts#applyFertilizerToZones`, `#applySprayToZones`.
- Representative findings: `burn-threshold-farmer#H1` - Fertilizer applications never reach the grid N/P/K rasters the burn evaluation reads; `burn-threshold-farmer#H2` - Zone spray damage never reaches grid damage01, sprayDeposit or field quality; `partial-coverage-application-farmer#H2` - Local nutrient and spray results do not reach grid quality or settlement; `cell-weather-farmer#M1` - driftExposure01 is consumed by a kernel whose deposit input is never written.
- Fix sketch: emit a per-zone soil/deposit delta from `writeZonePlots` (or `applyZoneDECommit`) and apply it to the N/P/K, pH/OM and `sprayDeposit` cells of the zone's strips on dirty chunks; let `sprayDepositCell` accrue `damage01` from the applied rate vs label.
- Acceptance: positive - a half-field 2x fertilizer pass burns the worked strip and not the untouched strip, and a windy spray lowers downwind deposit; negative - an untreated control field keeps deposit/damage at zero and `q_day` unchanged.
- Priority: P0 - three High findings show the core spatial mechanics are unreachable in live play.

### K2. Closed cell quality is never priced at zoned settlement (H2 M1 L1; 4 findings across 3 audits)
- Root cause: `closeNightChunks` writes `qDay` and `state.gridQuality`, but `gridQualityFactorFor` is called only from whole-field completion, harvest and explain paths. Realism fields are always zoned and settle through `applyZoneDECommit` -> `settleZonedHarvest` -> `harvestZone`, which never reads grid quality; the zone spray scalar rollup is reader-only as well.
- Modules/files: `spatial/grid-tick.ts#closeNightChunks`, `#gridQualityFactorFor`; `crop-zone-commit.ts#applyZoneDECommit`; `field-zones.ts#rollupZoneScalars`; `realism/zone-nav.ts#zoneCropValues`.
- Representative findings: `cell-kernel-close-farmer#H1` - Closed q_day never reaches zoned settlement; `rollup-cache-coherence-farmer#H1` - Field quality never reaches NAV on the zoned path; `zone-rollup-farmer#M3` - Zone spray/pest scalars are rolled up only for a reader; `zone-rollup-farmer#L2` - Zone stands without valuation contribute zero.
- Fix sketch: apply `gridQualityFactorFor(state, field.id, zoneId)` per zone in `settleZonedHarvest` before grading and publish it in the zone explain block; price `sprayDamage` at harvest or label it observability-only; warn when a live zone stand has no valuation.
- Acceptance: positive - a closed-cell quality drop lowers the zone lot grade/yield and NAV and is explained; negative - an unstressed zone settles at factor 1 with unchanged lots.
- Priority: P0 - the Night close is telemetry-only on the shipped path; a metric that cannot change a decision.

### K3. Coverage mask is discarded at application time (H1 M2 L3; 6 findings across 3 audits)
- Root cause: `advanceWorkOrder` builds a raster coverage mask, but `zoneWorkedFraction` reduces it to `zoneProgress/100` and the appliers consume only that scalar through `coverageCappedRate`. A 2x half pass becomes a 1x whole-zone pass, so local over-rate can never occur; zone means are also footprint-based, diluting worked cells with neutral unworked ones, and dirty-chunk lists are opt-in.
- Modules/files: `scheduler/work-orders.ts#advanceWorkOrder`; `crop-zone-commit.ts#zoneWorkedFraction`; `spatial-nutrients-spray-health.ts#coverageCappedRate`, `#applyFertilizerToZones`, `#applySprayToZones`, `#applyManureToZones`, `#qDayRollup`.
- Representative findings: `partial-coverage-application-farmer#H1` - The coverage mask is discarded at application time; `burn-threshold-farmer#L1` - Partial coverage is a uniform rate cap, not per-cell application; `burn-threshold-farmer#L2` - zoneWorkedFraction is undefined for fanned-out unzoned orders; `partial-coverage-application-farmer#M3` - Dirty chunks from the coverage mask are opt-in only.
- Fix sketch: pass the raster mask (or per-zone worked-cell lists) into the zone appliers and apply the full rate only to worked cells; keep `coverageCappedRate` as a documented anti-over-concentration guard; derive the fraction from `doneAcres/order.acres` when per-zone progress is absent; persist `dirtyChunks` by default.
- Acceptance: positive - a 2x half pass doubles deposit only in worked cells and worked-only means exclude unworked cells; negative - a full pass applies exactly the label rate everywhere.
- Priority: P0 - it defeats the coverage model and blocks local burn/toxicity observation.

### K4. One-metre coverage truth is capped and geometrically approximate (H1 M1 L4; 6 findings across 2 audits)
- Root cause: `WORK_ORDER_MASK_CELL_CAP = 100_000` cells makes `coverageGridForOrder` return null for fields over ~24.7 acres at 1 m, falling back to permille bands; the cap is checked against a synthetic square grid rather than field geometry, polygon masking is opt-in with no default producer, and the fallback notice is thin and absent from `get_grid_status`.
- Modules/files: `scheduler/work-orders.ts#coverageGridForOrder`, `#MAX_COVERAGE_COLS`, `#permilleBandsForProgress`; `scheduler/index.ts`; `tools/registry/grid.ts`.
- Representative findings: `one-metre-grid-farmer#H1` - At 1 m the true cell-mask path is unavailable for fields over ~24.7 acres; `one-metre-grid-farmer#M1` - Mask cap is checked against a synthetic square grid, not field geometry; `partial-coverage-application-farmer#L1` - 1 m fields fall back to permille bands above the mask cap; `one-metre-grid-farmer#L2` - MAX_COVERAGE_COLS documentation is numerically wrong.
- Fix sketch: replace the cap with a sparse run representation (the 512-run cap is the real bound) or make it field-geometry-aware; pass `field.widthM/lengthM` on the live scheduler path; enable polygon coverage when a field polygon exists; report order id, lost chunk count and encoding in the notice and `get_grid_status`.
- Acceptance: positive - a 40-acre field at 1 m keeps a true cell mask and an over-cap order visibly reports its fallback encoding; negative - small fields produce identical masks under both paths.
- Priority: P1 - the 1 m guarantee is nominal for most fields, though the fallback is safe and observable.

### K5. Zone quality strips split rows while coverage splits columns (H1 L2; 3 findings across 1 audit)
- Root cause: `zoneStripsForField` apportions `grid.rows` into full-width bands, while `coverageColumnSlices` gives each zone a column range ("zones split width, share length"). Both are live, so a 70/30 field attributes quality top/bottom while the work happens left/right; nothing hashes the zone-to-cell mapping, and a float floor can leave a phantom headland row.
- Modules/files: `spatial/grid-tick.ts#zoneStripsForField`; `scheduler/work-orders.ts#coverageColumnSlices`, `#zoneStepPolygon`, `#rasterizeOrderCoverage`; `spatial/grid.ts#hashCells`.
- Representative findings: `zone-strip-geometry-farmer#H1` - Zone quality strips split rows while coverage splits columns; `zone-strip-geometry-farmer#L2` - No strip-indexed hash, so mis-mapping is invisible to checksums; `zone-strip-geometry-farmer#L1` - usableRows floor can leave a phantom headland row.
- Fix sketch: pick one authority (columns, matching `stripWidthM` and coverage physics), add an invariant asserting both partitions produce identical zone-to-cell sets, add a zone cell-index digest to `GridFieldStats`/`get_grid_status`, and epsilon-round `usableRows`.
- Acceptance: positive - both partitions produce equal zone cell sets for a 70/30 field and the digest changes when geometry changes; negative - a single-zone field maps to every cell under both models.
- Priority: P1 - per-zone means are wrong for every multi-zone field, though field totals stay plausible.

### K6. Multi-layer sharded Night close is unsafe and its parity harness is weak (H1 M2 L2; 5 findings across 1 audit)
- Root cause: `gridShardSum` strides by `layers` from each shard's `startCell`, but `planGridShards` splits contiguous cells evenly so starts are not layer-aligned; the parity harness feeds only `layers: 1`, so the multi-layer claim is untested. The aggregate parity entry copies one count, no golden digest pins the reference, and shard keys are loop indices mislabeled as chunk ids.
- Modules/files: `spatial/parallel/kernels.ts#gridShardSum`; `spatial/parallel/shards.ts#planGridShards`; `validity/performance.ts#syntheticNightCloseInput`; `spatial/parallel/pool.ts#verifyNightCloseParity`.
- Representative findings: `sharded-parity-farmer#H1` - Multi-layer sharded parity is mathematically unsafe and untested; `sharded-parity-farmer#M2` - No golden digest pins the reference implementation; `sharded-parity-farmer#M1` - Aggregate parity entry can mislead; `sharded-parity-farmer#L3` - Shard keys are shard indices, not chunk ids.
- Fix sketch: make the shard plan layer-aligned (boundaries at multiples of `layers`, `shardTotal = min(workers, floor(cells/layers))`) or iterate complete layer groups per cell; set the harness to `layers = 3` (or 18) and assert per-count bit identity; commit a `hashF32` golden; publish `{ allBitIdentical, counts }`.
- Acceptance: positive - multi-layer sharded and reference closes are bit-identical per count and the golden fails on drift; negative - `layers: 1` still passes.
- Priority: P1 - a published parity claim is unsupported by its evidence, but the sharded path is opt-in.

### K7. LOD downgrade is unreachable and its notice is droppable (H2 L3; 5 findings across 2 audits)
- Root cause: `ensureFieldGrid` compares one field's memory estimate to `maxGridMB` (default 256 MB), which no shipped field approaches, and no config/CLI/tool exposes the cap; `GRID_LOD_DOWNGRADE` is absent from `NOTICE_TOOL_BY_CODE` so the 100-notice slice can drop it. `lodBriefingWarning` has no independent caller, the notice is not Morning-only, and `resampleFieldGridToCellM` has no caller.
- Modules/files: `spatial/parallel/lod.ts#decideLOD`, `#lodBriefingWarning`; `spatial/grid-tick.ts#ensureFieldGrid`, `#applyGridTickToState`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `spatial/layers.ts#resampleFieldGridToCellM`.
- Representative findings: `lod-delta-farmer#H1` - LOD downgrade is unreachable in shipped runs; `lod-delta-farmer#H2` - GRID_LOD_DOWNGRADE is a droppable passive notice; `lod-delta-farmer#L2` - LOD notice is not restricted to the Morning briefing; `layer-inventory-farmer#L1` - resampleFieldGridToCellM has no caller.
- Fix sketch: expose `spatial.maxGridMB` through run-config/CLI (or cap farm-wide), add a >571-acre fixture; register `GRID_LOD_DOWNGRADE: 'get_grid_status'` and prioritize it, or surface `grid.lod` as an observation field; gate emission to Morning or fix the docs.
- Acceptance: positive - a large farm crosses the cap and warns, and the warning survives a 100-notice day; negative - a small farm never downgrades.
- Priority: P1 - the documented "never silent" bounded coarsening is dead code in practice.

### K8. Zones can be marked complete without being settled (H1 M1 L3; 5 findings across 1 audit)
- Root cause: the scheduler sets the commit bit regardless of the D/E outcome and `applyZoneDECommit` can return state unchanged (immature, PHI-blocked, existing stand), yet `ZONE_COMPLETE` is emitted and the order is booked; plant validation errors are rethrown as fatal phase errors, the commit loop double-commits, and an unknown field still consumes a commit.
- Modules/files: `scheduler/index.ts`; `scheduler/zone-commit.ts#commitZone`; `crop-zone-commit.ts#applyZoneDECommit`; `tools/registry-work-order-harvest.ts`; `tools/registry-work-order-planting.ts`; `zone-fanout.ts#planPlantFanout`.
- Representative findings: `zone-observability-settlement-farmer#H1` - A zone can be marked complete and emit ZONE_COMPLETE without being settled; `zone-observability-settlement-farmer#M1` - Plant settlement rethrows validation failures as a fatal error; `zone-observability-settlement-farmer#L2` - Commit loop re-commits after applyZoneCompletion; `zone-observability-settlement-farmer#L3` - Unknown field still consumes a zone commit.
- Fix sketch: return `{ state, settled, skip }` from `applyZoneDECommit`; only commit/emit on `settled`, else emit and persist `ZONE_SETTLEMENT_SKIPPED`; convert known validation errors to skips; use `result.order`; return `committed: false` for unknown fields; do not book every zone when all fail.
- Acceptance: positive - every planted zone settles exactly once with a durable record and a blocked zone does not finish its order; negative - a normal mature zone still emits exactly one ZONE_COMPLETE.
- Priority: P1 - breaks the exactly-once contract and can abort a phase tick.

### K9. Mixed-field skip notice is ephemeral (H1; 1 finding across 1 audit)
- Root cause: the zone-fanout skip message is attached only to the tool response payload and never appended to `state.notices`; `MIXED_FIELD_USE_ZONE_TOOL` is not registered with an enabling tool, so no later observation can reconstruct which zones were skipped.
- Modules/files: `zone-fanout.ts`; `tools/registry-work-order-planting.ts`; `tools/registry-work-order-harvest.ts`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- Representative findings: `zone-observability-settlement-farmer#H2` - Mixed-field skip notice is ephemeral and can be lost.
- Fix sketch: append a `NoticeState` keyed `NOTICE-MIXED-FIELD-<orderId>` and register the code with `get_zone_detail`, or persist `zoneResults` on the work order for `get_work_order_status`.
- Acceptance: positive - skips survive context compaction and are re-readable from observation; negative - a single-use order produces no mixed-field notice.
- Priority: P1 - silent loss of booked-but-skipped zones.

### K10. Night close discards dirty bits without resetting accumulators and slices assume four phases (H1 M2 L2; 5 findings across 3 audits)
- Root cause: `entry.dirty.clearAll()` in the non-cropped Night branch runs without zeroing `runningDayQ`/weights (reset exists only inside `closeNightChunks`), so a post-harvest replant blends old samples into the new crop; per-tick GDD and nutrient slices divide by 4 while Night returns before `updateDirtyChunks`, so only 3 phases accumulate; frost stress uses field soil temperature while heat uses the cell temperature.
- Modules/files: `spatial/grid-tick.ts` (Night branch, `#closeNightChunks`, `#gddTick`, `#GRID_TICKS_PER_YEAR`, frost term); `spatial/layers.ts`.
- Representative findings: `cell-kernel-close-farmer#H2` - Non-cropped Night clears dirty bits without zeroing accumulators; `cell-kernel-close-farmer#M2` - Per-tick GDD and nutrient slices assume four accumulating ticks but only three run; `layer-inventory-farmer#M1` - gddAccum advances at 3/4 of the daily GDD slice; `cell-weather-farmer#L3` - Frost stress uses the field soil temperature, not the cell temperature.
- Fix sketch: extract `discardDirtyChunks(entry)` zeroing `runningDayQ.*`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount`; accumulate at Night or divide by 3 (`3 x 365` for demand); feed cell-adjusted temperature into the frost term; add source-level assertions that divisors match accumulating phases.
- Acceptance: positive - a harvest+replant yields the same `q_day` as a fresh stand and annual GDD matches the documented budget; negative - a continuous stand's `q_day` is unchanged.
- Priority: P1 - silently corrupts quality and cumulative biology.

### K11. Rollup cache and grid telemetry leak across worlds (M6 L5; 11 findings across 3 audits)
- Root cause: `lastGridTickStats` falls back to module-global stats and `applyGridTickToState` always writes the global; `notifyZoneCommits` invalidates every live rollup cache; the cache registry is never pruned and scopes come from process counters; Night quality writes never mark the cache dirty; the cache is telemetry-only; `resetGridTickStore` clears global stats and dispatcher status lists all scopes.
- Modules/files: `spatial/grid-tick.ts#lastGridTickStats`, `#resetGridTickStore`; `spatial/parallel/rollup-cache.ts#notifyZoneCommits`, `#liveRollupCaches`; `tools/registry/grid.ts#liveGridSummary`; `runner/session-commit.ts`; `scheduler/index.ts`.
- Representative findings: `grid-world-isolation-farmer#M1` - get_grid_status mixes sessions' tick stats; `grid-world-isolation-farmer#M2` - Zone commits invalidate every live world's cache; `rollup-cache-coherence-farmer#M1` - Night quality writes do not invalidate the rollup cache; `rollup-cache-coherence-farmer#M3` - The rollup cache is telemetry-only and field quality bypasses it.
- Fix sketch: pass `context.gridWorld` and stop writing the global when a world is supplied; scope `notifyZoneCommits` to the committing session's cache; prune dead WeakRefs and derive scope from run id/seed; bump on Night close; route field quality through `cachedFieldRollup` or document it as a diagnostic memo.
- Acceptance: positive - two concurrent sessions report only their own stats and cache versions, and a Night close bumps the cache; negative - a single session's values are unchanged.
- Priority: P2 - values stay correct; isolation and telemetry do not.

### K12. Persisted grid deltas are redundant and replay is unverified (M5 L2; 7 findings across 3 audits)
- Root cause: `persistGridSnapshots` stores the full base raster alongside dirty-chunk deltas encoded from the same record, so restore overlays identical values and the delta proves nothing; the CLI prints the resumed checksum without comparing it, missing grid rows are indistinguishable from an empty grid, session resume bypasses the delta codec, and `encodeFieldDelta` has no live caller.
- Modules/files: `persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots`, `#restoreGridSnapshotsForReplay`; `spatial/parallel/snapshot-delta.ts`; `cli/commands/replay.ts`; `runner/dispatcher.ts#createSession`; `spatial/grid-tick.ts#encodeFieldDelta`.
- Representative findings: `grid-snapshot-replay-farmer#M1` - No automated replay verdict; the resumed checksum is printed, not compared; `lod-delta-farmer#M2` - Persisted deltas are redundant over a full base snapshot; `field-delta-codec-farmer#M3` - Deltas are redundant over a full base snapshot; `field-delta-codec-farmer#M2` - Replay codec is not used on session resume.
- Fix sketch: decide the contract - persist the base only for clean chunks against the previous snapshot and reconstruct dirty chunks from deltas with a reconstructed-raster checksum, or drop the deltas and fix the comment; record and compare the stop-time checksum/stateHash and fail replay on mismatch; persist a per-snapshot marker; route resume through the shared restore helper.
- Acceptance: positive - a mid-season stop/replay asserts equal final `stateHash` and a corrupted delta fails; negative - an empty grid snapshot still reads back cleanly.
- Priority: P2 - no data loss today because the base is complete, but the guarantees are unenforced.

### K13. Delta codec header is unauthenticated and host-endian (M1 L3; 4 findings across 2 audits)
- Root cause: `encodeDelta` checksums only payload bytes; `decodeDelta` does not validate `dirtyChunks` sortedness/uniqueness/range or payload length against chunk spans; `decodeFieldDelta` ignores the inner dirty list; float views assume a little-endian host; and `get_grid_status` does not expose the codec geometry.
- Modules/files: `spatial/parallel/snapshot-delta.ts#encodeDelta`, `#decodeDelta`; `spatial/grid-tick.ts#decodeFieldDelta`; `tools/registry/grid.ts#snapshotLayers`.
- Representative findings: `lod-delta-farmer#M3` - Delta header is unauthenticated and payload length unchecked; `field-delta-codec-farmer#L1` - Delta header unauthenticated and payload length unchecked; `lod-delta-farmer#L3` - Delta bytes assume a little-endian host; `field-delta-codec-farmer#L2` - get_grid_status does not expose the codec's geometry.
- Fix sketch: checksum the canonical record (header + payload), validate chunk ids on encode and decode, assert decoded float count equals the span total, use `DataView` with explicit little-endian, and expose `cellsPerChunk`/`chunkLens`/record hash.
- Acceptance: positive - a tampered header with an intact payload fails decode and a short payload fails; negative - an untampered record decodes identically on both endians.
- Priority: P2 - the outer checksumV2 covers the persisted path; standalone helpers do not.

### K14. Spatial config flags are hashed but inert (M3 L2; 5 findings across 2 audits)
- Root cause: `gridEnabled`/`zonesEnabled` are part of canonical state and validated, yet `gridTickEnabled` ignores them, so a caller passing `gridEnabled: false` changes `stateHash` while physics and NAV stay identical; there is no CLI/tool surface to pass spatial flags at all, and the session entry path similarly changes the hash via market rhythm.
- Modules/files: `engine/state/advanced-systems-state.ts#SpatialConfig`; `run-config.ts`; `engine/state/invariants-advanced-systems.ts`; `spatial/grid-tick.ts#gridTickEnabled`; `runner/dispatcher.ts#createSession`.
- Representative findings: `standard-flag-neutrality-farmer#M1` - spatial.gridEnabled/zonesEnabled are hashed but have no physics consumer; `one-metre-grid-farmer#M2` - spatial.gridEnabled/zonesEnabled are inert; `standard-flag-neutrality-farmer#M2` - No public surface to pass spatial flags; `standard-flag-neutrality-farmer#L1` - The session entry path changes the hash with no NAV change.
- Fix sketch: gate `gridTickEnabled`/zone creation on the flags (real opt-out) or drop them from `SpatialConfig`; add an explicit run option if the comparison is wanted, else remove the persona premise; keep `marketRhythm` outside `FarmState`.
- Acceptance: positive - the flags either change physics or no longer change the hash; negative - default runs keep their current behavior.
- Priority: P2 - "different hashes with identical NAV" undermines hash-based comparisons.

### K15. Layer inventory is half inert and unobservable (H2 L1; 3 findings across 1 audit)
- Root cause: `emergence01`, `weedSeedbank01` and the six `q*` layers are written only under opt-in `enableReservedKernels`, so 8 of 18 layers never advance in a default run; no tool exposes layer or quality-channel values despite `get_grid_status` advertising cell paging; the v1 snapshot checksum omits weights, channels and `qDay`.
- Modules/files: `spatial/grid-tick.ts#applyGridTickToState`; `run-config.ts`; `tools/registry/grid.ts#getGridStatus`; `spatial/io.ts#snapshotGrid`, `#restoreGrid`.
- Representative findings: `layer-inventory-farmer#H1` - No tool exposes layer or quality-channel values, and the advertised cell paging does not exist; `layer-inventory-farmer#H2` - Eight raster layers are never advanced in a default run; `layer-inventory-farmer#L2` - Legacy v1 snapshot checksum omits weights, channels and qDay.
- Fix sketch: implement paged cell reads (cursor, limit <= 25) or correct the description; add per-field `{name, checksum, nonZeroCells, lastWritePhase}`; enable reserved kernels by default when zones exist or drop inert layers from `LAYER_NAMES`; require checksumV2 on restore.
- Acceptance: positive - an agent can see which layers are live and read bounded cells, and a v1-only record is rejected; negative - default snapshots restore bit-identically.
- Priority: P1 - the lens is unverifiable at runtime and the tool description is dishonest.

### K16. Documented helpers have no live caller (M7 L2; 9 findings across 7 audits)
- Root cause: several published seams are referenced only by tests or scripts while lat.md presents them as live: `spatialNutrientSprayThresholdTable`, `qDayForCell` (also a divergent duplicate of `closeDayCell`), `applyCropNutrientUptakeToCell`, `standardCellWeatherFor`, `verifyNightCloseParity`, `computeDirtyChunks`, `encodeFieldDelta`; `qDayForCell` also uses different sensitivity weights than the live kernel.
- Modules/files: `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable`, `#qDayForCell`, `#applyCropNutrientUptakeToCell`; `spatial/weather-field.ts#standardCellWeatherFor`; `spatial/parallel/pool.ts#verifyNightCloseParity`; `spatial/parallel/snapshot-delta.ts#computeDirtyChunks`; `spatial/grid-tick.ts#encodeFieldDelta`.
- Representative findings: `burn-threshold-farmer#M1` - spatialNutrientSprayThresholdTable has no live caller; `burn-threshold-farmer#M2` - qDayForCell is a dead duplicate of the live closeDayCell; `lod-delta-farmer#M1` - computeDirtyChunks has no live caller; `cell-kernel-close-farmer#M1` - qDayForCell is dead and diverges from the live sensitivities.
- Fix sketch: for each seam, either wire it into the live path as the single authority or delete it and update lat.md; make `closeDayCell` delegate to `qDayForCell` or remove the latter.
- Acceptance: positive - every documented helper has a live caller or is marked test-only; negative - no behavior change for live runs.
- Priority: P2 - advisory, but it inflates the apparent surface and hides real gaps.

### K17. Zone spray ignores wind drift and buffer setbacks (H1 M2; 3 findings across 2 audits)
- Root cause: `applySprayToZones` is called without `windMs`/`driftLossFactor`, so `sprayDriftTransport` is unused there; setbacks are recorded and priced but never enforced, `bufferMaskBlocked` has no live caller, and the zone kernel still spreads to every target.
- Modules/files: `crop-zone-commit.ts` (spray commit call); `spatial-nutrients-spray-health.ts#applySprayToZones`, `#sprayDriftTransport`, `#bufferMaskBlocked`; `engine/manure.ts`.
- Representative findings: `partial-coverage-application-farmer#H3` - bufferMaskBlocked has no live caller and setbacks are advisory; `partial-coverage-application-farmer#M1` - Drift and wind are not coupled to the zone spray path; `cell-weather-farmer#M2` - Spray work orders are not coupled to per-cell weather.
- Fix sketch: pass live wind into the zone spray call and log drift loss/downwind deposit; call the setback check before depositing and exclude blocked cells, deciding explicitly between hard block and recorded violation.
- Acceptance: positive - a windy day shifts/reduces the zone deposit and a buffer breach excludes blocked cells or refuses; negative - a calm, unblocked spray deposits the label rate.
- Priority: P2 - environmental pricing correctness; no crash.

### K18. Lime ignores worked fraction (M2; 2 findings across 2 audits)
- Root cause: `crop-zone-commit.ts` passes `workedFraction` into `applyLimeToZones`, whose input type has no such field, so TypeScript's spread does not excess-property-check it and a half lime pass applies the full rate.
- Modules/files: `crop-zone-commit.ts`; `spatial-nutrients-spray-health.ts#applyLimeToZones`, `#coverageCappedRate`.
- Representative findings: `burn-threshold-farmer#M4` - Partial lime passes ignore workedFraction; `partial-coverage-application-farmer#M2` - applyLimeToZones ignores workedFraction.
- Fix sketch: add `workedFraction?: number` to the input and cap with `coverageCappedRate(tonsPerAcre, workedFraction)`.
- Acceptance: positive - a half pass applies half the lime; negative - a full pass is unchanged.
- Priority: P2 - over-application of a costly input.

### K19. Empty or unsampled zones bias means toward pristine (M1 L2; 3 findings across 3 audits)
- Root cause: `qDayRollup` returns 1 for empty cell lists and `zoneMean` returns 1 for empty strips, then both field rollups weight that 1 by acres; zero-weight cells also contribute 1 to nutrient zone sums. A zero-row zone pulls the field mean upward and a never-sampled zone is priced as pristine.
- Modules/files: `spatial-nutrients-spray-health.ts#qDayRollup`; `spatial/layers.ts#zoneMean`; `spatial/grid-tick.ts#nutrientQByZone`.
- Representative findings: `zone-strip-geometry-farmer#M1` - Zero-row zones stay acres-weighted as quality 1; `zone-rollup-farmer#L1` - Empty or unsampled zones default to quality 1; `cell-kernel-close-farmer#L1` - nutrientQByZone mixes unsampled cells in as 1.
- Fix sketch: return null for no-cells/no-samples and renormalise over contributing zones (or report covered-only means alongside field means); weight nutrient means by sampled cells or report `sampledCells`.
- Acceptance: positive - an unsampled zone does not raise the field mean and a sampled zone's mean is unchanged; negative - a fully sampled field keeps its current mean.
- Priority: P3 - small at 1 m, misleading otherwise.

### K20. Observability gaps for per-cell and per-zone state (M2 L1; 3 findings across 3 audits)
- Root cause: readers expose zone-level scalars but not per-cell nutrient/spray/weather values, `get_zone_detail` returns synthetic `{cellIdx, zoneId}` rows, and per-zone observation omits crop identity, readiness and PHI.
- Modules/files: `tools/registry/observability.ts#getZoneDetail`; `tools/registry/grid.ts`; `engine/observe.ts` (zone projection).
- Representative findings: `burn-threshold-farmer#M5` - No per-cell nutrient/spray observability; `cell-weather-farmer#L2` - No per-cell weather observability; `zone-observability-settlement-farmer#M2` - Per-zone observation omits crop identity, readiness and PHI.
- Fix sketch: add bounded, paged per-cell summaries (N/P/K means, deposit, damage, burn factor; precip factor, temperature delta, hail, GDD) to `get_grid_status`/`get_zone_detail`, and add `cropId`, `standStatus`, `harvestReady`, `phiUntilDay` and a `committed`/`settled` marker to the zone observation projection.
- Acceptance: positive - an agent can diagnose a burn or a stale zone from tools alone; negative - existing payloads stay bounded and paged.
- Priority: P3 - quality of life; no physics.

## Cross-cutting root causes
- Zone commit vs grid raster split - K1, K2, K10, K19: `writeZonePlots`/zone state and the cell rasters are two unsynchronised models with no resync on commit.
- Coverage mask reduced to a scalar - K3, K4: the raster mask is built at `advanceWorkOrder` but never consumed downstream.
- Disagreeing zone-to-cell partitions - K3, K5, K19: rows vs columns vs footprint denominators for the same zones.
- Module-global telemetry and caches - K11: `lastStats`, the rollup-cache registry and process-ordered scopes.
- Redundant base+delta persistence with uneven authentication - K11, K12, K13, K15: snapshot layers stored multiple ways, v1 checksum incomplete.
- Documented-but-unwired seams - K7, K14, K16: lat.md and tool descriptions claim behavior no shipped path reaches.

## Backlog overlap hints
- crop-completion / scoring - K2, K8, K11 (zoned settlement, NAV, quality factor).
- observe - K11, K15, K20 (grid status, per-cell observability, cache telemetry).
- weather - K1, K10, K17 (cell weather, frost, drift, spray coupling).
- agronomy / manure-management / pests - K1, K3, K17, K18 (nutrient rasters, coverage, setbacks, lime).
- machinery - K3, K4 (work orders and coverage masks).
- field-history - K5 (zone geometry authority).

## Context notes
- All 16 audits are source-only: runtime was not re-probed per `_rerun/RULES.md`, so every finding is a static-reading claim, not a reproduced runtime failure.
- Richest audits: burn-threshold (9 findings), partial-coverage-application (9), lod-delta (8), zone-observability-settlement and cell-kernel-close (7 each).
- `findings_index.jsonl` counts "Premise correction" and "Confirmed working" sections as Low entries for zone-rollup, standard-flag-neutrality and grid-snapshot-replay, so its totals (98) overstate real findings (95).
- Premise corrections: cell-weather says `cellWeatherInputs` is wired (the "intentionally unwired" premise is false); zone-rollup says both rollups are acre-weighted (the arithmetic-mean suspicion is false); standard-flag-neutrality says `STANDARD_SPATIAL`/`REALISM_SPATIAL`/`parseRulesetId` do not exist.
- sharded-parity L2 notes that `benchNightClose` does not exist; the reference is `runPerformanceProfile`'s `grid_night_close` case.
- grid-snapshot-replay confirms checksum verification, ordered reads, tamper rejection and delta overlay; its findings are about missing verdicts/markers, not broken restore.
- grid-world-isolation confirms per-world store, cache, key scoping and deep-cloned rollback PASS; only telemetry/invalidation leaks remain.
- Owner decisions needed: hard block vs recorded violation for setbacks (K17); per-cell vs capped-uniform coverage semantics (K3); whether the rollup cache is a settlement seam or a diagnostic memo (K11); whether reserved layers stay in `LAYER_NAMES` (K15).
