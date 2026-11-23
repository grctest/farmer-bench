# Step 5 — Bound resources

The optimization contract is "tighten an existing bound, never introduce an uncontrolled cache". Every bound below was read in source; none is changed by this audit.

## 5.1 Existing bounds and their source

| Resource | Bound | Source |
|---|---|---|
| Default tick-system set cache | `SYSTEM_SET_CACHE_LIMIT = 16`; whole map cleared at overflow | `engine/facade.ts#endPhase:258-261`, `:37` |
| Snapshot cache | `WeakMap<FarmState, RunSnapshot>` — GC-bounded by state identity | `engine/facade.ts:34,312-324` |
| NAV-only cache | `WeakMap<FarmState, RunNavSnapshot>` — GC-bounded | `engine/facade.ts:36,299-310` |
| Canonical subtree strings | `WeakMap<object,string>` — GC-bounded, immutable-object contract | `core/canonical.ts:16,25-27` |
| RNG framed prefixes | `MAX_PREFIX_CACHE_ENTRIES = 1024`, FIFO eviction on insert | `core/rng.ts:127-130,165-169` |
| Rollup entries | `entries.clear()` on every dirty-version bump; version-tagged keys | `engine/spatial/parallel/rollup-cache.ts#markRollupDirty:69-75`, `#zoneKeyFor:97` |
| Zone count | ≤6 zones per field | `lat.md/spatial-realism.md#Field zones`, `engine/field-zones.ts#FIELD_ZONES_MAX` |
| Grid memory | `DEFAULT_MAX_GRID_MB = 256`; ladder 1 → 5 → 10 m; degraded decisions always warn | `engine/spatial/parallel/lod.ts:34,83-117`, `#estimateGridMB:38` |
| Grid worlds | one per `seed::fieldId`, each with its own rollup cache | `lat.md/spatial-realism.md#Grid truth`, `engine/spatial/grid-tick.ts:181-188` |
| Float hash scratch | single 4-byte `ArrayBuffer` + `DataView` reused synchronously | `engine/spatial/parallel/kernels.ts#hashF32:78-92` |
| Cell-hash views | one `DataView` per layer, hoisted outside the cell loop | `engine/spatial/grid.ts#hashCells:269-303` |
| Operations log | `slice(-MAX_OPERATIONS_LOG_ENTRIES)` | `engine/operations-log.ts:59` |
| Provider evidence | `PROVIDER_TURN_RETENTION` | `lat.md/design-decisions.md#Resource discipline`, `persistence/run-store.ts` |
| Wall-clock budgets | tick 50 ms, observation 25 ms, dispatch 100 ms, catalog load 2,000 ms, scoring 50 ms | `validity/performance.ts#PERFORMANCE_BUDGETS:33-48` |
| Profile p95 baselines | expected p95 × 3 tolerance | `validity/performance.ts#PERFORMANCE_BASELINE:500-513`, `#comparePerformanceProfile:516` |

## 5.2 Measured footprint (unchanged code)

- 40-tick tick bench: heap 1.7 MB → 26.9 MB (Δ 25.29 MB); synthetic raster 3.7 MB.
- 1,460-tick tick bench: heap 1.6 MB → 31.5 MB (Δ 29.87 MB) across two runs — the heap growth is sublinear in ticks (~1.3 MB more over 36× more ticks), consistent with bounded caches plus GC, not a tick-proportional leak.
- LOD example from `scripts/bench/parallel-bench.ts:181-190`: `base1mCells=324,000`, `layers=12`, `maxGridMB=8` → `cellM 1 → 5`, estCells 12,960, estMB ≈ 0.59; `enforceLOD` requires a non-null warning on every degraded decision (`lod.ts#enforceLOD:69-80`).
- `estimateGridMB` rejects negative/non-safe-integer inputs (`lod.ts:39-42`) and `decideLOD` rejects non-finite/non-positive `maxGridMB` (`lod.ts:88-90`), so memory estimates cannot be bypassed with malformed input.

## 5.3 Proposed changes vs. bounds

| Fix | New mutable state? | Bound preserved |
|---|---|---|
| F-01 `canonicalHashCached` in `commands.ts` | No | Reuses the existing GC-bounded `WeakMap` in `canonical.ts:16`; no new cache. |
| F-02 observation/NAV reuse | Optional `WeakMap<FarmState, Observation>` | Must be a `WeakMap` keyed by state identity, bypassed whenever `options` is non-default; one entry per live state, GC-reclaimed with the state. |
| F-03 RNG scratch buffer + nested prefix map | Module scratch buffer, nested prefix `Map` | Prefix map keeps the 1024-entry FIFO cap. **The scratch buffer must have an explicit maximum** (e.g. grow up to 64 KiB, then fall back to a per-draw allocation) so an adversarial long `phase` string cannot grow it without limit — the out-of-tree probe's simple doubling is only a measurement vehicle, not a production-safe bound. |
| F-04 rollup nested key map | `WeakMap<FieldGrid, Map<layer|zone, entry>>` | Inner map is GC-bounded by field lifetime and bounded by ≤6 zones × 18 layers per version; `markRollupDirty` still clears it. |
| F-05 expected-name cache | Add one field to the existing 16-entry `SYSTEM_SET_CACHE` | No new entries; the 16-entry limit and clear-on-overflow stay. |
| F-06/F-07 orchestration & validation cleanup | Precomputed name index/Set only | Fixed-size (one per canonical system name), no per-tick growth. |
| F-04 harness fix | Committed baseline fixture (one JSON file) | None; measurement-only. |

## 5.4 Explicit non-goals

- Do not add a cache keyed by mutable state, seed, or wall-clock time.
- Do not remove `assertStateInvariants` from either side of a validated tick: it is the fail-fast gate that keeps long-horizon runs comparable (`lat.md/simulation.md#Farm state and invariants`).
- Do not change LOD thresholds, grid layer count, zone cap, or retention policy to gain speed.
- Do not shard or introduce concurrency that could change commit order (`lat.md/spatial-internals.md`, `lat.md/testing.md#Determinism and parallelism`).
