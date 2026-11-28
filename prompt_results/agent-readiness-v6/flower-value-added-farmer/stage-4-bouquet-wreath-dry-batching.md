# Stage 4 — Bouquet/wreath/dry batching — flower value-added farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `process_value_added_batch` | `tools/registry/value-added-processing.ts#valueAddedToolEntries`, `engine/value-added-processing.ts#processValueAddedBatch` | single registration | source-verified |
| Effective | yield / quantity | `rawInputProductId`, `rawLotQuantityKg`, integer kg | positive-quantity `processed_*` lots | source-verified |
| Effective | charges / capacity | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`, `MAX_PROCESSING_BATCHES` (24), per-line/day capacity | labour/energy charged, bounded batch count | source-verified |
| Reachable | rejection rollback | `processValueAddedBatch` guards | rejects bad input without partial mint | source-verified |

## Trace

- **Exposed / reachable:** batching is available with a qualified line and raw lot.
- **Executed / effective:** yield ratio, integer kg and labour/energy charges are live; raw lot consumed once.
- **Settled:** finished lot minted with `processedFromLotId` lineage.
- **Repeatable:** bounded to 24 batches; no runtime replay.

## Gaps

- VA-06 (Medium): finished-good price register is in-code, not catalog-backed.

## Verdict rationale

Batching mechanics are complete in source; partial only for the price-authority gap and unprobed runtime.
