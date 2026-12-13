# Stage 5 - Movement cap

Provenance path: `issue_movement_certificate` -> `appendHerdMovement` ->
`HERD_MOVEMENT_CAP` -> `assertLivestock`.

Design intent: [[lat.md/livestock-systems.md#Movement, processing, and reportables]]
- 256 retained movement records with pagination, ids from a persisted
  high-water mark, and the earliest purchase row retained.

## Source verification

- `HERD_MOVEMENT_CAP = 256`, `HERD_MOVEMENT_PAGE = 50`
  ([[src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP]],
  livestock-movements.ts:54-56).
- `appendHerdMovement` (livestock-movements.ts:124-193) takes `rows` (all
  existing + the new row), `movements = rows.slice(-256)`, then, if the
  earliest purchase is missing, `movements = [earliestPurchase,
  ...movements].slice(-(256 + 1))` (:161-177).
- `nextMovementId` derives the next id from retained rows only
  (livestock-movements.ts:64-72); `movementCertificateId` does the same for
  certificates (:105-121).
- The invariant caps `herd.movements` at 256 and requires unique ids
  ([[src/farmbench/engine/state/invariants-livestock.ts]],
  invariants-livestock.ts:153-195).

## Gap (Medium): the preserving append can exceed the invariant cap

When the earliest purchase row is older than the last 256 rows, the append
yields 257 rows. The next `assertStateInvariants` pass rejects it with
`herd <id> movements must be a bounded array` (a `TypeError` at the phase
boundary), so a herd with a long movement history can fail the run.

## Gap (Low): ids are reused after the window rolls

Because both high-water marks read only the retained window, dropping old rows
lets `MV-<herd>-<n>` and `MOV-<year>-<day>-<herd>-<n>` be reissued. The doc says
the id comes from a persisted high-water mark; no such persisted field exists.

## Verdict

Gap. See `findings-and-fixes.md` F-39-1 and F-39-2. Runtime not re-probed.
