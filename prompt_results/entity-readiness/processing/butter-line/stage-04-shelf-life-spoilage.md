# Stage 4 - Shelf life and spoilage

**Prompt claim.** Verify `advanceProcessingNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 45-day life, so an old lot visibly loses value.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Spoilage share 0.6 | `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (`:295`) | source-verified | PASS |
| Night caller | `src/farmbench/engine/labor-system.ts:546` inside `runNightDomainPasses` | source-verified | PASS |
| 45-day life from the batch | `shelfLifeDays: profile.shelfLifeDays` (`:903-904`); butter = 45 (`:77`) | source-verified | PASS |
| Expiry computed from persisted production date | `expiryOrdinal = producedYearIndex*365 + producedDay + shelfLifeDays` (`:1035-1041`) | source-verified | PASS |
| 60% haircut once | filter `!batch.spoiled`, lot value x 0.4, batch stamped `spoiled: true` (`:1039-1041`, `:1089-1108`) | source-verified | PASS |
| Cash-neutral write-down | `losses` debit / `inventory` credit, equal amounts (`:1058-1085`) | source-verified | PASS |
| Sale blocked after expiry | `finishedGoodSaleGate` (`:533-548`) -> `EXPIRED_PRODUCT` | source-verified | PASS |
| Disposal path | `disposeExpiredFinishedGood` (`:1141-1215`) once-keyed, requires `batch.spoiled` (`:1157`) | source-verified | PASS |
| 7-day deadline notice | `PROCESSING_EXPIRY_WARNING_DAYS` (`:300`), notice id per batch (`:1114-1125`) | source-verified | PASS |
| Expiry settlement notice | `NOTICE-VALUE-ADDED-EXPIRED-<batch>` (`:1128-1136`) | source-verified | PASS |
| Replay-safe notices | `recordNightNotice` id-keyed (`:354-395`) | source-verified | PASS |

## Trace

Night -> `advanceProcessingNight` -> active batches (`:629-639`) -> expired set -> one write-down posting -> lot/value and batch flags -> warning and settlement notices (also mirrored to `state.scheduled` as non-payable deadlines). At 45 days a butter batch is unsaleable and worth 40% of book until disposed; the disposal tool writes off the remainder and charges `LOT_DISPOSAL_COST_CENTS`.

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:193`.

## Findings

None. The spoilage loop is complete and single-shot.
