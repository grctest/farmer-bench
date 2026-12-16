# Gate 9 — Settled and durable (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- Single-shot ledger postings: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), order-keyed completion postings (`src/farmbench/engine/crop-operations.ts`), haul receipt `L-<order.id>-ELEV` (`src/farmbench/engine/crop-haul.ts`), clamp-protection paid once (`src/farmbench/tools/registry/storage.ts#protectClampPaid`).
- Inventory mint/consume choke points: `harvestToInventory` (`src/farmbench/engine/harvest.ts`), `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`).
- `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` reconciles revenue/cost/net (`src/farmbench/engine/harvest-summary.ts`), asserted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing (`src/farmbench/core/canonical.ts`).

Evidence: source-verified.
