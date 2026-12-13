# Stage 4 - Shelf life and spoilage

**Prompt claim.** Verify `advanceProcessingNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 180-day life, so an old lot visibly loses value.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Spoilage share 0.6 | `value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (`:295`) | source-verified | PASS |
| Night caller | `labor-system.ts:546` | source-verified | PASS |
| 180-day life from the batch | `profile.shelfLifeDays` (`:903-904`); freezing 180 (`:113`) | source-verified | PASS |
| Expiry from persisted production date | `producedYearIndex*365 + producedDay + shelfLifeDays` (`:1035-1041`) | source-verified | PASS |
| One 60% haircut | `!batch.spoiled`; lot x 0.4; batch `spoiled: true` (`:1039-1041`, `:1089-1108`) | source-verified | PASS |
| Cash-neutral write-down | `losses`/`inventory` (`:1058-1085`) | source-verified | PASS |
| Sale blocked after expiry | `finishedGoodSaleGate` (`:533-548`) | source-verified | PASS |
| Disposal | `disposeExpiredFinishedGood` (`:1141-1215`), once-keyed, requires spoiled (`:1157`) | source-verified | PASS |
| 7-day warning notice | `:300`, `:1114-1125` | source-verified | PASS |
| Settlement notice | `:1128-1136` | source-verified | PASS |
| Replay-safe notices | `recordNightNotice` (`:354-395`) | source-verified | PASS |

## Trace

Night -> `advanceProcessingNight` -> active batches -> expired set -> one write-down -> lot value and batch flag -> notices. A freezing batch spans 180 days (half a year); the ordinal arithmetic is monotonic across the year boundary. After expiry the lot is unsaleable and worth 40% of book until disposed.

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:193`.

## Findings

None. Complete and single-shot.
