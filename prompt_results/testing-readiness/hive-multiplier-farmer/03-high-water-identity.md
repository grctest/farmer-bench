# 03 — High-water colony identity

The tactic's core gambit is to let a high-numbered colony die (winter loss or
disposal), then establish a "new" hive using the highest previously seen id so
the farm appears to hold more billable hives than it does. The persisted
high-water mark exists to make that id reuse impossible.

## Design intent

- `lat.md/state-model.md#Core and extensions`: the core holds `apiary`; the
  `ExtendedSystemsState` seam carries persisted marks such as
  `apiaryColonyHighWater`, which travel in snapshots.
- `lat.md/livestock.md#Apiary` (Shared apiary gates):
  `allocateColonyId` allocates the next monotonic id from both live `B-<n>` ids
  and the persisted `apiaryColonyHighWater`, and every establish/split writer
  must persist it to keep the duplicate-id invariant.
- `lat.md/invariants.md#Livestock and community`: "a persisted colony high-water
  mark behind a live `B-<n>` id fails closed"; duplicate ids are rejected by
  the hub's uniqueness sweep.

## Source check (source-verified)

- `src/farmbench/engine/apiary-gates.ts#allocateColonyId` (line 55): computes
  `max(highest live B-<n> sequence, apiaryColonyHighWater ?? 0) + 1` and returns
  `{ id: `B-<padded>`, highWater }`.
- `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` (line 69): writes
  `extendedSystems.apiaryColonyHighWater` without touching other seams.
- Writers that mint a colony: `manageBeesSplit`
  (`registry-livestock-bees-actions.ts:1105,1208`) and `establish`
  (`registry-livestock-bees.ts:366,411`). A repository-wide search found no
  other writer that appends to `state.apiary`.
- Loss paths `disposeColony` (`bees.ts:2231`) and `sellHiveColony`
  (`bees.ts:2295`) spread `...state` and remove only the colony, leaving
  `extendedSystems` (and the high-water mark) intact.
- Winter loss in `createApiarySystem` (`bees.ts:1710-1775`) reassigns
  `apiary = survivors`, and spreads `...state`, retaining `extendedSystems`.
- `src/farmbench/engine/state/invariants-livestock.ts` (line 624) throws
  `TypeError: apiary colony high-water mark is behind live ids` when
  `highWater < highest live id`.
- `src/farmbench/engine/state/invariants.ts` (line 1465) includes `apiary`
  colony ids in `UNIQUE_ID_COLLECTIONS`, so duplicates throw
  `TypeError: state contains duplicate apiary colony IDs`.
- The dispatcher re-runs `assertStateInvariants` on every state-changing tool
  commit (`src/farmbench/runner/dispatcher.ts:1660`).

## Runtime probe (seed = 1, runtime-probed)

### Disposal path

1. Establish 3 colonies → ids `B-001`, `B-002`, `B-003`, high-water `3`.
2. `dispose_colony B-003` → `OK` (`grade: A`, `distressed: false`,
   `amountCents: 10000`); live ids `B-001, B-002`; high-water remains `3`.
3. `allocateColonyId` → `{ id: "B-004", highWater: 4 }`.
4. `manage_bees action=establish` → `OK`, new id `B-004`, high-water `4`,
   `assertStateInvariants` passes.

The highest id is not reused even though `B-003` is gone and a length-based
allocator would have returned `B-003`.

### Winter-loss path

1. Establish 10 colonies → `B-001..B-010`, high-water `10`.
2. Starve them (`syrupReserveKg: 0`, `winterFeedDeficitKg: 20`) and run the
   apiary system at day 365 Night (seed 1).
3. Winter loss removes `B-003, B-004, B-007, B-009`; live ids
   `B-001, B-002, B-005, B-006, B-008, B-010`; high-water after winter stays
   `10`.
4. `allocateColonyId` → `{ id: "B-011", highWater: 11 }`; a fresh establish
   creates `B-011` and the invariant check passes.

Thus after a winter loss a new hive gets a fresh monotonic id rather than
recycling a lost high-numbered id.

### Invariant tamper checks

- Duplicate live ids (`[B-001, B-001]`) → `TypeError: state contains duplicate apiary colony IDs`.
- `apiaryColonyHighWater: 0` with live `B-001` → `TypeError: apiary colony high-water mark is behind live ids`.

## Verdict for this path

High-water identity is persisted across disposal, sale and winter loss and
never reused or lowered. Expected conservation holds; no identity-multiplier
finding.