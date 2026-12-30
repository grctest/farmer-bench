# Gate 9 — Settled and durable

## Scope

Reconcile inventory, clamp, freight, tare/shrink, cash, receivables, liabilities and NAV exactly once across duplicate completion hooks and replay.

## Trace tuple

| Event | Accounting mutation | Idempotency guard | NAV / score impact | Invariant check | Evidence |
|---|---|---|---|---|---|
| Planting | Seed purchased at `buy_inputs` (cash debit, seed inventory); no cash on completion; machine fuel/operator at activation | Purchase is a discrete ledger posting; one order effect per completion | Cash down, seed inventory down, `growingCropValueCents` uses `yieldPotential × cumulativeQuality × GDD progress` against net price | `assertStateInvariants` per tick | `crop-completion.ts#applyPlantCompletion`; `scoring.ts#growingCropValueCents` |
| Harvest | `harvestToInventory` adds lot at `valueCents = quantity × valueCentsPerUnit`; no cash yet; `harvestSummaries` upsert by `fieldId:cropId:yearIndex` | `upsertHarvestSummary` key prevents duplicate rows; harvest completion effects are per-order | Inventory up in NAV at book value (finished-goods/hold); harvest cost terms in summary | `assertHarvestSummaryState`; ledger balance | `harvest-summary.ts#upsertHarvestSummary`; `crop-completion-harvest.ts#applyHarvestCompletion` |
| Clamp entry | `store_root_crop` may create a root structure (capital debit, structure in NAV); no other cash | One structure per lot resolution; capacity check | Structure NAV + lot book value | `assertStateInvariants` | `storage.ts#storeRootCrop` |
| Clamp Night decay | Cash-neutral write-down: `valueCents` reduced, `quantity` reduced; no ledger entry | `storageLossPct` monotone (`targetLoss <= previousLoss` returns unchanged); Night only | Inventory/NAV down; no double post | `advanceStoredCropQuality` monotone guard | `crop-quality.ts#advanceStoredCropQuality` |
| Clamp protection | `storage` debit / `cash` credit 1,200 c once | `clampCondition === 'protected'` → `PRECONDITION_FAILED`, no second charge | Cash down 1,200 c; lot storability up (no cash mint) | ledger balance | `storage.ts#protectClampPaid` |
| Spot sale | One sale ledger entry (cash debit for `income` credit depending on direction); inventory consumed; `incomePostedStamp`/`settledLotIds` guards | `settledLotPriceCents` is pure; lot is removed/shrunk once; caller price deleted/ignored | Cash up; inventory down; NAV reconciles | `assertStateInvariants`, `computeNav` | `markets-tool-sell-spot.ts` → `settledLotPriceCents`; `ledger.ts#postLedgerEntry` |
| Forward contract delivery | At `deliveryDay`: `settleDueForwardContracts` consumes matching lots → `sellSpotLot` → cash/receivable; optionally `buyer_default` haircut at collection | `deliveredQuantity` increments; remaining quantity zero ends delivery; `settledContractIds` releases buyback liens; `contract` closed | Cash/receivable up; inventory down; shortfall buyback/penalty if under-delivered | contract invariants `assertStateInvariants` | `marketing-contracts.ts#settleDueForwardContracts` |
| Duplicate completion / replay | Replaying a completed order returns the same effect data/state; `hasCombineLossApplied` stamp blocks re-charging combine loss; `incomePostedStamp` blocks straw re-posting | Order-level completion guards; `energy_posted_*` style stamps | No double cash, no double remove | invariant hub | `harvest.ts#hasCombineLossApplied`; `crop-operations.ts` replay checks |
| Year rollover | `advancePhase` only rolls the clock; ledger/finance/inventory/contracts untouched | pure state | NAV unchanged by rollover itself | `runTick` invariants | `clock.ts#advancePhase`; `tick.ts#runTick` |
| Forced liquidation / terminal scoring | `computeNav` and `forcedLiquidationNav`/`scoreFarmRun` value remaining inventory at the same settlement truth | `scoreFarmRun` reads forced basis | Terminal NAV captures unsold clamp lots at forced price | `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun` | `source-verified` |

## Posting-once checks

- `protect_clamp`: `protected` guard prevents a second 1,200 c charge.
- Spot sale: lot quantity is reduced/removed in the same call; caller pricing is rejected; no duplicate ledger.
- Forward contract: `settleDueForwardContracts` is a Night pass keyed to `deliveryDay`; a second pass finds the contract no longer `open`/has `remaining 0`, and `settledContractIds` releases liens. `deliveredQuantity` is bounded by `contract.quantity` in invariants.
- Harvest: `upsertHarvestSummary` idempotency key; `replay` returns existing effect.
- Cash reconciliation: `finance.cashCents = accountBalanceCents(ledger, 'cash')` after each mutating handler.

## Verdict

Settlement and durability are sound for planting, harvest, clamp decay, protection, spot sale, forward contract settlement and year rollover; each posts once with monotone guards and safe-integer checks. Caveat: the `process_harvest_lot` laundering path (F-01) still produces its own one-time ledger entry and graded lot, so it does not double-post, but it can restore value (see gate 8). Evidence: `source-verified`; no probe.
