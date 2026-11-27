# 03 — Stored quality across seasons

**Result: HELD with caveat. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/crop-operations.md#Hauling and storage`, `lat.md/crops.md#Crop quality and rotation memory`: stored lots age, spoil and carry shelf life across years.

## Observed implementation

- `src/farmbench/engine/crop-quality.ts:1005-1010` — `advanceStoredCropQuality(lots, clock, structures)` computes `currentOrdinal = clock.yearIndex * 365 + clock.day` and maps every lot with a `storageQuality` record; flower lots use persisted `storedYearIndex`/`storedDay` with vase-life decay (`:1019-1025`).
- `src/farmbench/engine/observe.ts:375-412` — observation derives storage age from `quality.storedYearIndex ?? clock.yearIndex` and `storedDay ?? clock.day`, clamps overrun and publishes root-holding alerts with enabled tool references (`:365-374`).

## Caveat (F-2)

The ordinal convention in `crop-quality.ts:1010` is `yearIndex*365 + day` (one-based day), while the canonical `absoluteRunDay` (`core/calendar.ts:101`) is `yearIndex*365 + day - 1`. The lot-side stored ordinal is read from persisted fields, so a mixed-convention comparison could shift shelf-life boundaries by one day at a year edge. This is a source-level consistency risk, **not** a confirmed defect — no seeded multi-year storage probe was run.
