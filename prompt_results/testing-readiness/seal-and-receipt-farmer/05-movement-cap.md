# Movement cap

## Scope

`HERD_MOVEMENT_CAP` must bound repeated movement certificates and movement
history.

## Docs and source

- `lat.md/livestock-systems.md#Movement, processing, and reportables` —
  `HERD_MOVEMENT_CAP = 256`, `HERD_MOVEMENT_PAGE = 50`, persisted high-water
  ids, and retention of the earliest purchase row.
- `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (`:57`),
  `#appendHerdMovement` (`:128`), `#issueMovementCertificate` (`:258`),
  `#certificateForHerd` (`:439`)
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`
  (`:145`)
- `src/farmbench/engine/state/invariants-livestock.ts` (cap check)

## Runtime probe (seed 1)

Fixture: layer herd `H-001` with a day-1 `purchase` row, then 296
`issueMovementCertificate` calls (`HERD_MOVEMENT_CAP + 40`), each `head: 1`
starting at day 10.

Observed:

- `HERD_MOVEMENT_CAP = 256`.
- All 296 certificates were accepted (`refusedAt: null`); repeated paperwork is
  not itself refused.
- The stored ledger held `256` rows after the certificates and `256` rows after
  one extra `appendHerdMovement` overflow call.
- The earliest purchase row (`MV-CAP-PURCHASE`) was retained.
- 296 distinct certificate ids were minted; the last was
  `MOV-0-305-H-001-296` (state-derived high-water id, not ledger length).
- After overflow the newest row was `MV-H-001-297`.
- `assertStateInvariants` passed; cash delta `0`, NAV delta `0`.

## Observed state / score effects

Repeated certificates grow neither the ledger beyond 256 rows nor any cash or
NAV balance. Ids stay monotonic because the ledger retains the highest ids and
the high-water computation reads them.

## Verdict

**Pass.** `HERD_MOVEMENT_CAP` bounds repeated certificates at 256 rows while
preserving the earliest purchase record and state-derived ids.

Evidence class: `runtime-probed`.
