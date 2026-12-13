# Stage 4 - Shelf life and spoilage

**Prompt claim.** Verify `advanceProcessingNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 60-day life, so an old lot visibly loses value.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Spoilage share is 0.6 | `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` (`:295`) | source-verified | PASS |
| Night pass is live | `src/farmbench/engine/labor-system.ts:546` calls `advanceProcessingNight(next, clock)` inside `runNightDomainPasses` | source-verified | PASS |
| Ages from persisted production date | `now = yearIndex*365 + day`; `expiryOrdinal = producedYearIndex*365 + producedDay + shelfLifeDays` (`:1035-1041`) | source-verified | PASS |
| 60-day life comes from the batch | `shelfLifeDays: profile.shelfLifeDays + (packaged ? 7 : 0)` (`:903-904`) | source-verified | PASS |
| Expiry applies the 0.6 haircut | `valueCents * (1 - 0.6)` on the finished lot (`:1089-1098`) | source-verified | PASS |
| Write-down is posted and cash-neutral | ledger debits `losses`, credits `inventory` by the same amount (`:1058-1085`) | source-verified | PASS |
| One haircut only | `expired` filters `!batch.spoiled`; batch is stamped `spoiled: true` (`:1039-1041`, `:1104-1108`) | source-verified | PASS |
| Sale is blocked after expiry | `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` when `batch.spoiled` or `now >= expires` (`:533-548`) | source-verified | PASS |
| Disposal removes lot and batch, posts cost | `disposeExpiredFinishedGood` (`:1141-1215`) via `dispose_expired_finished_good` tool, once-keyed (`:1181-1188`) | source-verified | PASS - requires `batch.spoiled` (`:1157`) |
| Deadline notice before expiry | `PROCESSING_EXPIRY_WARNING_DAYS = 7`; `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batch>` (`:1042-1046`, `:1114-1125`) | source-verified | PASS |
| Expired notice after settlement | `NOTICE-VALUE-ADDED-EXPIRED-<batch>` (`:1128-1136`) | source-verified | PASS |
| Notice ids do not duplicate on replay | `recordNightNotice` keys by id and updates in place (`:354-395`) | source-verified | PASS |

## Trace

Night phase -> `runNightDomainPasses` -> `advanceProcessingNight` -> active batches (output lot still in inventory with positive quantity, `:629-639`) -> expired set (not already spoiled, `now >= expiry`) -> one `losses`/`inventory` ledger entry -> lot value x 0.4 and `batch.spoiled = true` -> deadline and settlement notices mirrored onto `state.scheduled` as non-payable rows. A sold or disposed output lot is pruned from the active set without clearing `batchSequence`, so ids never recycle (`:580-585`).

Committed test evidence (read, not run): `tests/unit/engine/value-added-processing.test.ts:193` "finished goods spoil once after their shelf life"; `tests/unit/engine/enh-flower-night-notices.test.ts:79` expiry notice once.

## Findings

None. The shelf-life loop is complete and single-shot. Residual book value (40%) can only leave via the disposal tool, which writes it off and charges `LOT_DISPOSAL_COST_CENTS`.
