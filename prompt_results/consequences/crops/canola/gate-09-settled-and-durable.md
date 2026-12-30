# Gate 9 — Settled and durable — canola

Run identity: seed `1` (repeats 2/3 at 730 days), ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365/730 days. Evidence: **source-verified**; no runtime probe.

**Verdict: Pass (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_bees`, `spray_field`, `manage_storage`, `sell_spot`, `settle_elevator`, `sell_specialty_ip`. |
| Registration and availability predicate | `TOOL_REGISTRY`; phases via `isToolAvailableInPhase`. |
| Handler | `applyPlantCompletion`, `applyHarvestCompletion`, `postLedgerEntry`, `buildSettlementTicket`, `settleElevatorSettlement`/`recordSettlement` replay guard, `computeNav`. |
| Engine mutation | Seed expense, hive cost, fuel, drying cost, inventory lot quantity/value, cash, receivables, storage loss, ledger entries; `workOrder.status = 'complete'`. |
| Scheduler/Night caller | `runTick` → `scheduler/index.ts` (work-order completion once), `market-system.ts` Night (storage/shrink/heating), ledger postings via `postMarketRealizedLoss`. |
| Persisted state | `state.ledger` (entries + `onceKey`), `state.inventory`, `state.finance` (cash, receivables), `state.workOrders`, `state.elevator.settlements`, `state.apiaryContracts`, `state.machinery.machines` (fuel, condition). |
| Observation/alert | `get_nav_breakdown`, `get_observation`, `get_notices`, `SILO_HEATING`, sale tool results. |
| Recovery action | Not applicable to settlement itself; the settlement is idempotent. |
| Buyer/disposal gate | `settledLotPriceCents` / `buildSettlementTicket` / `refusedSaleDisposal`. |
| Ledger/NAV settlement | `postLedgerEntry` enforces closed-ledger watermark and `onceKey`; `computeNav`; `scoreFarmRun`; `assertStateInvariants`. |
| Exact source symbols | `postLedgerEntry` (`ledger.ts:150`), `buildSettlementTicket` (`elevator.ts:884`), `settledLotPriceCents`, `applyCropWorkOrderCompletion` (once via order status + zoned skip), `applyZoneDECommit` (zoned path), `recordElevatorSettlement`/`ticketId` replay guard, `computeNav` (`scoring.ts:1141`), `scoreFarmRun`, `assertStateInvariants`. |
| Evidence class | source-verified. |

## Exactly-once and replay (source-verified)

- **Seed**: `seedSettlementRequired` posts the seed expense once on the planting order; a replant is a new order and charges once; duplicate completion of the same order is prevented by the scheduler's `status === 'complete'` gate and `onceKey` in `postLedgerEntry`.
- **Hives**: `manage_bees` contract/placement charges once per contract; `apiaryContracts` services are processed on their clock window, not recharged by a sale.
- **Fuel / machine**: `schedule/index.ts` applies fuel and wear once per progressed tick; a late replay at or before the closed ledger tick is rejected (`postLedgerEntry` watermark).
- **Drying / storage**: `manage_storage` dry/aeration fees are charged in the tool handler once; Night `grainNightShrinkLoss` and `siloHeatingLossBu` are applied exactly once per Night in `market-system.ts` and reflected in `lot.quantity`/`valueCents` and the storage-loss ledger.
- **Inventory and cash**: `harvestToInventory` mints a single lot per harvest order; a sale reduces the lot and posts cash once; `settle_elevator` records a settlement keyed by `ticketId` and returns `replayed:true` on duplicate.
- **NAV**: `computeNav` computes from persisted cash, inventory, receivables, liabilities and equipment; a replay of any posted tool does not change those values (idempotent once keys).
- **N credit**: canola `nitrogen_credit_lb_ac:null`; the soil credit helper (`legumeCreditLbAc`) applies only to `soybean`, so no canola N credit can be double-posted.

## Year rollover

- `advanceFieldCrop` at day 365 Night writes the carry-over marker for marked crops; canola lacks the marker (F2) so the **history carry-over is missing**, but no cash/ledger/inventory is minted or duplicated. `computeNav` across the 730-day horizon reads persisted `field`, `inventory`, `finance` and `ledger` with no silent reset in the code paths read.
- `assertStateInvariants` is called at state construction and after relevant mutations; all persisted lot quantities are integer and ledger postings balanced.

## Regression pair

- **Positive:** duplicate `settle_elevator` for the same `ticketId` returns `replayed:true` and does not duplicate cash; duplicate harvest completion of a completed order is skipped by the scheduler; NAV is unchanged on replay.
- **Negative:** posting a ledger entry at or before `closedAtTick` throws (`postLedgerEntry`), so a replay cannot double-post after close.
