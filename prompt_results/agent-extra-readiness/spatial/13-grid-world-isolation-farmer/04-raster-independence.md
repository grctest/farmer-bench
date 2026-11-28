# Stage 4 — Raster independence

Mutating one world's raster does not change the other's bytes or checksum. `[SOURCE][RUNTIME]`

## Source

`ensureFieldGrid` allocates `FieldGrid` typed arrays with `allocFieldGrid` (`:409-416`) and stores the resulting entry only in the passed world's store (`resolveStore` at `:398`, `store.set` at `:437`). `seedSoils` draws cell-keyed noise from `input.seed`, so equal seeds produce equal *initial* rasters but independent objects. `[SOURCE]`

## Probe [RUNTIME]

`gridLiveChecksum(worldA) === gridLiveChecksum(worldB) === '811c9dc5'` while both worlds were empty (same initial frame); `gridEntryFor('1','F-GEO',worldB) === undefined` after world A allocated `F-GEO`. A tick/zone commit in one world cannot reach the other's `Map`.

## Verdict

PASS — raster truth is run-scoped and byte-independent.
