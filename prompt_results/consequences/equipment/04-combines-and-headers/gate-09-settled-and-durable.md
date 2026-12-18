# Gate 9 - Settled and durable

**Verdict: Partially functional.** Harvest lots, fuel, repair, drying/storage, sales, receivables and liabilities settle through balanced postings and mostly survive replay and year rollover, but zoned lot ids are not order-unique, so a second grain harvest of the same zone/crop/year can collide, and no replay was executed to prove durability at runtime.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | Harvest, repair, shop, drying, storage, sale, unload, configure, refuel, auction. |
| Registration/availability predicate | As gate 1. |
| Handler | As gate 1. |
| Engine mutation | One mint per completed order/zone; one ledger post per priced event. |
| Scheduler/Night caller | Completion hooks (`applyCropWorkOrderCompletion`, `applyZoneDECommit` via `commitZone`), Night machinery/finance/market passes. |
| Persisted state | Lots, postings with `onceKey`, `finance.cashCents`, machine once-key fields, `harvestLog`, `harvestSummaries`. |
| Observation/alert | Sale receipts, notices, balance-sheet and cash-flow reports. |
| Recovery action | Repair/dry/sell; no duplicate settlement path. |
| Buyer/disposal result | `elevatorSettlementTicketId` refuses a retried ticket; refused lots dispose. |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry` rejects unbalanced entries and monotonic `POST-` ids survive rollback; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry` guard repair, spill, leak and incident posts; `scoring.ts#scoreFarmRun` returns both bases. |
| Exact source symbol | `harvest.ts#hasCombineLossApplied`; `crop-zone-commit.ts#commitZone` (via `scheduler/work-orders.ts#commitZone`); `crop-zones.ts#harvestZone` lot id; `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`; `elevator.ts#elevatorSettlementTicketId`; `scoring.ts#scoreFarmRun`. |
| Evidence class | source-verified; settlement contract also committed-artifact in `lat.md/finance.md` and `lat.md/scoring.md`. No runtime probe (no replay executed). |

## Reconciliation checks

| Event | Exactly once? | Evidence |
|---|---|---|
| Whole-field harvest lot + ledger | Yes per order id `L-${order.id}` | Deterministic id; stand cleared in the same write. |
| Combine-loss/dockage | Yes | Lot minted with `combineLossApplied: true`; Night `applyCombineLoss` skips via `hasCombineLossApplied`. |
| Zoned harvest per zone | Yes per zone commit bit | `commitZone` is idempotent; `applyZoneCompletion` checks the bit first. |
| Zoned lot identity | **No across repeated harvests** | `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}` has no order/cut suffix for grain (F-04-24). |
| Repair | Yes | `repairLedgerOnceKey`, `lastRepairKey`. |
| Fire loss/cleanup | Yes | `machine-fire-loss:`/`machine-fire-cleanup:` once keys. |
| Drying fuel/fee | Yes | `dryerBatchOnceKey`. |
| Elevator settlement | Yes | Persisted ticket id refuses a retry. |
| Sale of a lot | Yes | Lot removed in the settled write. |
| Year rollover | No reset found | Gate 5. |
