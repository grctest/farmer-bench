# Gate 9 — Settled and durable (corn)

Verdict: **Pass (source-derived; not re-probed).**

- Money posts through `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) from harvest/sale/drying handlers; NAV reads the ledger/inventory through `computeNav` (`src/farmbench/engine/scoring.ts`).
- Single-shot keys prevent double posting: `dryerBatchOnceKey` for drying, order-id-keyed completion postings in `src/farmbench/engine/crop-operations.ts`, and the haul-receipt idempotency key `L-<order.id>-ELEV` (`src/farmbench/engine/crop-haul.ts`).
- Inventory removal and lot minting are single choke points (`src/farmbench/engine/harvest.ts#harvestToInventory`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`).
- State invariants (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) check daily totals, ledger balance and harvest-summary reconciliation; canonical hashing (`src/farmbench/core/canonical.ts`) makes replay deterministic.
- `HarvestSummaryRecord` aggregates by `fieldId:cropId:yearIndex` so a December harvest still reads after rollover (`src/farmbench/engine/harvest-summary.ts`).

Evidence: source-verified.
