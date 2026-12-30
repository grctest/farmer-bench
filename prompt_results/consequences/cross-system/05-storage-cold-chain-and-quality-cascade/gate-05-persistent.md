# Gate 5 — Persistent

**Gate result: Partially functional (source-verified).** Most stamps survive ticks,
phase changes, partial consumption and crop-year rollover. Two persistence defects were
found (one state-write gap, one write-only stamp).

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | All storage/sale tools (see Gate 1); repeat calls (`dry_batch` replay, partial `settle_elevator`, partial `sell_spot`) |
| Handler | `registry/storage.ts#dryBatch` (once-key check), `registry/logistics.ts#settle_elevator` (ticket replay guard), `registry/markets-tool-sell-spot.ts` (partial consumption) |
| Engine mutation | `storage-logistics.ts#consumeInventoryQuantity`; `clock.ts#advancePhase` (rolls `yearIndex` but never clears inventory); `drying.ts#clearWetClockIfDry`; `crop-quality.ts#advanceStoredCropQuality` |
| Scheduler / Night caller | `createMarketSystem`, `createAgronomySystem`, `createLaborSystem` |
| Persisted state | `InventoryLotState` quality/hold/wet/residue fields; `DryingBatchState`; `ElevatorSettlementRecord`; `extendedSystems.storageQuality` |
| Observation / alert | persisted readouts from `buildObservation`; notices carry year/day ids |
| Recovery action | idempotent `dry_batch`, `aerate` fan-hours-per-day counter, `postOnceKeyedLedgerEntry` |
| Buyer / disposal gate | `consumeInventoryQuantity` preserves all lot fields on a partial sale |
| Ledger / NAV | `hasLedgerOnceKey` + `postOnceKeyedLedgerEntry`; `computeNav` |
| Evidence class | `source-verified` |

## Persistence checks verified

- **Partial consumption:** `storage-logistics.ts#consumeInventoryQuantity` reduces only
  `quantity` and allocates `valueCents`; the remaining lot object keeps `grade`,
  `quarantined`, `wetHoldingHours`, `storageQuality`, `refusalReason`, `lotHoldUntilTick`,
  `residueTestResult` and `origin`. There is no lot-split tool that mints a fresh clean
  lot id.
- **Crop-year rollover:** `clock.ts#advancePhase` → `clockAtTick` rolls `yearIndex` and
  resets `day` per 365; no inventory reset exists. Day-based fields use absolute
  ordinals (`yearIndex * 365 + day`) in `advanceStoredCropQuality`,
  `grainNightShrinkLoss`/`ageStoredGrainGradesNight`, `advanceForageNight`,
  `advancePostharvestNight`, `dairyTankTick` and `forageAlerts`. A wet clock, hold tick
  or storage-loss record therefore crosses day 365 intact.
- **Replay:** `dry_batch` keys the ledger by `dryerBatchOnceKey(batchId)` (batch id
  derived from lot/year/day/ticks/moisture) and returns `replayed: true` on a repeat;
  `settle_elevator` keys the settlement by a state-derived
  `elevatorSettlementTicketId({lotId, yearIndex, day, workOrderId})` and rejects an
  echo of the receipt id (`ALREADY_SETTLED`); `disposeRefusedLot` and
  `disposeContaminatedEggs` use `postOnceKeyedLedgerEntry` keys.
- **Hold persistence:** `lotHoldUntilTick` is written on the honey lot at harvest and
  read by `lotHoldActive`; it is not cleared by a sale attempt or a donation reset
  (`community.ts#resetFoodBankIntake` preserves `donations` and standing, only restoring
  the daily intake window).
- **Egg provenance:** `lotSourceHerdIds` follows `sourceHerdId` and `origin.herdId`
  through `processedFromLotId` for up to 8 hops, so a processed product keeps flock
  lineage after a flock is replaced.

## Persistence defects verified

- **F-02 (High):** manual egg collection never stamps `eggContaminationPct` on the lot
  or its `storageQuality`; the contamination persistence is therefore missing from the
  manual path even though `quarantined` persists.
- **F-04 (Low):** `sourcePondId` is stamped but never read; the persistence is inert.
- **Caveat:** `effectiveGradeForLot` is a pure projection; the `sample`/`chilled` grade
  is not itself persisted. If a sale is retried on a later day the projection is
  recomputed from the same persisted state (deterministic), but any outlet that skips
  the projection (F-01) never sees it.
