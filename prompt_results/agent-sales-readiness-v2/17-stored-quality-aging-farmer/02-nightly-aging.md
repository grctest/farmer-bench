# 02 — Nightly aging: does storage quality actually change each day?

## The nightly writers

The docs (`lat.md/crops.md#Crop quality and rotation memory`) call
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` the single
nightly shrink writer that regrades sugar-beet, root and grain lots. In the
current tree there are **two** nightly grade-aging writers, and the doc's
description is only true for lots that carry a `storability` record:

1. `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — called
   from `src/farmbench/engine/agronomy.ts` (line 2401) inside
   `createAgronomySystem` when `completedClock.phase === 'night'`. It early
   returns unless `quality.storability !== undefined` (line 1434), so it owns
   roots, produce, oilseed, forage, flowers, and wet barley (the only grain
   harvest that gets `storability` — `crop-completion-harvest.ts` line 1680).
2. `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` — called
   from `createMarketSystem` (line 771) inside the `clock.phase === 'night'`
   block (line 572). It owns ordinary bushel grain (`quality.storability ===
   undefined`) and is the writer that regrades a dry corn/soy/wheat lot by
   stored day.

Both are live and both are wired into `createStandardSystems` (the `agronomy`
and `markets` systems run every tick in
`src/farmbench/engine/systems.ts#standardSystemNames`).

## Does it mutate the lot?

- `advanceStoredCropQuality` mutates `grade`, `storageQuality.storageLossPct`,
  `quantity` and `valueCents` for storability lots. For malting/feed grain it
  rewrites `grade` and `storageQuality` (lines 1595–1635); for the generic
  grain branch it returns a new lot with `grade` (line ~1670) and
  `storageQuality`.
- `ageStoredGrainGradesNight` returns a new lot with `grade` set from
  `grainGradeAfterStorageDays(lot.grade, daysInStorage,
  isStorageSensitiveCrop(lot.productId))` and stamps
  `lastMarketGradeAgeOrdinal` (lines 268–283).
- The market Night pass also adds the nightly shrink share into
  `storageQuality.storageLossPct` for these lots (lines 740–760).

## What the probe showed

`probes/probe-quality-arithmetic.ts` (pure engine, run 2026-12-29) shows the
ladder is live and the two writers use the same function:

```json
"corn_day_40": "US No. 2",   "corn_day_80": "US No. 3",
"corn_day_160": "sample",    "ordinary_day_60": "US No. 2",
"ordinary_day_120": "US No. 3", "ordinary_day_240": "sample",
"malting_day_120": "feed",   "malting_day_244": "sample"
```

(The full-season dispatcher transcript is in
[08-settlement-and-evidence.md](08-settlement-and-evidence.md) and
[verification.md](verification.md).)

## Defects found

- **`unload_grain` starts the bin but not the clock (high).**
  `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
  splits the harvest lot into the named bin and sets
  `storageStructureId: structureId`, but never calls
  `storageQualityAtBinEntry` and never writes a `storageQuality` record (no
  `storageQuality` reference in the file). Both nightly writers require
  `storageQuality.storedYearIndex/storedDay` to age, so a lot moved into a bin
  by the natural combine-tank-unload path is invisible to aging until the
  agent also calls `store_grain` on the already-binned lot. Fixed-seed proof:
  `probes/probe-unload-clock.ts` runs a binned no-`storageQuality` corn lot
  through 42 real Night ticks and returns
  `{ grade: "US No. 1", quantity: 350, storageQuality: null }` — no regrade and
  no shrink.
- **Doc/source mismatch (low).** `lat.md/crops.md` describes
  `advanceStoredCropQuality` as the single nightly grain-aging writer. For
  ordinary dry grain the actual writer is
  `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight`, because
  `advanceStoredCropQuality` exits when `storability` is undefined. The doc
  should name both writers or state that the agronomy sweep only owns lots
  with a storability record.

## Fix

In `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
call `storageQualityAtBinEntry(movedLot, handlingProfile.handling_class,
state.clock)` (import it from `./storage.ts` or a shared engine seam) on
every moved/remainder lot so the bin-entry date and handling class are
persisted by both storage entry paths. Add a regression test that harvests a
corn lot, calls `unload_grain`, advances two nights, and asserts
`grade === 'US No. 2'` after 40 stored days rather than staying `US No. 1`.

