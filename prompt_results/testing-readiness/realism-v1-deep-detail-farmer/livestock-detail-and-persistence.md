# Livestock detail, observation bounds and persistence

Covers prompt sections 4 and 6.

## Livestock detail

| Capability | Evidence | Result |
|---|---|---|
| Default detail is `individual`; `advanceHerdDetail` is invoked on Night | `source-verified`; [livestock.ts](../../../src/farmbench/engine/livestock.ts#L547), [livestock-detail-tick.ts](../../../src/farmbench/engine/livestock-detail-tick.ts#L219) | reachable |
| Opening herd H-001 (60 head) materializes 60 individual records after 8 phases; observed dynamically | `runtime-probed` | reachable |
| `FULL_INDIVIDUAL_TABLE_CAP = 2500`, `SENTINEL_SAMPLE_CAP = 250`, `ANIMAL_IDS_PER_OP_CAP = 100`, `ANIMAL_PAGE_LIMIT = 50`, `GENETICS_LEDGER_CAP = 400` | [livestock-cohorts.ts](../../../src/farmbench/engine/livestock-cohorts.ts#L57) | present |
| `ensureIndividuals` cats full table vs sentinel sample + distribution fallback | `source-verified`; `test-verified` ("flocks above the cap use sentinel sampling") | pass |
| SEIR spread is pen-local (`advanceAnimalsSeir` pressure keyed by cohort) | [livestock-cohorts.ts](../../../src/farmbench/engine/livestock-cohorts.ts#L550); `test-verified` | pass |
| EPDs (`expressEpd`) and pedigree inbreeding (`pedigreeInbreedingPct`) wired to livestock genetics | [livestock-cohorts.ts](../../../src/farmbench/engine/livestock-cohorts.ts#L1055), [livestock-genetics.ts](../../../src/farmbench/engine/livestock-genetics.ts#L466) | reachable |
| Invariant validates individual arrays and ids | [invariants-advanced-systems.ts](../../../src/farmbench/engine/state/invariants-advanced-systems.ts#L525) (≤5000); `assertLivestock` delegates | pass (loose upper bound 5000 vs table cap 2500) |
| `get_herd_status(detail=individual)` pages animals | `runtime-probed`: 25 of 60 returned, `nextCursor: 25`, `sentinel: false` | pass |
| Paging is bounded | `runtime-probed`: `limit: 50` rejected `VALIDATION_ERROR`; tool guard caps at 25 ([foundation.ts](../../../src/farmbench/tools/registry/foundation.ts#L1178)) | pass; F6 notes `ANIMAL_PAGE_LIMIT` (50) overstates actual cap |
| `buildObservation` never dumps per-animal tables | `runtime-probed`: observation herd objects have no `animals`/`individuals` keys | pass |

Design references: [livestock.md](../../../lat.md/livestock.md#detail-levels), [nutrient-herd-detail.md](../../../lat.md/nutrient-herd-detail.md#cohort-and-animal-limits), [livestock-systems.md](../../../lat.md/livestock-systems.md).

## Persistence (grid snapshots and deltas)

- `snapshotFieldGrid`/`restoreFieldGrid` extend the base snapshot with thermal arrays and `checksumV2`; restore rejects missing/mismatched v2 or mis-sized arrays: [grid-tick.ts](../../../src/farmbench/engine/spatial/grid-tick.ts#L1981).
- `grid-chunk-delta-v1` encodes sorted dirty chunks with explicit `chunkLens`; `decodeFieldDelta` rejects unsorted/out-of-range chunks and geometry mismatches: [grid-tick.ts](../../../src/farmbench/engine/spatial/grid-tick.ts#L2126), [grid-tick.ts](../../../src/farmbench/engine/spatial/grid-tick.ts#L2177).
- `persistGridSnapshots`/`readLatestGridSnapshots` bind records to the newest state snapshot with a SHA-256 record hash; `restoreGridSnapshotsForReplay` rebuilds rasters and verifies checksums: [grid-snapshots.ts](../../../src/farmbench/persistence/grid-snapshots.ts#L39), [grid-snapshots.ts](../../../src/farmbench/persistence/grid-snapshots.ts#L230).
- `get_grid_status` reports persisted snapshot layers/dirty chunk ids when a run store is attached: [grid-snapshots.ts](../../../src/farmbench/persistence/grid-snapshots.ts#L145).
- Verified by `tests/unit/engine/p1-spatial-realism.test.ts` ("persisted chunk deltas restore in replay", delta codec at 1/5/10 m, live checksum changes on diverge) — passed.

Design references: [persistence.md](../../../lat.md/persistence.md#run-store), [persistence-formats.md](../../../lat.md/persistence-formats.md#grid-snapshots), [spatial-realism.md](../../../lat.md/spatial-realism.md#grid-snapshots).

## Comparability

- Same seed produced identical initial `stateHash` (`779448e9…`) and identical hash after 8 phases, plus equal `gridLiveChecksum`: `runtime-probed`.
- `tests/unit/consequence-single-mode-determinism.test.ts` passed: same-seed identical 6-tick hash chains, distinct seeds diverge, grid/herd streams do not perturb weather/livestock.
- `adapterConfigDigest` includes `rulesetId`, `livestockDetail` and `spatialCellM`; `detectAdapterDrift` flags each as a new entry: [results.ts](../../../src/farmbench/runner/results.ts#L726), [bundles.ts](../../../src/farmbench/validity/bundles.ts#L89).
- **Blocked:** the pinned golden no-op canary fails. `createRun({seed:'farmbench-noop-golden-v1'})` reports `catalogHash 052868c4…` (canary expects `b4a67a86…`), `initialStateHash 7d456359…` (canary expects `883d2ef4…`), and final clock matches. See finding F1.

## Status

- Outcome: **conditional pass** — detail caps, paging and snapshot replay are reachable; the golden comparability canary is stale (F1), and `ANIMAL_PAGE_LIMIT` vs tool cap is inconsistent (F6).
