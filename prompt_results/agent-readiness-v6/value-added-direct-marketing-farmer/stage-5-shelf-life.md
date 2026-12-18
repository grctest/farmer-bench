# Stage 5 - Shelf life and Night

## Question
Does the shared owner-only Night pass age finished goods and graded lots once, persist dated shelf life, post the matching write-down, keep spoiled goods observable, and prevent a second haircut or a sale-gate bypass?

## Public surface traced

| Element | Value-added finished goods | Post-harvest graded lots |
|---|---|---|
| Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` line 533 -> `value-added-processing.ts#advanceProcessingNight` 1196-1305 | same function line 535 -> `postharvest.ts#advancePostharvestNight` 739-794 |
| Expiry authority | `batch.producedYearIndex x 365 + producedDay + shelfLifeDays` (1204-1208), same ordinal as `finishedGoodSaleGate` (637-640) | `gradedLotExpiryDay` (`value-added-processing.ts` 428-443) from the three stamps written by `processHarvestLot` (656-659) |
| One-time guard | `!batch.spoiled` filter; the batch is marked `spoiled: true` | `graded.gradedSpoiled === true` filter; the lot is stamped `gradedSpoiled: true` |
| Haircut | `SHELF_LIFE_SPOILAGE_SHARE` = 0.6; lot value becomes 40% | same
| Posting | cash-neutral `losses` debit / `inventory` credit equal to the haircut | same |
| Sale gate | `finishedGoodSaleGate` -> `EXPIRED_PRODUCT` when spoiled or past expiry | `gradedLotSaleGate` -> `EXPIRED_PRODUCT` |
| Alerts | `valueAddedAlerts` (pending expiry within 7 days, spoiled count) and `postharvestAlerts` | same fan-in in `observe-views.ts:5074-5075` |
| Recovery | `dispose_expired_finished_good` -> `disposeExpiredFinishedGood` (requires `batch.spoiled`) | same tool -> `disposeExpiredGradedLot` (expired is enough)

## Trace
1. Night runs only in the night phase, on the farm state after other passes.
2. Active batches are those whose output lot still exists with positive quantity (`activeProcessingBatches` 721-731). Already-spoiled batches are excluded from `expired`, so the haircut cannot repeat; the second Night sees 40% value and skips.
3. For each newly expired batch the lot is haircut once and the batch is flagged; the ledger entry is exactly balanced (`losses` debit = `inventory` credit = sum of per-lot haircuts). NAV inventory falls by the same amount, so profit is unaffected by an unbalanced write-down.
4. A 7-day warning window emits `VALUE_ADDED_EXPIRY_DEADLINE` (or `VALUE_ADDED_CURE_DEADLINE` for curing), and the settled batch emits `VALUE_ADDED_BATCH_EXPIRED` with `dispose_expired_finished_good` as the enabling tool. `recordNightNotice` keys each id to the event so repeated Nights update one row and mirror `dueYearIndex`/`dueDay` into `state.scheduled` (348-389).
5. Post-harvest Night does the same for any lot carrying dated graded stamps; a lot already stamped spoiled is skipped.
6. Spoiled goods remain in inventory (40% book value) and are still listed by `get_value_added_status`/`get_postharvest_status` with a `spoiled` flag and enabling tool, so they are observable until disposal.

## Storage conditions
Finished-good shelf life is a fixed profile value plus 7 days for packaging (`PACKAGED_SHELF_LIFE_BONUS_DAYS`); it is not coupled to a cooler, bin, temperature or humidity. Graded lots are always 7 days. There is no storage-condition gate on either lifecycle, so a butter batch in a cooler and one on a bench expire on the same day. This is a partial mechanic rather than a broken one (no caller can extend it).

## Recovery friction
`disposeExpiredFinishedGood` refuses unless `batch.spoiled === true` (1324), while the sale gate already refuses an expired lot (`now >= expiry`) before the next Night marks it. Between expiry day and the following Night the lot is unsaleable and not disposable; after the Night it is. `disposeExpiredGradedLot` uses `gradedLotExpired` instead, so the two disposal arms of the same tool have different preconditions. The disposal itself posts a once-keyed balanced entry (`value-added-expired-disposal:<lot>` / `postharvest-expired-disposal:<lot>`) and removes the lot and batch.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Night is inside the shared pass; notices and status expose the state | source-verified |
| Reachable | Pass | owner farm, night phase | source-verified |
| Executed | Pass | `runNightDomainPasses` calls both functions | source-verified |
| Effective | Pass | 60% value haircut persists and the sale gate reads it | source-verified |
| Observable | Pass | alerts, notices with due dates, status rows | source-verified |
| Recoverable | Partial | disposal blocked until Night marks the batch spoiled | source-verified |
| Settled and durable | Pass | balanced cash-neutral entry; `spoiled` flag survives the next tick/year | source-verified |
| Repeatable | Pass | second Night does not haircut again | source-verified |

## Findings raised here
- VA-05 (Low): expired-but-not-yet-spoiled finished goods cannot be disposed until the next Night, the two disposal arms use different preconditions, and two outlets name the wrong enabling tool on expiry.
- VA-09 (Low): finished-good shelf life ignores storage conditions.
