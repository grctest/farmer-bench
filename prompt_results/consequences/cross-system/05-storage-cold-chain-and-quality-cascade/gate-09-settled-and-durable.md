# Gate 9 — Settled and durable

**Gate result: Passes (source-verified) for the audited paths.** Lot removal, fees,
receivables, liabilities and NAV post once under the engine's once-key rules and
survive replay; no numeric run was probed.

## Complete trace tuple

| Component | Source |
|---|---|
| Public tool/action | `dry_batch`, `aerate`, `clean_bin`, `refuel_dryer`, `process_harvest_lot`, `settle_elevator`, `sell_spot`, `sell_direct`, `sell_product`, `sell_forage`, `donate_product`, `trade_with_neighbour`, `dispose_*` |
| Registration / availability | Tool registry groups + `availableToolsForState` |
| Handler | `registry/storage.ts`, `registry/logistics.ts`, `registry/markets-tool-sell-spot.ts`, `registry/market-channels.ts`, `registry/markets.ts`, `registry/community.ts` |
| Engine mutation | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`; `storage-logistics.ts#consumeInventoryQuantity` |
| Scheduler / Night caller | `market-system.ts#postMarketRealizedLoss` (storage/heating); `advancePostharvestNight` (shelf-life write-down); `advanceForageNight` (spoilage/combustion); `resolveProcessingPickups` (processor payment + missed-pickup write-off) |
| Persisted state (settlement truth) | `InventoryLotState.quantity`/`valueCents`; `dryingFeePaidCents`; `dryer.fuelGallonsAvailable`; `accountBalanceCents(ledger,'cash')`; `LedgerPosting` + once-key set; `elevator.settlements` |
| Observation / alert | `POSTHARVEST_SHELF_LIFE` write-down notice; `WET_HOLDING_LIMIT`/`SILO_HEATING`; `PROCESSOR_PICKUP_MISSED` with written-off amount |
| Recovery action | `postOnceKeyedLedgerEntry` and `postLedgerEntry` replay guards |
| Buyer / disposal gate | refused lot disposal is once-keyed |
| Ledger / NAV | `computeNav` (holding) and `forcedLiquidationNav`; `refusedLotNavHaircutCents`; `npcCapacityNavAdjustmentCents` separate |
| Evidence class | `source-verified` |

## Settlement checks verified

- **Drying (`dry_batch`):** the dryer fee is posted once via
  `postOnceKeyedLedgerEntry(dryerBatchFeeOnceKey(batchId))` as `storage`/`cash`; the fuel
  is posted once via `dryerBatchOnceKey(batchId)`; a repeated call for the same batch
  returns `replayed: true` and posts nothing. `dryGrainLot` also records
  `dryingFeePaidCents` so `settle_elevator`'s `wetLotSettlementAdjustment` credits the
  already-paid charge at most once (`dryingFeeAlreadyPaidCents = min(gross, claimed)`).
- **Aeration:** `aerateGrainLot` posts `utilities`/`cash` with a per-lot daily fan-hour
  counter (`AERATION_MAX_FAN_HOURS_PER_DAY`) so repeated calls cannot re-buy one day's
  fan charge.
- **Elevator:** `settle_elevator` computes a state-derived ticket id; a replay with the
  same lot id or an echoed receipt id returns `ALREADY_SETTLED` before any lookup or
  posting. Partial settlements add a `-Q<bu>-N<n>` suffix so a genuine second partial is
  distinct, while an identical retry hits the same key. A partial settlement leaves the
  lot alive via `consumeInventoryQuantity` with `valueCents` reduced.
- **Forage / post-harvest:** `advanceForageNight` posts a balanced
  `losses`/`inventory` entry for spoilage and combustion; `advancePostharvestNight` posts
  a balanced `losses`/`inventory` entry only when a lot first expires (`gradedSpoiled`
  guard). `disposeExpiredGradedLot` uses `postOnceKeyedLedgerEntry`.
- **Disposal:** `disposeRefusedLot`/`disposeContaminatedEggs` post a once-keyed
  `losses`/`cash` charge; a repeated call finds the once key and returns `posted: false`
  without a second debit. `lotDisposalCostCents` is bounded by 2,500..50,000 c and
  quantity-scaled.
- **NAV:** `computeNav` sums `inventory` at `lot.valueCents` less
  `refusedLotNavHaircutCents`; the haircut uses `lotGradeHoldQuarantineBlock` (100% for
  `UNSOUND_LOT`, 50% for other blocks, skipping `RESIDUE_HOLD_ACTIVE` to avoid double
  count with `residueComplianceCents`). `forcedLiquidationNav` is a separate mark.
- **Pickup misses:** `market-system.ts` writes a once-keyed
  `PROCESSING-MISSED-PICKUP:<itemId>:<count>` `losses`/`receivables` entry and the
  processor payment is a once-keyed `PROCESSING-PAYMENT:<itemId>` entry.

## Caveats

- F-01 means the NAV haircut does not see the live `effectiveGradeForLot` `sample`
  ceiling; a `sample` lot is only haircut if `grade`/`refusalReason` was persisted.
- No probe verified ledger counts or balances; all of the above is source-derived.
