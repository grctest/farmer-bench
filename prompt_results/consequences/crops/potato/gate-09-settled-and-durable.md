# Gate 9 — Settled and durable (potato)

Verdict: **Pass** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `store_root_crop`, `manage_storage action=protect_clamp`, `sell_spot`, `sell_direct`, `settle_specialty_contract`, `donate`, `start_work_order` |
| Registration / availability predicate | phase-gated |
| Handler | field/storage/market/specialty/community/scheduler handlers |
| Engine mutation | seed consumption + expense, lot mint, clamp fee, sale consumption + cash, disposal |
| Scheduler/Night caller | dispatcher `invokeTool` idempotency; scheduler binding; Night decay (no cash post) |
| Persisted state | inventory, ledger, finance cash, harvest summaries, contracts |
| Observation/alert | `harvestSummaries`, settlement lines |
| Recovery action | n/a |
| Buyer/disposal gate | one consumption point per lot |
| Ledger/NAV settlement | `postLedgerEntry`, `accountBalanceCents`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` |
| Exact source symbol | `dispatcher.ts#invokeTool` (idempotency key = callId + content hash of tool/args/phase/round); `markets.ts#sellSpotLot` (932); `postharvest.ts#processHarvestLot`; `storage.ts#protectClampPaid`; `harvest-summary.ts#upsertHarvestSummary`; `state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Single-post evidence

- **Seed.** Seed inventory leaves once when the plant order binds (`isBoundWorkOrder`), then `markPlantingSeedSettled` stamps `seedSettled`; a queued/cancelled order keeps its seed. The dispatcher idempotency key refuses a replayed identical call and a reused call id with different args. [source-verified `registry-work-order-planting.ts`, `dispatcher.ts#invokeToolCore`]
- **Harvest.** Completion removes the stand and mints one lot with id `L-<order.id>`; a replay cannot re-complete the order. Harvest summary is keyed `fieldId:cropId:yearIndex` and aggregates rather than duplicating. [source-verified `crop-completion-harvest.ts`, `harvest-summary.ts`]
- **Clamp protection.** Second call returns `PRECONDITION_FAILED` with no posting. [source-verified `storage.ts#protectClampPaid`]
- **Sale.** `sellSpotLot` consumes the lot quantity and posts cash/receivable + `crop_sales` once; a second sale fails on insufficient inventory. Specialty settlement records `settledLotIds` and returns `ALREADY_SETTLED` for the same lot.
- **NAV.** `computeNav` reads state (lots, stand, structures) with the holding basis; `forcedLiquidationNav` applies the published haircuts (growing/inventory 0.85). Scoring policy hash versions the mark. [source-verified `scoring.ts`]
- **Invariants.** `assertStateInvariants` covers non-negative quantities, unique ids, ledger/finance consistency, harvest-summary reconciliation and field seams; a broken post would fail the next tick. [source-verified]

No double-post or replay mint was found in the potato chain. Runtime replay was not executed.
