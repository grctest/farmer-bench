# Stage 7: Zero-quantity residue

Processing must not leave an unsellable zero-quantity lot that inflates
inventory or blocks sales.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Inventory invariants |
| Reachable | Pass | All four sinks use guarded consumption |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Fully drawn lots are removed (engine/storage-logistics.ts:881-884) |
| Observable | Pass | Zero-quantity lots never reach inventory |
| Settled | Pass (source) | Batch pruning uses positive-quantity output ids (value-added-processing.ts:524-534) |
| Repeatable | Pass | Pure removal rule |

## Trace

- Tool/schema: n/a.
- Registration/availability: n/a.
- Handler: `consumeInventoryQuantity` callers.
- Engine mutation: when `take >= lot.quantity` the lot is filtered out rather
  than written with quantity 0 (engine/storage-logistics.ts:881-884).
  `activeProcessingBatches` counts only batches whose output lot still has
  positive quantity, so sold/removed outputs free batch capacity
  (engine/value-added-processing.ts:524-534). Digestate application consumes at
  most the lot's own quantity (engine/diversified-enterprises.ts:1263-1266).
- Scheduler/Night caller: `advanceProcessingNight` skips batches already
  spoiled and writes a single haircut (value-added-processing.ts:917-999).
- Persisted state/invariants: lot uniqueness and non-negative quantities
  (engine/state/invariants.ts:122, 1270-1272).
- Observation/alert: spoiled batches point at
  `dispose_expired_finished_good` (tools/registry/value-added-processing.ts:184-201).
- Ledger/NAV: expired lots are written down once and later disposed with a
  once-keyed posting (value-added-processing.ts:943-973, 1043-1050).
- Source symbols: `consumeInventoryQuantity`, `activeProcessingBatches`,
  `advanceProcessingNight`.
- Evidence class: source-verified.

## Notes

No source path was found that writes a zero-quantity inventory row from these
sinks. Disposal removes the lot and its batch by id (1051-1069).
