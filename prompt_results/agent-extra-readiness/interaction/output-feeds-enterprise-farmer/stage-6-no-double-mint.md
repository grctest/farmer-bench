# Stage 6: No-double-mint

The processed output must not be sellable again as the original lot, and the
source must not be reprocessable.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Lineage fields on lots and batches |
| Reachable | Pass | `processedFromLotId`, `sourceLotId` persisted |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Post-harvest refuses already-worked lots (engine/postharvest.ts:455-468) |
| Observable | Pass | `get_value_added_status` exposes finished lots |
| Settled | Pass (source) | Output product id is `processed_<kind>` (value-added-processing.ts:841) |
| Repeatable | Pass | Input alias gate rejects processed ids (644-653) |

## Trace

- Tool/schema: no separate tool; enforced inside processing.
- Registration/availability: n/a.
- Handler: `processValueAddedBatch` and `processHarvestLot`.
- Engine mutation: a finished lot carries `processedFromLotId` (837-856) and
  its product id is the processed register id; `rawInputProductId` returns
  undefined for `processed_*`, and the alias list does not contain processed
  ids, so reprocessing fails `UNKNOWN_PRODUCT` (644-653). Post-harvest rejects
  `sourceLotId`/`processedFromLotId` inputs (455-468).
- Scheduler/Night caller: n/a.
- Persisted state/invariants: unique inventory ids (invariants.ts:1270-1272).
- Observation/alert: finished-good sale gate reads lineage
  (value-added-processing.ts:434-446).
- Ledger/NAV: source value moves inside the inventory account; only the
  transformation cost crosses the ledger boundary (807-830).
- Source symbols: `processValueAddedBatch`, `processHarvestLot`.
- Evidence class: source-verified.

## Notes

The same physical produce cannot be both sold as the raw lot remainder beyond
its unconsumed quantity and re-minted: the remainder carries the reduced
quantity and value from the guarded consumption helper.
