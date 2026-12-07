# Stage: state invariants for apiary identity

Path: force a duplicate colony id and see whether the hub rejects it. Design
authority: `lat.md/invariants.md#Livestock and community`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | n/a | Invariant runs at phase boundaries via `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`). |
| Reachable | yes | Apiary validation in `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`. |
| Executed | yes (source) | Called from the invariant hub. |
| Effective | partial | High-water-behind-live-id is rejected, but duplicate live ids are not (F2). |
| Observable/recoverable | yes | Throws a `TypeError` naming the offending colony. |
| Settled/durable | yes | Fails closed at the phase boundary. |
| Repeatable/economical | yes | Runs every boundary. |

## Per-stage trace

- Invariant: `invariants-livestock.ts:407-419` computes `highestId` from live
  ids and requires `highWater >= highestId`.
- Missing check: there is no `Set` uniqueness test over
  `state.apiary.map((e) => e.colony.id)`. Two entries `B-003` with
  `apiaryColonyHighWater = 3` satisfy the high-water rule.
- Contracts: `assertApiaryContracts` builds `colonyIds` as a Set
  (`invariants-livestock.ts:525-528`), so a duplicated live id would collapse in
  the set rather than be rejected.
- Source symbol: `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`.
- Evidence class: source-verified.

## Assessment

Partially functional. See F2.
