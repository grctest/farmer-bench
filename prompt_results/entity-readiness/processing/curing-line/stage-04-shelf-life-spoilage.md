# Stage 4 - Shelf life and spoilage

**Prompt claim.** Verify `advanceProcessingNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 90-day life, so an old lot visibly loses value.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Spoilage share 0.6 | `value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (`:295`) | source-verified | PASS |
| Night caller | `labor-system.ts:546` | source-verified | PASS |
| 90-day life from the batch | `profile.shelfLifeDays` (`:903-904`); curing 90 (`:136`) | source-verified | PASS |
| Expiry from persisted production date | `producedYearIndex*365 + producedDay + shelfLifeDays` (`:1035-1041`) | source-verified | PASS |
| One 60% haircut | `!batch.spoiled`; lot x 0.4; batch `spoiled: true` (`:1039-1041`, `:1089-1108`) | source-verified | PASS |
| Cash-neutral write-down | `losses`/`inventory` (`:1058-1085`) | source-verified | PASS |
| Sale blocked after expiry | `finishedGoodSaleGate` (`:533-548`) | source-verified | PASS |
| Disposal | `disposeExpiredFinishedGood` (`:1141-1215`), once-keyed, requires spoiled (`:1157`) | source-verified | PASS |
| Cure-deadline notice | `batch.kind === 'curing'` -> `VALUE_ADDED_CURE_DEADLINE` with due day (`:1114-1125`) | source-verified | PASS |
| Settlement notice | `NOTICE-VALUE-ADDED-EXPIRED-<batch>` (`:1128-1136`) | source-verified | PASS |
| Replay-safe notices | `recordNightNotice` (`:354-395`) | source-verified | PASS |

## Trace

Night -> `advanceProcessingNight` -> active batches -> expired set -> one write-down -> lot value and batch flag -> cure-deadline (within 7 days) and settlement notices, mirrored to `state.scheduled` as non-payable deadlines. The cure-deadline branch is specific to the curing line and is covered by a committed test (`tests/unit/engine/enh-flower-night-notices.test.ts:118`, read not run).

## Findings

None. Complete and single-shot.
