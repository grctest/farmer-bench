# Gate 9 — Settled and durable

Verdict: **Partially functional**.

Inventory removal and cash post once through `postLedgerEntry`; specialty replay is guarded by `settledLotIds` (`ALREADY_SETTLED`) and the dispatcher's call-id/hash idempotency. No receivables are created for pumpkin sales; `lotGradeHoldQuarantineBlock` and persisted `refusalReason` survive snapshots because they live on the lot. The strict `no_contract` refusal leaves the lot in inventory (correct), but the harvest value already carries the 0.8 fallback (F-03) and the `signedSpecialtyContracts` seam is not read by harvest.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_direct`, `sell_spot`, `settle_specialty`, `process_harvest_lot`, `dispose_expired_finished_good`. |
| Handler | `postSpecialtySettlement` posts `cash`/`crop_sales` and records `settledLotIds`; `assessCropSale` consumes the lot. |
| Engine mutation | `consumeInventoryQuantity` removes inventory; `postLedgerEntry` writes the balanced entry; `finance.cashCents` updated from `accountBalanceCents`. |
| Scheduler / Night caller | Night holding decay changes `lot.valueCents` (NAV) with no ledger entry; post-harvest graded lot expiry write-down is cash-neutral. |
| Persisted state | `ledger.postings`, `inventory`, `signedSpecialtyContracts.contracts[].settledLotIds`, `finance.cashCents`, `extendedSystems.postharvest`. |
| Observation / alert | `get_nav_breakdown`; `get_inventory`; `get_postharvest_status` (graded lot age/shelf life). |
| Recovery action | `dispose_expired_finished_good` for expired graded lots (`EXPIRED_PRODUCT` gate); `dispose_refused_lot` for refused lots. |
| Buyer / disposal gate | `gradedLotSaleGate`; `lotGradeHoldQuarantineBlock`; contract gate. |
| Ledger / NAV settlement | One balanced `cash`/`crop_sales` entry; NAV via `computeNav` reads inventory + cash; `ledger` invariant checked by `assertStateInvariants`. |
| Source symbols and evidence class | `engine/ledger.ts#postLedgerEntry`; `engine/score/scoring.ts#computeNav` (and `forcedLiquidationNav`); `engine/state/invariants.ts#assertStateInvariants`; `tools/registry/markets-specialty.ts#postSpecialtySettlement`; `engine/value-added-processing.ts#gradedLotSaleGate` (source-verified). |

## Durability checks (source-derived)

- **Duplicate completion/replay:** dispatcher call-id + content hash (tool, args, phase, round) returns the cached result; `settledLotIds` blocks a second specialty settlement of the same lot; `processHarvestLot` refuses an already graded lot.
- **Year rollover:** inventory lots persist; `storageQuality.storedYearIndex/storedDay` persist; `fieldHistory` bounded at four seasons; no silent reset of `refusalReason`.
- **Receivables/liabilities:** pumpkin sale paths settle immediately; no receivable is created. Persisted `refusalReason` and unsound grades block downstream outlets.
- **779-day check:** no `year_offset` path for pumpkin, so no extra horizon state.

**Verdict: Partially functional.**
