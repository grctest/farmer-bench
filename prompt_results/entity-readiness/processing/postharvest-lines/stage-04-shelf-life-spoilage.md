# Stage 4 - Shelf life and spoilage

`advancePostharvestNight` (called from Night) ages dated graded lots and applies the 0.6 spoilage share past their stamped shelf life.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| Executed | Night caller | `src/farmbench/engine/labor-system.ts:501` | Pass |
| Executed | `advancePostharvestNight` | `src/farmbench/engine/postharvest.ts:676-742` | Pass |
| Effective | 0.6 haircut | `postharvest.ts:700-706,730-740` | Pass |
| Settled | losses/inventory ledger | `postharvest.ts:707-726` | Pass |
| Once | `gradedSpoiled` guard | `postharvest.ts:683` | Pass |

## Trace

- Expiry uses `gradedAtYearIndex*365 + gradedAtDay + gradedShelfLifeDays`, where shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`postharvest.ts:680-697,185`).
- The write-down is cash-neutral and marks `gradedSpoiled: true` (`postharvest.ts:727-741`).
- Reuse of `SHELF_LIFE_SPOILAGE_SHARE` (0.6) is imported from value-added processing (`postharvest.ts:40-41`).

## Verdict

Fully functional. Note that the shelf-life constant is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, not `POSTHARVEST_PROCESSING_WINDOW_DAYS` (see PH-B).
