# Stage 4 — Shelf life and spoilage

Gate result: **Pass (source) with friction** — Night ages the stock and applies the 0.6
haircut once; disposal is gated.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Shelf life 180 days | `PROCESSING_LINES.freezing.shelfLifeDays = 180`; stored on `ProcessingBatchState.shelfLifeDays` | source-verified |
| Spoliage share 0.6 | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:299`) | source-verified |
| Night caller | `src/farmbench/engine/labor-system.ts:565` inside `runNightDomainPasses` (night phase) calls `advanceProcessingNight` | source-verified |
| Night function | `advanceProcessingNight` (`value-added-processing.ts:1299`) | source-verified |
| Expiry math | `now = yearIndex*365 + day`; expires at `producedYearIndex*365 + producedDay + effectiveShelfLifeDays` | source-verified |
| 0.6 write-down | `lot.valueCents → round(lot.valueCents × (1 − 0.6))` = 40 % retained; `batch.spoiled = true` | source-verified |
| Cash-neutral post | ledger debit `losses`, credit `inventory` for the write-down (`postLedgerEntry`) | source-verified |
| Single-shot | only `!batch.spoiled` batches are selected; after the pass `spoiled` is true so a repeat Night writes nothing more | source-verified |
| Expiry notices | `NOTICE-VALUE-ADDED-EXPIRED-<batchId>` (`VALUE_ADDED_BATCH_EXPIRED`, enabling `dispose_expired_finished_good`); deadline notices `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batchId>` (`VALUE_ADDED_EXPIRY_DEADLINE`, enabling `sell_direct`) mirrored into `state.scheduled` | source-verified |
| Disposal tool | `dispose_expired_finished_good` (`tools/registry/value-added-processing.ts:326`), phase `M/A/E` → `disposeExpiredFinishedGood` (`value-added-processing.ts:1413`) | source-verified |
| Disposal ledger | debit `losses` (book value + `LOT_DISPOSAL_COST_CENTS`), credit `inventory` (book value), credit `cash` (disposal cost); once-keyed `value-added-expired-disposal:<lotId>` | source-verified |
| Disposal precondition | refuses `PRECONDITION_FAILED` until `batch.spoiled === true` → **FRZ-07** | source-verified |
| Storage-condition multiplier | `finishedShelfLifeMultiplier` / `effectiveShelfLifeDays` scale shelf life 1.5/1.2/0.75 by structure temperature — **unreachable for `processed_*` kg lots (FRZ-11)** | source-verified |

## Trace

- **Public tool/action**: `dispose_expired_finished_good { lotId }` (also routes graded
  post-harvest lots to `disposeExpiredGradedLot` by id suffix `-GRADED`).
- **Registration**: order 146.3, domain `markets`, phase `M/A/E`, one entry.
- **Availability predicate**: phase `M/A/E`; no state gate.
- **Handler**: `dispose_expired_finished_good` → `disposeExpiredFinishedGood`.
- **Engine mutation**: removes the finite lot and its batch; posts the disposal ledger.
- **Scheduler/Night caller**: `runNightDomainPasses` → `advanceProcessingNight`.
- **Persisted state/invariants**: `batches[].spoiled` is boolean (validated);
  `assertValueAddedState` checks `processedKg` ≥ 0 and batch id uniqueness.
- **Observation/alert**: `valueAddedAlerts#value_added:spoilage` after `spoiled`; pending
  expiry alert within 7 days; `get_value_added_status` reports `spoilageSharePct` 60 and
  `spoiled: true` + enabling tool after the Night.
- **Ledger/NAV**: the write-down reduces inventory and books a matching loss, so NAV and the
  ledger stay reconciled; disposal posts the remaining write-off plus the 2,500¢ disposal charge.

## Notes / defects

- **FRZ-07**: `finishedGoodSaleGate` treats `now >= expires` as `EXPIRED_PRODUCT`, and
  `get_value_added_status` reports `expectedRevenueCents: 0` / `spoilageSharePct: 60` on that
  day, but `disposeExpiredFinishedGood` accepts only `batch.spoiled === true` (set by the
  following Night). A lot can therefore be unsellable but not yet disposable for one phase.
- **FRZ-11**: no public tool assigns `storageStructureId` to a `processed_*` kg lot (grain/root
  storage reject those units; `hold_flowers` accepts ornamental bunches only), so the
  `finishedShelfLifeMultiplier` branch is dead; only `packaged` (+7 days) moves effective life.
- **FRZ-06**: the `state.scheduled` deadline mirrors created by `recordNightNotice` are never
  removed when the lot is sold or disposed; `scheduledDeadline` does not check batch liveness.
