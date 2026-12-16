# Colony-id high-water identity

Covers `lat.md/state-model.md#Core and extensions` (committed-artifact) against source
(source-verified).

## Allocation

`allocateColonyId` (`src/farmbench/engine/apiary-gates.ts:49`):

- scans live `B-<n>` ids for the highest sequence;
- takes `max(highestLive, apiaryColonyHighWater) + 1`;
- returns the zero-padded id and the new high-water value.

`withColonyHighWater` (`:63`) persists `extendedSystems.apiaryColonyHighWater`. Every
establish/split writer must persist it. After a winter loss that removes `B-007`, a
length-based allocator would reuse a lower number; the high-water mark prevents that.

## Invariants

`assertApiaryContracts` and the apiary checks in
`src/farmbench/engine/state/invariants-livestock.ts` reject duplicate colony ids and a
persisted high-water mark that is behind a live `B-<n>` id, so a caller cannot lower the mark
or mint a duplicate.

## Observed outcome

A new hive after loss receives a strictly higher id than any ever seen, and the cap/contract
bookkeeping cannot be dodged by recycling an id.
