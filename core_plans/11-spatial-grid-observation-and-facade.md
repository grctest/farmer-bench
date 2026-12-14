# Core plan 11 - Spatial grid, observation and facade

> **Bundle:** digests C23 (16 spatial audits) and C24 (13 observability audits) - 29 audits.
> **Evidence:** 200 findings - C0 H23 M83 L85 I9. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/08-observation-and-facade.md`, plans 04 (crops/zoned parity), 15 (operations clock).
> **CORE_BACKLOG modules in scope:** observe, facade, crop-completion, scoring, weather, agronomy, machinery, field-history, pests, livestock-husbandry, labour-system, compliance-system, flower-enterprise.

## 1. Why this bundle

Spatial and observation are the two "can the agent see and affect the world" layers.
The spatial audits show the raster model and the zone-commit model are **two
unsynchronised worlds**: zone fertilizer/spray never reaches the rasters, the
coverage mask is reduced to a scalar before application, and closed cell quality is
never priced at zoned settlement. The observation audits show the same disease one
level up: the prompt, `get_observation` and delta mode build the same view from
different inputs, and alerts/notices have no shared severity taxonomy. The two
belong together because zoned settlement is where observation and physics meet.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Spatial | 16 | H17 M39 L39 | burn-threshold (9), partial-coverage (9), lod-delta (8) |
| Observability | 13 | H6 M44 L46 I9 | zone-observability (20, 3H), observation-surface (15, 2H), fidelity-level (9) |

## 3. Shared root causes

1. **Zone commit vs grid raster split** - two models with no resync on commit.
2. **Coverage mask reduced to a scalar** before application.
3. **Disagreeing zone-to-cell partitions** - rows vs columns vs footprint denominators.
4. **Divergent observation construction paths** - prompt vs tool vs delta.
5. **No shared severity/criticality taxonomy** for alerts and notices.
6. **Enabling-tool references are not one validated pipeline.**
7. **List invariants absent** - no dedupe, cap or count reconciliation.
8. **Module-global telemetry and caches.**

## 4. Work packages

### WP-G01 Zone commits must reach the grid rasters (P0)
- **Problem:** `writeZonePlots` writes only `field.zoneSoils` and `zone.sprayDamage`; N/P/K rasters are seeded once from `field.soil` and thereafter only debited by uptake, while `layers.sprayDeposit` is read only from its prior value - so burn factors, phytotoxicity damage and drift retention have no live input.
- **Evidence:** `burn-threshold-farmer#H1`, `#H2`, `partial-coverage-application-farmer#H2`, `cell-weather-farmer#M1`.
- **Files:** `spatial/grid-tick.ts#allocSoilsForField`, `#allocFieldGrid`, `#updateDirtyChunks`, `crop-zone-commit.ts#writeZonePlots`, `spatial-nutrients-spray-health.ts#applyFertilizerToZones`, `#applySprayToZones`.
- **Change:** Emit a per-zone soil/deposit delta from `writeZonePlots` (or `applyZoneDECommit`) and apply it to the N/P/K, pH/OM and `sprayDeposit` cells of the zone's strips on dirty chunks; let `sprayDepositCell` accrue `damage01` from applied rate vs label.
- **Acceptance:** a half-field 2x fertilizer pass burns the worked strip and not the untouched strip, and a windy spray lowers downwind deposit; an untreated control keeps deposit/damage at zero and `q_day` unchanged.

### WP-G02 Closed cell quality must price at zoned settlement (P0)
- **Problem:** `closeNightChunks` writes `qDay` and `state.gridQuality`, but `gridQualityFactorFor` is called only from whole-field completion, harvest and explain paths. Realism fields are always zoned and settle through `applyZoneDECommit` → `settleZonedHarvest` → `harvestZone`, which never reads grid quality; the zone spray scalar rollup is reader-only.
- **Evidence:** `cell-kernel-close-farmer#H1`, `rollup-cache-coherence-farmer#H1`, `zone-rollup-farmer#M3`, `#L2`.
- **Files:** `spatial/grid-tick.ts#closeNightChunks`, `#gridQualityFactorFor`, `crop-zone-commit.ts#applyZoneDECommit`, `field-zones.ts#rollupZoneScalars`, `realism/zone-nav.ts#zoneCropValues`.
- **Change:** Apply `gridQualityFactorFor(state, field.id, zoneId)` per zone in `settleZonedHarvest` before grading and publish it in the zone explain block; price `sprayDamage` at harvest or label it observability-only; warn when a live zone stand has no valuation.
- **Acceptance:** a closed-cell quality drop lowers the zone lot grade/yield and NAV and is explained; an unstressed zone settles at factor 1 with unchanged lots.

### WP-G03 Apply the coverage mask, not its scalar (P0)
- **Problem:** `advanceWorkOrder` builds a raster coverage mask, but `zoneWorkedFraction` reduces it to `zoneProgress/100` and the appliers consume only that scalar through `coverageCappedRate` - a 2x half pass becomes a 1x whole-zone pass, so local over-rate can never occur. Zone means are footprint-based (diluting worked cells with neutral unworked ones), and dirty-chunk lists are opt-in.
- **Evidence:** `partial-coverage-application-farmer#H1`, `#M3`, `burn-threshold-farmer#L1`, `#L2`.
- **Files:** `scheduler/work-orders.ts#advanceWorkOrder`, `crop-zone-commit.ts#zoneWorkedFraction`, `spatial-nutrients-spray-health.ts#coverageCappedRate`, `#applyFertilizerToZones`, `#applySprayToZones`, `#applyManureToZones`, `#qDayRollup`.
- **Change:** Pass the raster mask (or per-zone worked-cell lists) into the appliers and apply the full rate only to worked cells; keep `coverageCappedRate` as a documented anti-over-concentration guard; derive the fraction from `doneAcres/order.acres` when per-zone progress is absent; persist `dirtyChunks` by default.
- **Acceptance:** a 2x half pass doubles deposit only in worked cells and worked-only means exclude unworked cells; a full pass applies exactly the label rate everywhere.

### WP-G04 Zone completion exactly-once (P1)
- **Problem:** The scheduler sets the commit bit regardless of the D/E outcome and `applyZoneDECommit` can return state unchanged (immature, PHI-blocked, existing stand), yet `ZONE_COMPLETE` is emitted and the order booked; plant validation errors are rethrown as fatal phase errors; the commit loop double-commits; an unknown field still consumes a commit. The zone-fanout skip message is attached only to the tool response and never persisted, so it is lost after context compaction.
- **Evidence:** `zone-observability-settlement-farmer#H1`, `#H2`, `#M1`, `#L2`, `#L3`.
- **Files:** `scheduler/index.ts`, `scheduler/zone-commit.ts#commitZone`, `crop-zone-commit.ts#applyZoneDECommit`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`, `zone-fanout.ts#planPlantFanout`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- **Change:** Return `{state, settled, skip}` and only commit/emit on `settled`, otherwise persist `ZONE_SETTLEMENT_SKIPPED`; convert known validation errors to skips; use `result.order`; return `committed: false` for unknown fields; do not book every zone when all fail; append a keyed `NoticeState` for mixed-field skips and register the code with `get_zone_detail`.
- **Acceptance:** every planted zone settles exactly once with a durable record and a blocked zone does not finish its order; a normal mature zone emits exactly one `ZONE_COMPLETE`; skips survive context compaction and are re-readable.

### WP-G05 One zone-to-cell geometry authority (P1)
- **Problem:** `zoneStripsForField` apportions rows into full-width bands while `coverageColumnSlices` gives each zone a column range - both live - so a 70/30 field attributes quality top/bottom while the work happens left/right; nothing hashes the mapping; a float floor can leave a phantom headland row. The 1 m mask cap (100,000 cells) falls back to permille bands above ~24.7 acres, is checked against a synthetic square grid, polygon masking is opt-in with no default producer, and the fallback notice is thin. Lime ignores `workedFraction`.
- **Evidence:** `zone-strip-geometry-farmer#H1`, `#L1`, `#L2`, `one-metre-grid-farmer#H1`, `#M1`, `#L2`, `partial-coverage-application-farmer#L1`, `burn-threshold-farmer#M4`, `partial-coverage-application-farmer#M2`.
- **Files:** `spatial/grid-tick.ts#zoneStripsForField`, `scheduler/work-orders.ts#coverageColumnSlices`, `#zoneStepPolygon`, `#rasterizeOrderCoverage`, `#coverageGridForOrder`, `#MAX_COVERAGE_COLS`, `#permilleBandsForProgress`, `spatial/grid.ts#hashCells`, `spatial-nutrients-spray-health.ts#applyLimeToZones`.
- **Change:** Pick one authority (columns, matching `stripWidthM` and coverage physics); add an invariant asserting both partitions produce identical zone-to-cell sets; add a zone cell-index digest to `GridFieldStats`/`get_grid_status`; epsilon-round `usableRows`; replace the mask cap with a sparse run representation or make it field-geometry-aware; pass field dimensions on the live path; enable polygon coverage when a polygon exists; report fallback details; add `workedFraction` to lime.
- **Acceptance:** both partitions produce equal zone cell sets for a 70/30 field and the digest changes when geometry changes; a 40-acre field at 1 m keeps a true cell mask; a half lime pass applies half the lime.

### WP-G06 Night-close accumulation integrity (P1)
- **Problem:** The non-cropped Night branch calls `entry.dirty.clearAll()` without zeroing `runningDayQ`/weights (reset exists only inside `closeNightChunks`), so a post-harvest replant blends old samples into the new crop; per-tick GDD/nutrient slices divide by 4 while Night returns before `updateDirtyChunks`, so only 3 phases accumulate; frost stress uses field soil temperature while heat uses cell temperature.
- **Evidence:** `cell-kernel-close-farmer#H2`, `#M2`, `layer-inventory-farmer#M1`, `cell-weather-farmer#L3`.
- **Files:** `spatial/grid-tick.ts` Night branch, `#closeNightChunks`, `#gddTick`, `#GRID_TICKS_PER_YEAR`, frost term, `spatial/layers.ts`.
- **Change:** Extract `discardDirtyChunks(entry)` zeroing `runningDayQ.*`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted`, `thermalCount`; accumulate at Night or divide by 3; feed cell-adjusted temperature into frost; assert divisors match accumulating phases.
- **Acceptance:** a harvest+replant yields the same `q_day` as a fresh stand and annual GDD matches the documented budget; a continuous stand's `q_day` is unchanged.

### WP-G07 Sharded Night-close parity evidence (P1)
- **Problem:** `gridShardSum` strides by `layers` from each shard's `startCell` but `planGridShards` splits contiguous cells evenly, so starts are not layer-aligned; the parity harness feeds only `layers: 1`; the aggregate entry copies one count; no golden digest pins the reference; shard keys are loop indices.
- **Evidence:** `sharded-parity-farmer#H1`, `#M1`, `#M2`, `#L3`.
- **Files:** `spatial/parallel/kernels.ts#gridShardSum`, `spatial/parallel/shards.ts#planGridShards`, `validity/performance.ts#syntheticNightCloseInput`, `spatial/parallel/pool.ts#verifyNightCloseParity`.
- **Change:** Make the shard plan layer-aligned (boundaries at multiples of `layers`, `shardTotal = min(workers, floor(cells/layers))`) or iterate complete layer groups; set the harness to `layers = 3` (or 18) and assert per-count bit identity; commit a `hashF32` golden; publish `{allBitIdentical, counts}`.
- **Acceptance:** multi-layer sharded and reference closes are bit-identical per count and the golden fails on drift; `layers: 1` still passes.

### WP-G08 LOD, layer inventory and delta persistence (P1/P2)
- **Problem:** LOD downgrade is unreachable (`maxGridMB` default 256 MB is never approached and no surface exposes it) and `GRID_LOD_DOWNGRADE` is a droppable notice; 8 of 18 raster layers never advance in a default run and no tool exposes layer/quality-channel values despite advertised cell paging; persisted grid deltas are redundant over the full base snapshot, replay has no verdict (the checksum is printed, not compared), missing rows look like an empty grid, and the delta header is unauthenticated and host-endian.
- **Evidence:** `lod-delta-farmer#H1`, `#H2`, `#L2`, `#M1`, `#M2`, `#M3`, `#L3`, `layer-inventory-farmer#H1`, `#H2`, `#L2`, `field-delta-codec-farmer#M2`, `#M3`, `#L1`, `#L2`, `grid-snapshot-replay-farmer#M1`.
- **Files:** `spatial/parallel/lod.ts#decideLOD`, `#lodBriefingWarning`, `spatial/grid-tick.ts#ensureFieldGrid`, `#applyGridTickToState`, `#encodeFieldDelta`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`, `spatial/layers.ts#resampleFieldGridToCellM`, `persistence/grid-snapshots.ts#persistGridSnapshots`, `#readLatestGridSnapshots`, `#restoreGridSnapshotsForReplay`, `spatial/parallel/snapshot-delta.ts#encodeDelta`, `#decodeDelta`, `#computeDirtyChunks`, `cli/commands/replay.ts`, `runner/dispatcher.ts#createSession`, `tools/registry/grid.ts#getGridStatus`.
- **Change:** Expose `spatial.maxGridMB` (or cap farm-wide) and add a >571-acre fixture; register the LOD notice; implement paged cell reads or correct the description; add per-field layer metadata; enable reserved kernels when zones exist or drop inert layers; decide the delta contract (base-only for clean chunks, reconstruct dirty from deltas with checksum) or drop deltas; record and compare the stop-time checksum and fail replay on mismatch; checksum the canonical record, validate chunk ids and payload length, use explicit little-endian views, expose codec geometry.
- **Acceptance:** a large farm crosses the cap and warns, and the warning survives a 100-notice day; an agent can see which layers are live and read bounded cells; a mid-season stop/replay asserts equal final `stateHash` and a corrupted delta fails; a tampered header with an intact payload fails decode.

### WP-G09 Zone spray drift and setbacks (P2)
- **Problem:** `applySprayToZones` is called without `windMs`/`driftLossFactor`, so `sprayDriftTransport` is unused there; setbacks are recorded and priced but never enforced, `bufferMaskBlocked` has no live caller, and the zone kernel still spreads to every target.
- **Evidence:** `partial-coverage-application-farmer#H3`, `#M1`, `cell-weather-farmer#M2`.
- **Files:** `crop-zone-commit.ts` spray commit call, `spatial-nutrients-spray-health.ts#applySprayToZones`, `#sprayDriftTransport`, `#bufferMaskBlocked`, `engine/manure.ts`.
- **Change:** Pass live wind into the zone spray call and log drift loss/downwind deposit; call the setback check before depositing and exclude blocked cells (decide hard block vs recorded violation).
- **Acceptance:** a windy day shifts/reduces the zone deposit and a buffer breach excludes blocked cells or refuses; a calm unblocked spray deposits the label rate.

### WP-G10 Grid world isolation and rollup telemetry (P2)
- **Problem:** `lastGridTickStats` falls back to module-global stats and `applyGridTickToState` always writes the global; `notifyZoneCommits` invalidates every live rollup cache; the cache registry is never pruned and scopes come from process counters; Night quality writes never mark the cache dirty; the cache is telemetry-only.
- **Evidence:** `grid-world-isolation-farmer#M1`, `#M2`, `rollup-cache-coherence-farmer#M1`, `#M3`.
- **Files:** `spatial/grid-tick.ts#lastGridTickStats`, `#resetGridTickStore`, `spatial/parallel/rollup-cache.ts#notifyZoneCommits`, `#liveRollupCaches`, `tools/registry/grid.ts#liveGridSummary`, `runner/session-commit.ts`, `scheduler/index.ts`.
- **Change:** Pass `context.gridWorld` and stop writing the global when a world is supplied; scope `notifyZoneCommits` to the committing session; prune dead WeakRefs and derive scope from run id/seed; bump on Night close; route field quality through `cachedFieldRollup` or document it as a diagnostic memo.
- **Acceptance:** two concurrent sessions report only their own stats and cache versions and a Night close bumps the cache; a single session's values are unchanged.

### WP-G11 Spatial flags must change physics or the hash (P2)
- **Problem:** `gridEnabled`/`zonesEnabled` are part of canonical state and validated, yet `gridTickEnabled` ignores them, so `gridEnabled: false` changes `stateHash` while physics and NAV stay identical; there is no CLI/tool surface to pass spatial flags; the session entry path changes the hash via market rhythm.
- **Evidence:** `standard-flag-neutrality-farmer#M1`, `#M2`, `#L1`, `one-metre-grid-farmer#M2`.
- **Files:** `engine/state/advanced-systems-state.ts#SpatialConfig`, `run-config.ts`, `engine/state/invariants-advanced-systems.ts`, `spatial/grid-tick.ts#gridTickEnabled`, `runner/dispatcher.ts#createSession`.
- **Change:** Gate `gridTickEnabled`/zone creation on the flags (real opt-out) or drop them from `SpatialConfig`; add an explicit run option if the comparison is wanted; keep `marketRhythm` outside `FarmState`.
- **Acceptance:** the flags either change physics or no longer change the hash; default runs keep their current behaviour.

### WP-G12 Per-cell and per-zone observability (P3)
- **Problem:** Readers expose zone-level scalars but not per-cell nutrient/spray/weather values; `get_zone_detail` returns synthetic rows; per-zone observation omits crop identity, readiness and PHI.
- **Evidence:** `burn-threshold-farmer#M5`, `cell-weather-farmer#L2`, `zone-observability-settlement-farmer#M2`.
- **Files:** `tools/registry/observability.ts#getZoneDetail`, `tools/registry/grid.ts`, `engine/observe.ts` zone projection.
- **Change:** Add bounded, paged per-cell summaries and add `cropId`, `standStatus`, `harvestReady`, `phiUntilDay` and a `committed`/`settled` marker to the zone projection.
- **Acceptance:** an agent can diagnose a burn or a stale zone from tools alone; existing payloads stay bounded and paged.

### WP-O01 One projection for prompt and tools (P0)
- **Problem:** `buildDayPrompt` calls `cachedObservation` without the run seed, so the inline observation uses neutral weather defaults, disarms heat-dome/forecast/herd-THI projections and lets seed-dependent alerts fall back to `'farmbench'` - the same state read through `get_observation` differs. Separately the observation cache key omits `phase`/`promptFingerprint` and the prompt body cache keys on lengths without `rounds`, and the final floor cut is unreported.
- **Evidence:** `observation-surface-farmer#F-01`, `#F-06`, `#F-07`, `cross-domain-alert-farmer#A-04`, `prompt-budget-truncation#PB-02`, `#PB-05`.
- **Files:** `providers/prompt.ts#buildDayPrompt`, `#truncatePromptToFloor`, `engine/observe.ts#cachedObservation`, `#observationCacheKey`, `engine/observe-views.ts#buildObservationContext`, `engine/weather.ts#weatherForStateRead`.
- **Change:** Add `seed` to `PromptBuildOptions` and pass `session.run.seed` (or build the observation once per phase and share it); include `phase`, `promptFingerprint`, `rounds` and `navCents` in cache keys (or key on `canonicalHash`); push a `floor-truncation` entry with retained/dropped ids; sort `publishedDeadlines` after concatenation.
- **Acceptance:** prompt and `get_observation` produce identical weather/forecast/seed-derived alerts for the same state; two transcripts differing only in phase do not share a view; the window distinguishes step reduction from hard cut; the forced deadline is always in the floor payload.

### WP-O02 Zone alert lifecycle and wake policy (P0)
- **Problem:** `buildZoneAlerts` treats any defined `withdrawalUntilDay` as active regardless of the clock, never clears the stamp, and derives pen health only from cohort rows; `ZONE_COMPLETE` re-fires for terminal orders; the withdrawal alert is critical and wake-worthy forever, so multi-day sleeps always wake and `quietDayHint` can never fire. Wake/quiet consult only zone alerts, ignoring critical cash-flow, disease, fire/weather and incident alerts, and are evaluated only at day boundaries.
- **Evidence:** `zone-observability-farmer#ZO-02`, `#ZO-03`, `#ZO-09`, `phase-wake-farmer#P-01`..`#P-05`.
- **Files:** `engine/zone-observability.ts#buildZoneAlerts`, `realism/zone-observation.ts#isWakeWorthy`, `#quietDayHint`, `engine/livestock-cohorts.ts#checkAnimalSaleAllowed`, `engine/food-safety.ts#herdWithdrawalActive`, `observe-views.ts#herdWithdrawalClocks`, `runner/phase-controller.ts#criticalAlertIds`, `runner/phase-advance.ts#advanceSleepDays`.
- **Change:** Compute `untilTick` from year/day and emit only while `clock.ticks < untilTick`; replace the legacy branch with `herdWithdrawalActive`; skip terminal orders or emit once per `order:zone`; fold individual health into pen health; feed the merged severity-ranked alert list into wake/quiet; pass already-computed alerts into the reason builder.
- **Acceptance:** the withdrawal alert disappears after the expiry tick and a quiet day is possible while an active withdrawal still blocks sleep; a completed zoned order stops alerting; a critical cash-flow wall wakes a multi-day sleep; "Quiet day" is not shown while a critical non-zone alert is active.

### WP-O03 `get_zone_detail` must use the real zone mapping (P0)
- **Problem:** `getZoneDetail` fabricates `cells` as every field cell tagged with the requested `zoneId` instead of the engine's strip mapping, so zone A and B return overlapping ownership; it also allocates the full field array to return 25 rows. The payload also drops structured cause-chain/zone ids into message text, reports field stand instead of zone stand/`zoneSoils`, accepts an arbitrary alert `type`, and mis-parses the canonical lot id.
- **Evidence:** `zone-observability-farmer#ZO-01`, `#ZO-10`, `#ZO-12`, `#ZO-14`, `#ZO-16`, `#ZO-18`.
- **Files:** `tools/registry/observability.ts#getZoneDetail`, `#getFieldStatus`, `#getNavBreakdown`, `engine/spatial/grid-tick.ts#zoneStripsForField`, `engine/zone-observability.ts#lotZoneIdFromId`, `#zoneGrowingLines`, `tools/registry/grid.ts#getGridStatus`, `realism/zone-observation.ts#zoneBriefingAlerts`.
- **Change:** Page from `zoneStripsForField(field, acres, zones)[zoneId]` and enumerate only that zone's cells with a stable index; return `cells: null` plus metadata when no grid world exists; populate `AlertObservation.data`; report zone stand and `zoneSoils`; validate `type`; parse `Z-\d+`; pass `context.gridWorld`; give per-section cursors to `get_nav_breakdown`; value direct zones directly then apportion the remainder.
- **Acceptance:** walking zone A then B partitions the field with no overlap; two zones with different stands report different stages; a typo type is rejected; telemetry matches the session world; walking lots to the end returns every lot regardless of zone count.

### WP-O04 Delta mode as a real contract (P0)
- **Problem:** Delta mode has no `inputSchema`/fallback entry, carries only a subset of top-level slices (no readiness, pendingInputs, cashFlow, opportunities, domains), early-returns on year/day only, reconciles notice counts against a capped list without a dropped delta, and is computed after fidelity projection so noise appears as changes; record equality uses `JSON.stringify`.
- **Evidence:** `observation-surface-farmer#F-02`, `observation-delta-integrity#OD-01`..`#OD-03`.
- **Files:** `engine/observe.ts#observationDelta`, `runner/dispatcher-transcript.ts#observationWithSessionContext`, `runner/observability.ts#applyAgentObservability`, `tools/registry/observe.ts#getObservation`.
- **Change:** Declare `mode` and `includeProvenanceGapReport` in an input schema plus fallback; include the missing slices or return full on a phase change; always publish `noticesDropped` and reconcile counts; diff a raw baseline then project; use canonical deep equality.
- **Acceptance:** a delta on unchanged state under noisy/missing has no changes; a notice beyond the cap changes count and dropped consistently; crossing a phase returns every actionable slice.

### WP-O05 Notice and alert severity, dedupe and cap (P1)
- **Problem:** Notices carry no severity; the cap protects an unbounded pond-only priority set with fragile slice arithmetic; merged synthetic notices are not deduplicated; `actionableNotices` is a pre-cap count; the prompt then re-slices to the last 25 ids, replacing actionable-first with lexicographic order. The alert merge concatenates feeds with no id set, no registered-tool validation and no cap; severity cannot carry `critical` (zone criticals are downgraded to `high`).
- **Evidence:** `notice-cap#N-01`, `#N-02`, `#N-03`, `#N-07`, `prompt-budget-truncation#PB-01`, `cross-domain-alert-farmer#A-01`..`#A-03`.
- **Files:** `engine/observe-views.ts#buildObservationTail`, `providers/prompt.ts#buildDayPrompt`, `#selectPromptAlerts`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts#alertPriority`, `state/record-state.ts#NoticeState`.
- **Change:** Add a severity/critical field at emission and include it in `NoticeObservation`; bound per-class priority; dedupe by id; report visible vs total; do not re-slice at the prompt (or keep engine order and mark the second-stage drop); merge alerts through a `Map<id, AlertObservation>` with deterministic tie-break; validate every enabling tool after all feeds are appended; widen severity to `critical`; cap with a dropped-count disclosure.
- **Acceptance:** a busy day keeps every actionable notice within the 25-item trim and >100 pond notices plus one withdrawal still keeps the withdrawal; alert ids are unique; a zone critical outranks a high; every enabling tool resolves; a burst is capped with a disclosed count.

### WP-O06 Fidelity-level projection policy (P1)
- **Problem:** `applyAgentObservability` deletes records without adjusting sibling totals/cursors, applies noisy magnitudes relatively for keys that are additive elsewhere, filters delayed only exact current-day records, empties all postings/events while leaving `noticeCount` stale, and never clamps; the same level has different key sets on observation vs read paths.
- **Evidence:** `fidelity-level-farmer#FL-01`..`#FL-04`.
- **Files:** `runner/observability.ts#applyAgentObservability`, `runner/dispatcher-transcript.ts#observationWithSessionContext`.
- **Change:** Rewrite sibling totals/cursors after filtering; tag each noisy key relative vs absolute and clamp; compute absolute days and recurse fully; filter postings/events by day and recompute counts; share one per-level policy table.
- **Acceptance:** `alerts.length + omittedCount === total`; health stays 0..100; a tomorrow-dated record is hidden while yesterday's stays; a no-op projection is byte-identical.

### WP-O07 Payable wall and deadline projections (P1)
- **Problem:** `upcomingObligationItems` rejects ordinals before today, so overdue term loans, payroll, property tax and mandatory failure disappear; `overdueCents` sums only survivors (structurally zero) and `cashFlow.critical` ignores overdue amounts. `ObligationState` stores only `dueDay`, so the deadline view pins the current year while the upcoming view rolls into next year - one record is both overdue and upcoming; the near-term merge has no lower bound or cap; the 60-day report is computed then discarded; paid lease rent keeps its deadline. Actionable rows lack enabling tools and the obligation hint is not ok-gated.
- **Evidence:** `deadline-horizon-farmer#D-01`..`#D-04`, `#D-06`, `#D-07`, `observation-surface-farmer#F-03`, `#F-09`, `#F-14`, `#F-15`.
- **Files:** `engine/obligations-night.ts#upcomingObligationItems`, `engine/observe-views.ts`, `tools/registry/finance.ts`, `engine/observe-alerts.ts#obligationDeadline`, `#namedDeadlines`, `state/finance-state.ts#ObligationState`, `engine/enabling-tool-integrity.ts`.
- **Change:** Include overdue rows regardless of horizon; compute `overdueCents` from the full set and count it in `critical`; persist an explicit year or share one rollover helper; apply a bounded negative window and cap with disclosure; merge the 60-day rows with tools; filter settled installments; attach a validated enabling tool to every actionable row and gate hints on `ok === true`.
- **Acceptance:** an overdue loan raises `overdueCents` and the critical cash-flow alert; one record has one due date in both projections across year end; a paid installment clears; the merged list is bounded; every actionable row names a registered tool.

### WP-O08 Structural tool-result truncation envelope (P1)
- **Problem:** Bounding runs `canonicalHash` on a JSON-legal payload that canonicalization rejects (can throw and fail the tool call), copies an unbounded critical slice assembled from fat records, retains only high/critical alerts, under-counts objects with `toJSON`, and discards the pre-truncation payload so the digest cannot be verified; the critical preview is char-sliced and `transcript.json` has readers but no writer.
- **Evidence:** `tool-result-truncation-auditability-farmer#TR-01`, `#TR-02`, `prompt-budget-truncation#PB-03`, `#PB-04`.
- **Files:** `runner/dispatcher-transcript.ts#boundToolResultData`, `#decisionCriticalPreview`, `core/canonical.ts#canonicalHash`, `runner/limits.ts`, `cli/commands/timeline.ts`.
- **Change:** Hash a JSON-safe projection inside try/catch; budget the critical slice structurally and keep the first deadline/critical alert; retain deadline-bearing alerts at any severity; charge `toJSON` output; persist the digest input (or document replay); write `transcript.json` or drop the readers.
- **Acceptance:** an oversized payload containing `NaN`/`undefined` returns an envelope that is under the cap and parses; an auditor can verify a digest offline.

### WP-O09 Readiness ids, care-task idempotency and paging (P1)
- **Problem:** `careStatus` emits `*_due`/`*_empty` reason ids while `CARE_TASKS` accepts `pen_cleaning`/`feed`/`water`; the tool description omits five accepted tasks and docs count 15 vs 16; `husbandry_task` pays supply cost and wage before `recordCareTask`, which silently no-ops on a duplicate same-phase call; `due` collapses all reasons to one day; blocked-capability alternatives are never populated; tail views are computed but never observed. Paged tools sanitize instead of validating and disagree on caps (`get_herd_status` defaults to 50 then rejects >25; movements clamp to 200).
- **Evidence:** `readiness-blind-spot-farmer#R-01`, `#R-02`, `#R-04`, `#R-05`, `#R-07`, `observation-surface-farmer#F-05`, `#F-11`..`#F-13`, `zone-observability-farmer#ZO-06`, `#ZO-11`.
- **Files:** `engine/care.ts#careStatus`, `#CARE_TASKS`, `#recordCareTask`, `tools/registry/animal-care.ts#husbandryTask`, `engine/observe.ts#HerdCareObservation`, `engine/observe-views.ts#buildObservationTail`, `engine/zone-observability.ts#paginate`, `tools/registry/foundation.ts#herdStatus`, `engine/livestock-movements.ts#movementPage`.
- **Change:** Emit care-task ids (or publish `reasonTask`); generate the description from `CARE_TASKS`; check the claim before paying and return structured `ALREADY_DONE`; project a per-reason `{reason, dueDay, task}` list plus `last*Days`; populate alternatives; add or delete the tail views; validate cursor/limit in every paged handler and default to `OBS_PAGE_MAX`.
- **Acceptance:** passing a readiness reason as `task` validates and the description lists every task; a second same-phase call charges nothing and returns an error code; a blocked chore names a usable alternative; `{detail:'individual'}` returns 25 head; `cursor:-1` returns `VALIDATION_ERROR`.

### WP-O10 Opportunity selection (P2)
- **Problem:** The top-eight slice is relevance-sorted with a hoisted reserved lever and no rotation guarantee or test; zero-relevance levers fill slots; levers with unvalidated tools are silently dropped; `domains` is a closed legacy list that does not drive relevance.
- **Evidence:** `opportunity-rotation-farmer#O-01`, `#O-03`, `#O-05`, `observation-surface-farmer#F-04`.
- **Files:** `engine/observe.ts#selectObservedOpportunities`, `engine/profit-opportunities.ts#visibleProfitOpportunities`, `engine/active-domains.ts#activeDomains`.
- **Change:** Add a rotation test or least-recently-shown tie-break; keep global relevance order with the reserved slot as fallback; filter zero relevance; keep a fallback tool or emit a notice; derive domains from live seams.
- **Acceptance:** a newly active domain's lever enters the eight over a season; a bad tool does not make a lever vanish silently; `domains` matches the live slices.

### WP-O11 NAV breakdown pagination (P2)
- **Problem:** `get_nav_breakdown` paginates zones, lots and heads with one cursor/limit despite different totals; `zoneGrowingLines` apportions the whole field by acres when only some zones carry direct stands.
- **Evidence:** `zone-observability-farmer#ZO-08`, `#ZO-18`.
- **Files:** `tools/registry/observability.ts#getNavBreakdown`, `engine/zone-observability.ts#zoneGrowingLines`, `engine/scoring.ts#computeDetailedNav`.
- **Change:** Accept per-section cursors or return one `nextCursor` only when all requested sections are exhausted, with per-section `hasMore`; value direct zones directly then apportion the remainder.
- **Acceptance:** walking lots to the end returns every lot regardless of zone count; a half-direct field reports the direct zone's own value.

### WP-O12 Expiry and staleness semantics (P2)
- **Problem:** Imagery expiry treats an expired order as `low` and a fresh one as `medium`, counts both as stale, and legacy orders without a stored year wrap early; expired sensors are described as tightening reads; imagery orders are capped at 12 append-only with no eviction; applying a prescription twice charges twice with no applied marker.
- **Evidence:** `stale-observation-farmer#SO-01`..`#SO-03`, `zone-observability-farmer#ZO-07`.
- **Files:** `engine/imagery.ts#imageryAlerts`, `#imageryExpiry`, `#applyImageryPrescription`, `engine/zone-observability.ts#sensorScopeNote`, `engine/info-sensors.ts#sensorNoiseMultiplier`.
- **Change:** Evict expired orders before the cap check; severity `days < 0 ? 'high' : 'medium'` with split `expired`/`expiringSoon`; recompute legacy expiry from the order date; pass `activeSensors`; record applied order ids.
- **Acceptance:** an expired order outranks an expiring one; the 13th order succeeds after pruning; after sensor expiry the note says full noise applies; a second apply does not charge.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Grid physics | WP-G01, WP-G02, WP-G03 | P0s in the same kernel |
| B - Grid lifecycle | WP-G04, WP-G05, WP-G06, WP-G07 | Geometry/close/shard |
| C - Grid evidence | WP-G08, WP-G10, WP-G11, WP-G12, WP-G09 | LOD/persistence/telemetry |
| D - Observation core | WP-O01, WP-O03, WP-O04 | P0s in the observation builder |
| E - Alerts & notices | WP-O02, WP-O05, WP-O07 | Severity/cap/payables |
| F - Projection polish | WP-O06, WP-O08, WP-O09, WP-O10, WP-O11, WP-O12 | Fidelity/truncation/paging |

## 6. Coordination and deferral notes

- Shared files with plan 04: `crop-zone-commit.ts`, `spatial/grid-tick.ts`; with plan 15: `scheduler/index.ts`. Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; defer contended WPs (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/08` frames the observation/facade backlog; link it.
- Owner decisions: hard block vs recorded violation for setbacks; per-cell vs capped-uniform coverage; rollup cache as settlement seam vs diagnostic memo; reserved layers in `LAYER_NAMES`; delta mode as supported contract; wire vs remove zone stress alert.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
