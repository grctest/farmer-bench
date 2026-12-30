# 04 — Drying recovery: does drying restore grade and therefore price?

## What `grainGradeAfterDrying` actually does

`src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` has one job: it
regrades a **`high moisture`** lot, not an aged lot.

```ts
if (grade !== 'high moisture') return grade ?? null;
...
if (moisturePct <= safeMoistureMaxPct) return 'US No. 1';
if (moisturePct <= 15) return 'US No. 2';
if (moisturePct <= 18) return 'US No. 3';
return grade;
```

Arithmetic probe (`probes/probe-quality-arithmetic.ts`, seed-independent):

```json
"aged_us3_to_12pct": "US No. 3",
"aged_sample_to_12pct": "sample",
"high_moisture_to_12pct_sorghum": "US No. 1",
"high_moisture_to_16pct": "US No. 3",
"malting_to_12pct": "malting"
```

So drying **cannot** repair a grade lost to storage days. A `US No. 3` lot that
came from 80+ stored days stays `US No. 3` after `manage_storage action=dry`.

## What drying does change

`src/farmbench/tools/registry/storage.ts#dryBatch` (action `dry`/`dry_batch`)
calls `src/farmbench/engine/drying.ts#dryGrainLot`, which:

1. recalculates quantity for the removed moisture (scale shrink) and reprices
   at the pre-dry per-bushel value;
2. resets `storageQuality.storageLossPct` to `0` (`clearedStorageLoss`, line
   ~910);
3. resets the aging clock `storedYearIndex`/`storedDay` to the drying day
   (line ~1415: *"Drying reconditions the grain, so the storage-quality aging
   clock restarts at the drying day"*).

The reset of `storageLossPct` is a real cash change because
`src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock` (called
from `settledLotPriceCents` line ~854) applies the persisted `storageLossPct`
to **every** lot that carries `storageQuality`, not only roots. The
settlement-math probe shows:

| Settlement input | `priceCentsPerUnit` (base 460, standing 70) |
|---|---|
| `US No. 3`, no storage loss | 446 |
| `US No. 3`, `storageLossPct: 0.10` | 401 |
| `US No. 3`, `storageLossPct: 0` (dry reset) | 446 |

So drying recovers the **storage-loss dock** and pauses future aging, but not
the **grade haircut** (the 23 c/bu at base 460 between US No. 1 and US No. 3).

## Defects found

- **The stated "drying recovery" leg is incomplete / misleading (high).**
  `grainGradeAfterDrying` only reads `'high moisture'`; the stored-quality
  ladder in `grainGradeAfterStorageDays` has no inverse. If the design intent
  (and the tool narrative) is that reconditioning restores aged grade, the
  mechanic is missing. At minimum, the docs/tool description should say
  drying recovers moisture grade and the storage-loss dock, not storage age.
- **Clock reset without grade recovery is internally inconsistent (medium).**
  `dryBatch` restarts `storedYearIndex`/`storedDay` to today because,
  according to the comment, *"otherwise the Night aging pass re-applies the
  pre-drying elapsed days and undoes the recovered grade."* No recovered grade
  exists for aged grain: the lot keeps `US No. 3` and now carries a fresh
  clock, so from then on it cannot reach `sample` for another 80 days even
  though the engine has no field recording that the old grade came from age.
  Either the grade should be re-derived monotonically (`max(storedGrade,
  ladder-from-new-clock)`), or the clock reset should be dropped.
- **Aeration path also uses `grainGradeAfterDrying`** (`aerateGrainLot`, line
  2511) and reprices with `gradeValueRetention` — same limitation: it repairs
  moisture grade only, never aged grade.

## Fix

If reconditioning is meant to restore aged grade, add a bounded reversal in
`src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` / a new
`grainGradeAfterReconditioning(lot, moisturePct)` that steps the lot up the
same ladder by the storage days cleared by the dry, and have
`src/farmbench/tools/registry/storage.ts#dryBatch` call it. Otherwise correct
the docs and stop resetting `storedYearIndex/storedDay` so an aged grade stays
consistent with its clock.

