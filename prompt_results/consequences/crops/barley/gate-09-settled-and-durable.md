# Gate 9 — Settled and durable (barley)

Verdict: **Partial.** Posting keys and persisted guards make sale, drying, haul and straw single-shot and replay-safe; the zoned harvest path omits the persisted harvest summary, and the malting premium at the elevator is folded into a price rather than printed as its own ticket line.

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days (730 for rotation/Fusarium), `realism_v1` for zone/weather seams. Runtime **not re-probed**.

| Trace item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `haul_load`+`schedule_delivery`+`settle_elevator`, `sell_spot`, `deliver_to_coop`, `manage_storage` (`dry_batch`). |
| Registration / availability predicate | Phase-gated only. |
| Handler | Planting `:661`; harvest `:233`; haul `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`; settlement `logistics.ts#settle_elevator:1406`; storage `storage.ts:1225-1474`. |
| Engine mutation | `postLedgerEntry`; `sellSpotLot:932`; `consumeInventoryQuantity:873`; `harvestToInventory:808`; `upsertHarvestSummary` (`src/farmbench/engine/harvest-summary.ts`). |
| Scheduler / Night caller | Scheduler completion `scheduler/index.ts:2644-2706`; Night postings `market-system.ts:756-769`. |
| Persisted state | Ledger postings; `elevator.settlements[]`; `dryingBatches`; `harvestSummaries`; inventory lots; machine grain tank. |
| Observation / alert | `get_notices`, `manage_harvest status` (`harvestSummaries`), outcome fields on tool results. |
| Recovery action | Re-query receipt; `ALREADY_SETTLED` on retry. |
| Buyer / disposal gate | `settledLotPriceCents:476`; `gradedLotSettlementBlock` (`value-added-processing.ts`) for processed lots. |
| Ledger / NAV settlement | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId:1215`, `#persistElevatorSettlement:1237`, `#settlementCashReconciliation:1197`; `src/farmbench/engine/scoring.ts#computeNav:1032`. |
| Exact source symbol | `src/farmbench/engine/elevator.ts:1215-1255`; `src/farmbench/engine/drying.ts#dryerBatchOnceKey:93`; `src/farmbench/engine/crop-haul.ts#haulReceiptLotId`. |
| Evidence class | **Source-verified**. |

## Once-only and replay guards verified

- The elevator settlement id is state-derived (`SETTLE-<workOrder>-<year>-<day>-<lot>`), and a retry naming either the lot or the echoed receipt hits the persisted `settlements[]` guard and returns `ALREADY_SETTLED` before lot lookup (`logistics.ts:1435-1465`).
- The tool reconciles the printed ticket net against cash actually posted and returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state on a variance (`logistics.ts:2001-2026`).
- Drying posts fuel and fee behind distinct batch once keys (`drying.ts:93-102`; `storage.ts:1400-1436`).
- Haul receipts mint one lot per order (`L-<order.id>-ELEV`) and block reposting (`crop-haul.ts#haulReceiptLotId`, `#hasHaulReceipt`).
- Straw income carries `STRAW_INCOME_POST_KEY` (`market-sale-paths.ts:249-257`).
- Inventory is consumed through `consumeInventoryQuantity`, which refuses over-draws (`storage-logistics.ts:873-917`).

## Gaps

- The zoned harvest path never calls `upsertHarvestSummary` (the only callers are the whole-field completions `crop-completion-harvest.ts:1704-1732` and `crop-completion.ts:1663-1681`), so `manage_harvest status` returns no year recap for a standard run, and the `fieldId:cropId:yearIndex` invariant never sees the row.
- The malting premium is folded into `price` before `sellSpotLot`; `buildSettlementTicket` has no malting line (`logistics.ts:1826-1865, 1990-2001`). Cash reconciles, but the receipt does not disclose the premium that was paid.
- `deliver_to_coop` derives its `settlementTicketId` from `state.ledger.postings.length + 1` and never persists it (`community.ts:727`); replay protection is only the consumed lot, so a partial delivery has no id-level guard.
