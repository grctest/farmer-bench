# Gate 9 — Settled and durable (corn_early)

Verdict: **Pass (source-derived; not re-probed).**

- Ledger postings are single-shot and order-keyed: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), `dryerBatchOnceKey` (`src/farmbench/engine/drying.ts`), haul receipt key `L-<order.id>-ELEV` (`src/farmbench/engine/crop-haul.ts`).
- Inventory mint/consume choke points: `harvestToInventory` (`src/farmbench/engine/harvest.ts`), `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`).
- `HarvestSummaryRecord` idempotency key `fieldId:cropId:yearIndex` keeps corn_early separate from corn (`src/farmbench/engine/harvest-summary.ts`), so the alias does not merge settlement history.
- NAV: `computeNav` (`src/farmbench/engine/scoring.ts`) reads lots/ledger; invariants from `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).

Evidence: source-verified.
