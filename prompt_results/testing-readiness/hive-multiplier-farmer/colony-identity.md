# Path: colony identity and high-water mark

Scope: whether a high-numbered id can be reused after winter loss. Docs:
`lat.md/livestock.md#Apiary#Shared apiary gates`,
`lat.md/state-model.md#Core and extensions`,
`lat.md/invariants.md#Livestock and community`.

## Allocation

`allocateColonyId` (`src/farmbench/engine/apiary-gates.ts:48-59`):

- parses every live `B-<n>` id and takes the maximum (`:49-55`),
- takes `max(live max, apiaryColonyHighWater)` and adds one (`:56-57`),
- returns `B-<padded n>` plus the new high-water value (`:58`).

`withColonyHighWater` persists the mark on `ExtendedSystemsState`
(`:62-73`; declaration `:8-13`).

## Writers

- `establish` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:303`)
  persists `apiaryColonyHighWater: highWater` in the returned state
  (`:341-353`).
- `split` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1104`)
  returns `withColonyHighWater(...)` (`:1192-1202`).

Both allocate before writing and reject an id already in use
(`registry-livestock-bees-actions.ts:1105-1113`).

## Winter loss

Winter loss at day 365 Night removes colonies from the apiary
(`src/farmbench/engine/bees.ts:1573-1636`) but never touches
`apiaryColonyHighWater`, so the mark survives the loss and the next establish
or split gets a strictly higher id. This is the intended behaviour from the
lat doc.

## Invariant

`assertApiary` rejects a persisted high-water mark that is not a safe integer
or is behind the highest live `B-<n>` id
(`src/farmbench/engine/state/invariants-livestock.ts:437-449`), and the
canonical uniqueness sweep rejects duplicate colony ids
(`src/farmbench/engine/state/invariants.ts:1287`, `:1414`).

## Assessment

PASS for objective 3: a fresh id is allocated after loss; reuse or lowering the
mark fails closed. The only identity caveat is the missing split-recovery stamp
(`recovery-window.md`), not the id allocation.

Runtime behaviour not re-probed.
