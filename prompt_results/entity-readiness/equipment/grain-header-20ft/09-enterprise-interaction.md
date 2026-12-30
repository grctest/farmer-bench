# 9. Interaction with crops, livestock and storage

## Scope

Harvested grain carries crop identity, moisture, grade and header loss; bin
capacity and wet holding gate it; mismatch is a real 18% loss; no duplication
between bin and ration.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Combine loss debits integer bushels | `combineLossFromSettings` (`harvest.ts:361`) → `harvestToInventory` (`harvest.ts:828`) `Math.round(harvestedQuantity * (1 - loss/100))`; `applyCombineLoss` (`machinery-system.ts:1571`) floors quantity and skips if `combineLossApplied` | source-verified | pass |
| Lot carries crop identity/moisture/grade | `harvestToInventory` sets `productId`, `moisturePct`, `testWeight`, grade via `harvestGradeForCrop`; `effectiveGradeForLot` prices all outlets | source-verified | pass |
| Full bin gates harvest with a real code | `crop-completion-harvest.ts:772-815`: `BIN_FULL`, order requeued, stand intact; storage tools use `UNSAFE_STORAGE` | source-verified | pass |
| Unsafe storage is gated | `storageCapacityAvailable` gates grain bins and root storage with `UNSAFE_STORAGE` in `registry/storage.ts` | source-verified | pass |
| Wet holding clock starts | `withWetHoldingClockAtHarvest` (`drying.ts:1795`) called at `crop-completion-harvest.ts:1689`; `advanceWetHoldingClocks` runs in `market-system.ts:548` | source-verified | pass |
| `binEntryAllowed` does not gate produce intake | `binEntryAllowed` is confined-space human safety; intake is `storageCapacityAvailable` | source-verified | pass |
| Header mismatch is 18% real loss | `headerMismatchOutcome` (`harvest.ts:460`) `HEADER_MISMATCH_LOSS_PCT = 18`, `HEADER_MISMATCH_DOCKAGE_RATE = 0.05`; `harvestToInventory` reduces quantity and applies dockage via `harvestMismatch` | source-verified | pass |
| Mismatch is refused unless acknowledged | `headerCompatibilityForCrop` / `headerMismatchAtOrder` refuse; `mismatchOverride: true` stamps `headerMismatch` | source-verified | pass |
| No grain duplication between bin and ration | Inventory lots are debited when fed or sold; `sell_spot`/`settle_elevator` consume the lot; livestock feed uses the same inventory mutation | source-verified | pass |

## Full trace

- **Exposed tools:** `harvest_crop`, `store_grain`, `sell_spot`,
  `settle_elevator`, `get_storage_status`, `manage_storage`.
- **Handler:** `registry-work-order-harvest.ts` records settings/header;
  `crop-completion-harvest.ts` settles the lot; `registry/storage.ts` transfers.
- **Engine mutation:** `harvestToInventory` mints the lot; `applyCombineLoss`
  haircuts an un-stamped lot; `applyHaulWorkOrder`/`transferGrainLot` preserve
  the quality record; `advanceWetHoldingClocks` increments the clock.
- **Scheduler/Night:** harvest completion runs on the work-order completion
  hook; `createMarketSystem` runs wet-holding and risk indexes each Night.
- **Persisted state:** lot `productId`, `quantity`, `unit`, `valueCents`,
  `moisturePct`, `qualityGrade`/`storageQuality`, `wetHoldingHours`,
  `wetHoldingLimitHours`, `combineLossApplied`.
- **Observation/alert:** `get_storage_status`; `storage:aeration:<lot>` alert;
  `BIN_FULL` and `COMBINE_SETTINGS_LOSS` notices.
- **Ledger/NAV:** harvest increases inventory/NAV; sales credit cash and debit
  inventory; fed grain is debited from inventory.
- **Evidence class:** source-verified.

## Stage verdict

**Fully functional (source-verified).** Loss accounting, grading, capacity
gating, wet holding and mismatch pricing are live and idempotent.
