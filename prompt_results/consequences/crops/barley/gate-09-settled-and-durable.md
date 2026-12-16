# Gate 9 — Settled and durable (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Single-shot ledger postings: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `dryerBatchOnceKey` (`src/farmbench/engine/drying.ts`), order-keyed completion postings (`src/farmbench/engine/crop-operations.ts`), haul receipt `L-<order.id>-ELEV` (`src/farmbench/engine/crop-haul.ts`), straw once-key (`src/farmbench/engine/market-sale-paths.ts#strawIncomeOnceKey`).
- Inventory mint/consume choke points: `harvestToInventory` (`src/farmbench/engine/harvest.ts`), `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`).
- `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` reconciles revenue/cost/net (`src/farmbench/engine/harvest-summary.ts`), asserted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing (`src/farmbench/core/canonical.ts`).

Evidence: source-verified.
