# Findings and fixes

Audit for `prompts/sales-prompts/17-stored-quality-aging-farmer.md`, executed
on 2026-12-29 against the current tree. Evidence classes: `runtime-probed`
(fixed seed 1 dispatcher and pure-engine probes in [probes/](probes/)) and
`source-verified` (live-caller chains).

## Severity-ranked findings

### F1 — HIGH — `unload_grain` bins grain without starting the storage-quality aging clock

- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
  (line ~585) sets `storageStructureId: structureId` on the split lot but never
  writes `storageQuality` and never calls
  `src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry`.
  `src/farmbench/engine/bin-entry.ts#performBinEntry` (used by
  `manage_storage action=enter_bin`) has the same omission.
- **Live-caller chain:** `unload_grain` → lot with `storageStructureId` but no
  `storageQuality` → `market-system.ts#ageStoredGrainGradesNight` returns early
  (it requires `quality.storedYearIndex/storedDay`) and
  `crop-quality.ts#advanceStoredCropQuality` returns early (`quality ===
  undefined`). A lot binned by the natural combine-tank unload therefore never
  ages until the agent separately calls `store_grain` on the same bin.
- **Runtime evidence:** `probes/probe-unload-clock.ts` runs a binned lot with
  `storageStructureId` but no `storageQuality` through 42 real Night ticks and
  gets `{ grade: 'US No. 1', quantity: 350, storageQuality: null }` — no
  regrade and no shrink. The fast dispatcher probe confirms aging only happens
  after a `storageQuality` record exists (day 44 → US No. 2).
- **Fix:** in `unloadGrainToolEntry` (and `performBinEntry`), resolve the
  grain handling class and stamp
  `storageQualityAtBinEntry(lot, handlingClass, state.clock)` on every moved
  lot. Add a regression test that calls `unload_grain` then runs 40 nights and
  asserts `grade === 'US No. 2'`.

### F2 — HIGH — the storage-aging ladder and the grain `storageLossPct` are not observable before the sale

- **Where:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView`
  gates `storageLossPct` / `storability` behind `rootLot`;
  `src/farmbench/engine/observe.ts` `rootLotQuality` publishes them only for
  roots/sugar-beet/potato;
  `src/farmbench/tools/registry/observability.ts#getStorageStatus` returns
  `grainStorageRiskReadout` with no grade and no days;
  `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` is not
  implemented for ordinary grain; `get_quality_schedule` publishes no
  storage-days ladder.
- **Runtime evidence:** seed-1 fast probe `AT_HARVEST` / `AFTER_42_NIGHTS` /
  `AFTER_82_NIGHTS`: `storage.lots[]` shows `grade`, `storedYearIndex` and
  `storedDay` but never `storageLossPct` or `storability`; `get_storage_status`
  shows none of `grade`, days or `storageLossPct`. At day 84 the quote is 400
  while `gradeAdjustedMarketPriceCents` is 437 — the 37 c/bu gap is the hidden
  `storageLossPct` dock applied by
  `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock`.
- **Fix:** publish `daysStored`, `storageLossPct`, `storageSensitive` and the
  projected grade (`grainGradeAfterStorageDays(lot.grade, days + 30,
  isStorageSensitiveCrop(lot.productId))`) on the storage lot row and
  `get_storage_status`; remove the `!rootLot` gate; add the ladder table to
  `get_quality_schedule`.

### F3 — HIGH — the sales observation slice drops the harvested/stored grain lot

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  takes `state.inventory.filter(quantity > 0).sort(byId).slice(0, SALES_SLICE_LIMIT)`
  with `SALES_SLICE_LIMIT = 4` and no saleable-crop filter.
- **Runtime evidence:** the opening inventory holds `L-001` diesel, `L-002`
  layer-ration, `L-003` straw-bedding and `L-004` spare-parts. In the seed-1
  probe the injected grain lot `L-PROBE-1` never appears in
  `sales.saleableLots` (`saleableIds: ["L-001"]`), even though `get_spot_quote`
  prices it correctly. A real harvested lot would be dropped for the same
  reason.
- **Fix:** filter `saleable` to lots that have a market quote or outlet
  (`bushelOnlyLotBlock` null, `marketPrice > 0`), or sort by value with
  crop-bearing lots first, and/or raise `SALES_SLICE_LIMIT`. Add a regression
  test asserting a harvested corn lot appears in `sales.saleableLots`.

### F4 — MEDIUM-HIGH — drying does not restore an aged grade; only the moisture grade and the storage-loss dock

- **Where:** `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` early
  returns for anything other than `'high moisture'`;
  `src/farmbench/tools/registry/storage.ts#dryBatch` calls it but also resets
  `storedYearIndex/storedDay` to the dry day.
- **Runtime evidence:** pure-engine probe shows `grainGradeAfterDrying('US No.
  3', 12) === 'US No. 3'` and `grainGradeAfterDrying('sample', 12) ===
  'sample'`. Seed-1 dispatcher probe: after 82 nights the lot was `US No. 3`
  (quote 400); `manage_storage action=dry` returned OK, left the grade at
  `US No. 3`, reset `storageLossPct` to 0 and `storedDay` to 84, and moved the
  quote to 437 (recovering the dock, not the grade haircut).
- **Fix:** if drying is supposed to restore age-lost grade, add a bounded
  reconditioning ladder in `crop-quality.ts` and call it from `dryBatch`;
  otherwise correct the docs/tool text and stop resetting the aging clock
  (which currently claims to undo "recovered grade" that never happens).

### F5 — MEDIUM — storage capacity is fixed at 1,000 bu and the bin cannot be rebuilt

- **Where:** `src/farmbench/engine/scenario.ts` opens one `grain_bin_hopper` of
  1,000 bu; `src/farmbench/tools/registry/structures.ts` hard-codes
  `structureId = 'grain_bin_hopper'` and returns `DUPLICATE_STRUCTURE` when it
  exists; `store_grain` rejects a lot larger than available capacity
  (`UNSAFE_STORAGE`) without splitting; `unload_grain` is capped by the
  combine's 350-bu tank.
- **Runtime evidence:** opening structures (probe) show one 1,000-bu bin; the
  status readout reports `grainStore.bins[0].availableBu` 0 at full.
- **Fix:** allow multiple bins (`grain_bin_hopper_1`, … or an `expand_structure`
  action) or allow `store_grain` to accept a `bushels` subset that splits the
  lot (the unload path already has `splitGrainLotForUnload`).

### F6 — LOW — docs attribute ordinary grain aging to `advanceStoredCropQuality` only

- **Where:** `lat.md/crops.md#Crop quality and rotation memory` describes
  `advanceStoredCropQuality` as the single nightly grain regrader;
  `crop-quality.ts#advanceStoredCropQuality` returns early when
  `quality.storability === undefined`, and ordinary grain is actually aged by
  `market-system.ts#ageStoredGrainGradesNight`.
- **Fix:** update the doc to name both writers (or make one writer the only
  path and drop the other guard).

### F7 — LOW — `high moisture` grain never ages through the storage-days ladder

- **Where:** `crop-quality.ts#grainGradeAfterStorageDays` has no branch for
  `'high moisture'` (returns it unchanged for any day count), and
  `markets.ts#grainGradeAfterAging`'s `GRAIN_AGE_LADDER` does not include it.
- **Fix:** map `high moisture` into the ladder (or document that wet lots are
  priced only by the moisture dock and drying gate).

## What is working (no defect)

- `grainGradeAfterStorageDays` is live through both nightly writers; the grade
  ladder is real and deterministic (seed-1 probe: day 1 US No. 1 → day 44
  US No. 2 → day 84 US No. 3 for `corn_early`).
- The regraded `lot.grade` is authoritative in `spotQuoteForLot`,
  `sell_spot` and `settle_elevator`; caller prices are rejected/ignored.
- `rootStorageSettlementDock` docks the hidden `storageLossPct` in
  `settledLotPriceCents`; drying's reset of `storageLossPct` produces a real
  cash change (probe: 400 → 437 c/bu before/after drying).
- `manage_storage action=dry` is reachable via the dispatcher and returns a
  completed drying batch with cost, shrink and moisture.


## Implementation status (2026-12-30)

All audit findings below were re-checked against the current tree and fixed or
verified. Two shared-tree behaviours uncovered during implementation are noted
under F8 and under verification evidence.

### F1 — HIGH — `unload_grain` bins grain without starting the storage-quality aging clock

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/storage-logistics.ts#storageQualityAtBinEntry`
    (moved out of `tools/registry/storage.ts` and exported; it now also stamps
    `gradeAtStorageEntry` when a new clock is created).
  - `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
    imports `storageQualityAtBinEntry` and stamps every moved lot with the
    resolved handling class and `state.clock`.
  - `src/farmbench/engine/bin-entry.ts#performBinEntry` completes a missing
    `storageQuality` record when the lot already carries a
    `storageStructureId` (unbinned staged lots are left untouched).
  - `src/farmbench/tools/registry/storage.ts` now imports the shared helper.
- **Evidence:**
  - `tests/unit/engine/stored-quality-aging-readiness.test.ts` → 10/10 pass
    (`F1 unload_grain ...`, `F1 performBinEntry ...`).
  - `probes/probe-unload-clock-fixed.ts` (seed 1, real Night ticks):
    `AFTER_UNLOAD` stamps `storageQuality {storedDay: 1, gradeAtStorageEntry:
    "US No. 1"}`; `AFTER_42_NIGHTS` reports `grade: "US No. 2"`,
    `quantity: 284`, `storageLossPct: 0.0547`.
  - The original `probe-unload-clock.ts` and `probe-dispatcher-aging-fast.ts`
    cannot complete a Night tick on the current shared tree because of an
    unrelated livestock invariant (`herd H-001 head must equal the living
    individual rows`); the new probe clears `livestock` so the real
    markets/agronomy Night systems run.

### F2 — HIGH — the storage-aging ladder and the grain `storageLossPct` are not observable before the sale

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/observe-views-slices.ts#grainStorageView` publishes
    `storageLossPct`, `daysStored`, `storageSensitive` and `projectedGrade30d`
    on grain/oilseed lot rows (the `!rootLot` gate no longer hides grain
    `storageLossPct`); `src/farmbench/engine/observe.ts` declares the fields.
  - `src/farmbench/tools/registry/observability.ts#getStorageStatus` publishes
    `grade`, `daysStored`, `storageLossPct`, `storageSensitive` and
    `projectedGrade30d` on each grain row.
  - `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` fills the same
    grain-aging fields; `src/farmbench/engine/observe-views.ts` includes them in
    `hasCropQualityOutlook`.
  - `src/farmbench/tools/registry/quotes.ts#get_quality_schedule` publishes
    `storageDaysLadder` (checkpoints + sensitive multiplier).
- **Evidence:** `stored-quality-aging-readiness.test.ts` F2 cases assert the
  observation row, `get_storage_status` row and `get_quality_schedule` ladder
  (`US No. 1` at 120 stored days on `corn_early` → `US No. 3`).

### F3 — HIGH — the sales observation slice drops the harvested/stored grain lot

- **Status:** Implemented and verified (already enforced in the shared tree by
  the saleable-lot ranking / budget fixes, confirmed by regression test).
- **Files / symbols:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (`saleablePriority` ranks graded/priced lots ahead of inert inventory).
- **Evidence:** `stored-quality-aging-readiness.test.ts` F3 test asserts the
  harvested corn lot is present in `sales.saleableLots` ahead of opening
  consumables; `probe-dispatcher-aging-fast.ts` `AT_HARVEST` transcript shows
  `saleableIds: ["L-PROBE-1", ...]`.

### F4 — MEDIUM-HIGH — drying does not restore an aged grade

- **Status:** Implemented and verified with a bounded reconditioning ladder,
  keeping the drying clock reset consistent.
- **Files / symbols changed:**
  - `src/farmbench/engine/state/storage-state.ts` adds
    `InventoryStorageQualityState.gradeAtStorageEntry` (stamped once at bin
    entry).
  - `src/farmbench/engine/crop-quality.ts#grainGradeAfterReconditioning` repairs
    `high moisture` via `grainGradeAfterDrying` and, for a lot that aged down
    the storage ladder from its bin-entry grade, recovers at most one step and
    never past that entry grade.
  - Wired into `drying.ts#dryGrainLot`, `storage.ts#dryBatch` (full and partial
    merge), and `automation-effects.ts` Night dryer settlement.
- **Evidence:** `stored-quality-aging-readiness.test.ts` F4 tests
  (`US No. 3` + entry `US No. 1` → `US No. 2`; no entry grade → unchanged);
  `probe-unload-clock-fixed.ts` `AFTER_DRY` shows `US No. 2 → US No. 1`,
  `storageLossPct: 0`, `storedDay: 44`.

### F5 — MEDIUM — storage capacity is fixed at 1,000 bu and the bin cannot be rebuilt

- **Status:** Implemented and verified.
- **Files / symbols changed:** `src/farmbench/tools/registry/structures.ts`
  `build_structure grain_bin_hopper` allocates the next free
  `grain_bin_hopper_N` structure id and matching `grain-bin-hopper-N`
  infrastructure asset id (and keeps the caller's `capacityBu`).
- **Evidence:** `stored-quality-aging-readiness.test.ts` F5 test builds a
  5,000-bu `grain_bin_hopper_2` and stores a 4,500-bu lot into it.

### F6 — LOW — docs attribute ordinary grain aging to `advanceStoredCropQuality` only

- **Status:** Implemented and verified.
- **Files changed:** `lat.md/crops.md#Crop quality and rotation memory` now
  names `market-system.ts#ageStoredGrainGradesNight` as the ordinary-grain
  nightly writer, and describes the `high moisture` exclusion and bounded
  reconditioning.
- **Evidence:** `bunx lat check` — 242 pre-existing errors; no new error on the
  updated crops.md paragraph or new symbol links.

### F7 — LOW — `high moisture` grain never ages through the storage-days ladder

- **Status:** Implemented and verified as a documented contract.
- **Files changed:** `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`
  JSDoc and `lat.md/crops.md` state that wet lots are priced by the
  moisture/drying gate and wet-holding risk path rather than the day ladder.
- **Evidence:** `stored-quality-aging-readiness.test.ts` F7 test asserts
  `grainGradeAfterStorageDays('high moisture', 300, true) === 'high moisture'`.

### F8 — HIGH (discovered) — `unload_grain` had no input schema and the dispatcher rejected every call

- **Status:** Implemented and verified.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
  declared no `inputSchema` and has no `input-schema-fallbacks.json` entry, so
  `invokeTool('unload_grain', ...)` returned `VALIDATION_ERROR` with
  `must NOT have additional properties` — making F1's natural bin-entry path
  unreachable through the public tool surface.
- **Fix:** added the `unload_grain` input schema
  (`machineId`/`machine_id`, `structureId`/`structure_id`/`binId`/`bin_id`,
  `bushels`/`bushels_bu`) and accepted `machine_id` in the handler.
- **Evidence:** `probes/probe-unload-clock-fixed.ts` calls `unload_grain`
  through `invokeTool` and receives `code: "OK"`.
