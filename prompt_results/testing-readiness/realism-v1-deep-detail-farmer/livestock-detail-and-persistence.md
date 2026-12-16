# Livestock detail, grid snapshots, and observation

Docs: `lat.md/livestock.md#Detail levels`; `lat.md/nutrient-herd-detail.md#Cohort and animal limits`; `lat.md/spatial-realism.md#Grid snapshots`; `lat.md/persistence-formats.md#Grid snapshots`.
Source: `src/farmbench/engine/livestock-cohorts.ts`, `livestock-detail-tick.ts`, `state/invariants-livestock.ts`, `persistence/grid-snapshots.ts`.

## Observed (source-verified)

### Caps and paging

- `FULL_INDIVIDUAL_TABLE_CAP = 2_500`, `SENTINEL_SAMPLE_CAP = 250`, `ANIMAL_IDS_PER_OP_CAP = 100`, `ANIMAL_PAGE_LIMIT = 50`, `GENETICS_LEDGER_CAP = 400` (livestock-cohorts.ts:57-73).
- `ensureIndividuals` (line 230) materializes mammals fully and gives layers/broilers above the cap a sentinel sample plus a mean/std distribution, so observation never dumps unbounded tables (`lat.md/livestock.md#Detail levels`).
- Determinism: `headDraw` addresses reserved streams (`herd.individual`, `pen.health`, `genetics`, `health.treatment`, `breeding.conception`) by herd id, head index and tick, and sorts inputs by animal id before drawing.

### SEIR and genetics

- `advanceAnimalsSeir` (line 534) uses only a pen's own pressure, so an outbreak cannot leak into a clean pen.
- `expressEpd` (line 1016) is bounded by `EPD_WEIGHT_EFFECT_CAP_SHARE` (±10% of the published curve), so genetics cannot mint arbitrary live weight.
- `advanceHerdDetail` (livestock-detail-tick.ts:210) drives the finer resolution; the herd tick discards aggregate incidence whenever a detail seam exists (`lat.md/livestock.md#Herds`).

### Grid snapshots

- `persistGridSnapshots` (grid-snapshots.ts:40) writes `grid-chunk-delta-v1` records bound to the newest state snapshot id; `readLatestGridSnapshots` (86) rejects a hash mismatch with `PersistedDataError`; `restoreGridSnapshotsForReplay` (228) rebuilds rasters and returns `gridLiveChecksum`.
- Layer names are sorted before encoding, so insertion order cannot change the hash. A run without grid rows returns an empty array rather than a stale raster.

### Observation

`buildObservation` carries herd detail views (`HerdDetailView`) assembled from already-published herd fields, and the animal table is paged by `ANIMAL_PAGE_LIMIT`; the observation envelope stays bounded.

## Verdict

**Guarded**: caps, deterministic per-head addressing, pen-local SEIR and checksum-verified snapshot restore.
