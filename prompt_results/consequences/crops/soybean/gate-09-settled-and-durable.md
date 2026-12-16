# Gate 9 — Settled and durable (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- Ledger postings are single-shot/order-keyed (`postLedgerEntry`, `src/farmbench/engine/ledger.ts`; `dryerBatchOnceKey`, `src/farmbench/engine/drying.ts`; haul receipt `L-<order.id>-ELEV`, `src/farmbench/engine/crop-haul.ts`).
- Inventory mint/consume choke points (`harvestToInventory`, `src/farmbench/engine/harvest.ts`; `consumeInventoryQuantity`, `src/farmbench/engine/storage-logistics.ts`).
- Legume credit is banked once per crop-year and is part of persisted soil state, so a replay cannot double-credit it.
- `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` reconciles revenue/cost/net (`src/farmbench/engine/harvest-summary.ts`), asserted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing makes replay deterministic (`src/farmbench/core/canonical.ts`).

Evidence: source-verified.
