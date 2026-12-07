# Stage 2 - Daily generation and storage dynamics

## Verdict: fully functional

Waste has no mass of its own; the relevant "storage" is the persisted
`lastCollectionDay`/`lastCollectionYearIndex` and the spill list, which the
Night pass reads and updates idempotently.

## Evidence matrix

| Gate | Subject | Mechanism | Night caller | Source | Evidence |
| --- | --- | --- | --- | --- | --- |
| Executed | collection schedule | `lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS` | `advanceWasteNightTick` | `waste-system.ts:457-489,42` | source-verified |
| Executed | spill list | uncontained reportable spills accrue liability | `advanceWasteNightTick` | `waste-system.ts:496-561` | source-verified |
| Durable | stamps | `programsState.applications` idempotency markers | n/a | `waste-system.ts:466-467,500` | source-verified |

## Trace

- The Night due day is derived from persisted `lastCollectionDay`, and
  `get_waste_status` discloses that same authority
  (`registry/operations.ts:111-143`).
- Manure mass generation is the storage seam's job (see the stockpile audit);
  waste duties do not duplicate it.
