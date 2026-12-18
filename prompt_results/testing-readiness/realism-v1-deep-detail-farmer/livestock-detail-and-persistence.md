# Livestock detail, grid snapshots, and observation

Docs: `lat.md/livestock.md#Detail levels`, `#Herd detail and withdrawal chain`; `lat.md/nutrient-herd-detail.md#Cohort and animal limits`; `lat.md/spatial-realism.md#Grid snapshots`; `lat.md/persistence-formats.md#Grid snapshots`; `lat.md/tool-plumbing.md#Grid observability tool`.

Source: `src/farmbench/engine/livestock-cohorts.ts`, `livestock-detail-tick.ts`, `livestock.ts`, `livestock-genetics.ts`, `state/invariants-livestock.ts`, `src/farmbench/persistence/grid-snapshots.ts`.

## Caps - runtime-probed (direct import)

| constant | value |
|---|---|
| `FULL_INDIVIDUAL_TABLE_CAP` | 2,500 |
| `SENTINEL_SAMPLE_CAP` | 250 |
| `ANIMAL_PAGE_LIMIT` | 50 |
| `ANIMAL_IDS_PER_OP_CAP` | 100 |

`GENETICS_LEDGER_CAP` is 400 (`lat.md/livestock.md#Detail levels`).

## Detail mode - runtime-probed and source-verified

- `createRun({seed:'1'}).state.runConfig.livestock.detail` is `individual` (runtime-probed), so the opening config selects the finest detail.
- `src/farmbench/engine/livestock.ts:546-547` reads `state.runConfig?.livestock?.detail ?? 'herd'` and passes it into the herd tick context. With a real run config the value is `individual`.
- The fallback is inconsistent with the documented default: `resolveLivestockDetail()` defaults to `individual`, but a legacy/config-less state silently runs `herd`. Recorded as R6-4 (Low).
- `advanceHerdDetail` (`livestock-detail-tick.ts`) is the finer-resolution driver; feed, ration, breeding, health and welfare all operate on the same `HerdState` seams, so detail changes resolution, not the scoring path (`lat.md/livestock.md#Detail levels`).

## ensureIndividuals - source-verified

`ensureIndividuals(herd, opts)` (`livestock-cohorts.ts:248+`):

- Returns existing active (non-dead, active/undefined status) animals sorted by `compareCodeUnits(id)`, with `sentinel: existing.length < herd.head` and a distribution fallback when sentinel.
- For a fresh table: `fullCap = isFullTableSpecies ? max(2500, head) : 2500`, so mammals are fully materialised even above the cap (their housing caps are <=100 anyway) while layers/broilers above 2,500 get `min(250, head)` sentinel animals plus a mean-weight/health distribution.
- Determinism: `headDraw` addresses reserved streams by herd id, head index and tick, and inputs are sorted by animal id before drawing (`lat.md/livestock.md#Detail levels`).
- A 10,000-bird flock therefore never dumps 10,000 rows; per-head claims about it are explicitly distribution-bounded.

## SEIR, EPD and sale gates - source-verified

- `advanceAnimalsSeir` uses only a pen's own pressure, so an outbreak cannot leak into a clean pen (`livestock-cohorts.ts:534`; `lat.md/livestock.md#Detail levels`).
- `expressEpd` is bounded by `EPD_WEIGHT_EFFECT_CAP_SHARE` (+-10% of the published curve), so genetics cannot mint arbitrary live weight (`livestock-cohorts.ts:1016`).
- `pedigreeInbreedingPct` (`livestock-genetics.ts`) reads the four-generation-capped pedigree (`PEDIGREE_DEPTH_CAP` 4, `DEFAULT_MAX_INBREEDING_PCT` 6.25).
- `saleGateForHerd` is the authoritative sale gate behind the withdrawal/clinical-sickness checks; observation's `herdWithdrawalClocks` only names the cause and never re-decides the gate (`lat.md/livestock.md#Herd detail and withdrawal chain`).

## Grid snapshots - source-verified

`src/farmbench/persistence/grid-snapshots.ts`:

- `persistGridSnapshots` writes `grid-chunk-delta-v1` records bound to the newest `state_snapshot` id, each with a SHA-256 `record_hash`; layer names are sorted before encoding so insertion order cannot change the hash.
- `readLatestGridSnapshots` rejects a hash mismatch with `PersistedDataError`.
- `restoreGridSnapshotsForReplay` rebuilds rasters through `restoreFieldGrid` + `decodeFieldDelta` and returns `gridLiveChecksum`; `getGridStatus` exposes per-layer dirty chunk ids without decoding rasters.
- A run with no grid rows returns an empty array rather than a stale default.

Runtime not re-probed: a SQLite store round-trip was not executed in this re-run.

## Observation - source-verified

`buildObservation` projects `HerdDetailView` from already-published herd fields (`observe-views.ts#herdDetailView`), and animal tables are paged by `ANIMAL_PAGE_LIMIT`; `get_herd_status` caps 25 rows per call (`lat.md/tool-plumbing.md#Grid observability tool`, `lat.md/tools.md#Observations`). The observation never dumps an unbounded animal table.

## Comparability

The same seed and ruleset hash identically across repeated runs (runtime-probed for `createRun`). Result provenance carries `rulesetId`, `livestockDetail` and `spatialCellM` (`runner/results.ts#buildResultProvenance`), and leaderboards reject mixed provenance identities (`buildLeaderboard`, `lat.md/runner-internals.md#Results and provenance`), so rulesets are never mixed in one comparison.

## Verdict

**Guarded:** caps, deterministic per-head addressing, pen-local SEIR, bounded EPDs, paged observation, hash-verified snapshot restore. The only defect is the config-less `herd` fallback (R6-4).
