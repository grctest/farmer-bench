# Gate 9 — Settled and durable (winter_wheat)

Verdict: **Pass (source-derived; not re-probed).**

- Autumn costs post in year one and summer revenue in year two through `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); the clock rollover carries the ledger.
- Single-shot keys: order-keyed completion postings (`src/farmbench/engine/crop-operations.ts`), `dryerBatchOnceKey` (`src/farmbench/engine/drying.ts`), straw once-key (`src/farmbench/engine/market-sale-paths.ts#strawIncomeOnceKey`), haul receipt `L-<order.id>-ELEV` (`src/farmbench/engine/crop-haul.ts`).
- Inventory mint/consume choke points: `harvestToInventory` (`src/farmbench/engine/harvest.ts`), `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`).
- Cross-year `HarvestSummaryRecord` keeps the December/July harvest readable after rollover (`src/farmbench/engine/harvest-summary.ts`); `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) reconciles the summary and daily totals.
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing (`src/farmbench/core/canonical.ts`) makes replay deterministic.

Evidence: source-verified.
