# Stage 2 - Raw supply

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `manage_livestock` `collect` (milk/meat, `unit:kg`), harvest tools, `store_grain`/`manage_storage` | source-verified |
| Reachable | Pass | requires a producing herd or standing crop; `processValueAddedBatch` rejects empty/zero lots (`value-added-processing.ts:631-643`) | source-verified |
| Executed | Pass | `processValueAddedBatch` consumes the raw lot through `consumeInventoryQuantity` (`value-added-processing.ts:775`) | source-verified |
| Effective | Pass | `rawInputProductId` maps real product ids to line inputs (`value-added-processing.ts:247-255`); units converted with `rawLotQuantityKg` (`263-285`) | source-verified |
| Observable/recoverable | Pass | `UNKNOWN_PRODUCT`, `INVALID_QUANTITY`, `WITHDRAWAL_BLOCKED`, `NO_PROVENANCE` codes (`value-added-processing.ts:641-762`) | source-verified |
| Settled/durable | Pass | source lot quantity reduced in place; provenance carried to the output lot | source-verified |
| Repeatable | Pass | remains of the source lot stay available for a later pass | source-verified |

## Trace

- **Tool/schema:** `process_value_added_batch` (`lineId|line_id`, `lotId|lot_id`, `packaged`); raw milk/meat from `manage_livestock` `collect`; crop harvest and `manage_storage`.
- **Registration/availability:** `valueAddedToolEntries`; raw product must exist in inventory.
- **Handler:** `process_value_added_batch`.
- **Engine mutation:** `processValueAddedBatch` checks the input alias set (`profile.inputAliases`), converts units, probes withdrawal on the source herd only, and consumes units.
- **Scheduler/Night:** raw lot creation is the normal production/work-order path.
- **Persisted state/invariants:** inventory lot rows; `assertValueAddedState` (`invariants-extra.ts:846`).
- **Observation/alert:** rejection codes and remaining source quantity returned in `data`.
- **Ledger/NAV:** raw value stays in the same `inventory` account; only transformation cost crosses the ledger.
- **Source symbols:** `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `#rawInputProductId`, `#rawLotQuantityKg`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`.
- **Evidence class:** source-verified.

Fully functional: there is no arbitrary "buy any raw lot" path; the agent must actually produce the raw product, and lot identity, grade, units, provenance and withdrawal state are all read from state.
