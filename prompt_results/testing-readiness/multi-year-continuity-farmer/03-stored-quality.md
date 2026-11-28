# 03 — Stored quality across seasons

**Docs:** `lat.md/crop-operations.md#Aging stored quality`. **Source:** `engine/crop-quality.ts#advanceStoredCropQuality` (`:1005-1090`), `core/calendar.ts:94-101`. Evidence `S`,`R`.

## Mechanism

`advanceStoredCropQuality` computes `currentOrdinal = clock.yearIndex * 365 + clock.day` (`crop-quality.ts:1010`) — a **one-based** day ordinal — and ages lots by `currentOrdinal - storedOrdinal`, with flower-specific decay keyed on `lastFlowerDecayOrdinal`. Spoilage/shelf life are derived from that difference.

## Runtime probe (`R`)

```
absoluteRunDay(1,1) = 365   (zero-based: yearIndex*365 + day - 1)
cropDayOrdinal(1,1) = 366   (one-based: yearIndex*365 + day)
```

The two conventions are internally consistent today but differ by one at a year edge. See F-2.

## Verdict

**HELD with caveat.** Quality ages correctly within the module; cross-module ordinal comparison could shift a boundary by one day if the horizon constant changes.
