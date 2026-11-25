# Stage 3 — Storage conditions (honey-humidity-storage)

**Status: working.** Warm/humid storage downgrades grade; cool storage crystallizes via persisted conditions.

## Design intent

`lat.md/livestock.md#Apiary` covers honey storage and grading; prompt §3.3 asks whether warm/humid storage downgrades and cool storage crystallizes honey.

## What works

- `dryStorageSuitability` (`src/farmbench/engine/apiary-quality.ts:206-261`) adds loss for temperature >30 °C (`:229-232`), humidity >65% (`:233-236`) and moisture >18.6% (`:237-240`), scaling by √days (`:241`). `apiaryStorageQuality` (`:299-352`) selects the worse of storage-projected and honey-intrinsic grade and returns `priceMultiplier`.
- Crystallization is derived in `apiaryStorageQuality` as `tempC < 10 && days > 90` (`:327,349`), so cool long storage drives the grade down.
- The daily tick persists `storageTempC`/`storageHumidityPct`/`storageDays`/`storedGrade`/`storageLossPct` on each colony (`src/farmbench/engine/bees.ts:1116-1165`), and `manage_bees action=storage` writes them and revalues honey lots (`registry-livestock-bees-storage.ts:58-79`).

## What is broken / missing

- The `days` accumulator advances once per tick (4/day) rather than per day (`apiary-quality.ts:282`), so the crystallization threshold and √days loss reach their caps ~4× faster than the calendar suggests.
- Crystallization in the *harvest* grade path is a caller-supplied flag (`registry-apiary-harvest.ts:168`), not derived from the persisted cool-storage state.

## How to fix

Increment `storageDays` only on the night tick (or divide by ticks-per-day), and derive `crystallized` in `harvestApiaryHoney` from `entry.storageTempC`/`storageDays` instead of `input['crystallized']`.
