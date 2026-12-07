# Stage: quality decay

Design intent: `advanceForageNight` must downgrade the lot from persisted moisture and storage type.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `qualityPct` on the lot, surfaced in status. |
| Reachable | Yes | every non-depleted lot. |
| Executed | Yes | quality recomputed each Night (`src/farmbench/engine/forage.ts:798-812`). |
| Effective | Partial | `-1` only when `roll < dailyLossRate` (~0.13%/day field, ~0.017%/day barn); `-2` when heating. |
| Observable/recoverable | Yes | `heatingRisk`, `unsaleable`. |
| Settled/durable | Yes | persisted on the lot. |
| Repeatable/economical | Yes | per-night. |

## Per-stage trace

- **Engine mutation:** `qualityPct = max(30, qualityPct - (roll<dailyLossRate?1:0) - (heating?2:0))` (`:798-804`).
- **Storage-type channel:** only through `dailyLossRate`, which is the same tiny fraction used for mass loss.
- **Moisture channel:** `heating = moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (`:798`), which applies `-2`/night and marks unsaleable below 60.
- **Analog path:** `advanceStoredCropQuality` computes the cumulative storage loss and may downgrade the grade, but for `nightlySpoilageOwned` forage lots it deliberately does not touch quantity/value (`src/farmbench/engine/crop-quality.ts:1333-1365`).
- **Ledger/NAV:** quality does not directly reprice the lot in `advanceForageNight`; value moves through mass loss and sale pricing.
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- **Evidence class:** source-verified.

## Notes

A field-stack lot at safe moisture loses one quality point in expectation about every 2 years; the storage-type-driven downgrade is effectively inert. F-M1.
