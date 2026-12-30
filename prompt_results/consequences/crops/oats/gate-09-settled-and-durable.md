# Gate 9 — Settled and durable

Verdict: **Functional.** Seed bushels, N, fuel, drying, inventory, straw,
receivables, liabilities and NAV post exactly once and survive replay and year
rollover; invariants run per tick.

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon
(730-day rollover). Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `fertilise_field`, `spray_field`, `store_grain`, `manage_storage`, `sell_spot`/`sell_direct`/`settle_elevator`, `end_phase`/`end_day`, `advance_one_day`. |
| Registration and availability predicate | `TOOL_REGISTRY`; phases per tool; `assertStateInvariants` after each tick. |
| Handler | `scheduler/index.ts` (seed expense, order completion); `applyCropWorkOrderCompletion`; `applyHarvestCompletion`; `sell*` handlers; `postLedgerEntry`. |
| Engine mutation | Seed debit once per work order (`seedSettled` + `inputMarketSeedConsumption.workOrderIds`); harvest lot + `straw-bedding` lot; N fertiliser `fertilize_soil`/`applyCropNutrientUptake`; drying fee `drying`/`inventory`/`utilities`; `crop_sales`/`cash`; `receivables` for contracts; `computeNav`. |
| Scheduler / Night caller | `runTick` (16 systems); scheduler posts seed on dispatch; `market-system.ts` settles contracts/Night; `assertStateInvariants` at tick end. |
| Persisted state | `ledger` (balanced), `finance.cashCents`, `inventory` (grain + `straw-bedding`), `workOrders[].effectData` (`seedSettled`), `harvestSummaries`, `field.fieldHistory`, `receivables`/`contracts`, `loans`. |
| Observation / alert | `get_cash_flow_projection`, `get_books` readout, `get_harvest_summary`; invariants fail tick on imbalance. |
| Recovery action | `repay_loan`, `adjust_*`, sell/liquidate. |
| Buyer / disposal gate | Gate 8. |
| Ledger / NAV settlement | `postLedgerEntry` double-entry; `computeNav` holding + forced-liquidation; `scoreFarmRun`. |
| Exact source symbol | `ledger.ts#postLedgerEntry`; `crop-completion.ts#applyCropWorkOrderCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest.ts#harvestToInventory`; `scoring.ts#computeNav`, `#scoreFarmRun`; `state/invariants.ts#assertStateInvariants`; `input-market.ts#consumeSeedInventoryForPlantOrder`. |
| Evidence class | `source-verified`. |

## Idempotency receipts

- **Plant seed debit:** `consumeSeedInventoryForPlantOrder` returns
  `ALREADY_CONSUMED` when `workOrderId` is already in
  `extendedSystems.inputMarketSeedConsumption.workOrderIds`; scheduler only
  posts when `seedSettled !== true` and calls `markPlantingSeedSettled`; the
  whole-field `postPlantingSeedExpense` / zoned postings are guarded by
  `stateSeedConsumption`.
- **Harvest:** `harvestToInventory` mints one lot per completion; order status
  moves to complete; duplicate completion is filtered by scheduler state.
- **Straw:** one `straw-bedding` lot appended ahead of the grain lot per harvest,
  priced on recovered kg (`STRAW_HARVEST_RECOVERY_FRACTION`).
- **Drying/aeration:** each call posts its cost once and writes the updated lot;
  `dryingFeePaidCents` and the reconditioned `storageQuality` stamp make the
  second pass a no-op on grade.
- **Replay:** deterministic `uniform(seed, stream, …)` draws and persisted
  `seedSettled`/`workOrderIds` mean replaying the same calendar cannot re-post
  the same seed or harvest.
- **NAV:** `computeNav` reads the post-settlement state; `forcedLiquidation`
  applies `FORCED_LIQUIDATION_HAIRCUTS`.

## Year boundary

- `advanceFieldCrop` at day 365 Night preserves the stand; `writeCarryOverFieldMarker`
  backfills a no-yield row for marked crops (not oats, F1).
- `ledger` / `finance` / `inventory` / `field` are all carried in the state; no
  reset path was found.

## Coverage caveats

- No runtime replay was executed; the checks are source-level.
