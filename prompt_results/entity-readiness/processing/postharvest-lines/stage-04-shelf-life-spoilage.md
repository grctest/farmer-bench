# Stage 4 - Shelf life and spoilage

**Prompt claim.** Verify `advanceProcessingNight` (called from `labor-system.ts`) ages stock and applies `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 7-day window-day life, so an old lot visibly loses value.

**Stage verdict: Present (via `advancePostharvestNight`; the 7 days are the graded shelf life, not the processing window).**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Night pass is live | `src/farmbench/engine/labor-system.ts:547` calls `advancePostharvestNight(next, clock)` | source-verified | PASS |
| Ages from persisted graded stamps | `gradedAtYearIndex*365 + gradedAtDay + gradedShelfLifeDays` (`postharvest.ts:680-697`) | source-verified | PASS |
| Life is 7 days | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`:185`) stamped on the lot (`:590-593`) | source-verified | PASS |
| Spoilage share 0.6 | imported `SHELF_LIFE_SPOILAGE_SHARE` from `value-added-processing.ts:295` | source-verified | PASS |
| One haircut | `gradedSpoiled === true` skip (`:683`), stamp at `:737` | source-verified | PASS |
| Cash-neutral write-down | `losses`/`inventory` posted (`:700-726`) | source-verified | PASS |
| Visible value loss | lot `valueCents` x 0.4 (`:730-739`) | source-verified | PASS |
| Sale blocked after expiry | only at `sell_direct`/community (`gradedLotSaleGate`, see stage 5) | source-verified | PARTIAL - PH-01 |
| Disposal at posted cost | `disposeExpiredGradedLot` (`:745-824`) requires `gradedSpoiled` (`:760-767`), once-keyed ledger (`:772-797`), removes lot | source-verified | PASS |
| Status/alert discloses expiry | `get_postharvest_status` gradedLots (`crop-animal-expansion.ts:166-197`); `postharvestAlerts` (`observe-alerts.ts:2210-2265`) | source-verified | PASS |
| Replay-safe | one-keyed disposal; `gradedSpoiled` flag | source-verified | PASS |

## Trace

Night -> `advancePostharvestNight` -> every inventory lot with graded stamps not already spoiled and `now >= gradedAt + shelfLife` -> one inventory/loss write-down -> lot value x 0.4 and `gradedSpoiled: true`. `dispose_expired_finished_good` routes `-GRADED` ids to `disposeExpiredGradedLot`, writes off the remainder and charges `LOT_DISPOSAL_COST_CENTS` once. Note the prompt's phrase "7-day window-day life": the capacity window (`POSTHARVEST_PROCESSING_WINDOW_DAYS`) is not the shelf life; the shelf life is the separate `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` constant.

## Findings

- PH-01 (High): the expiry is not enforced at the spot/elevator/logistics outlets (stage 5).
