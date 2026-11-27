# Stage 2 — Logging and certificates (fully functional)

`manage_livestock action=movement` issues a state-derived permit and appends a bounded movement record; caller clear-flags and certificate ids are ignored; the earliest purchase and its certificate survive cap rollover.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts`), `livestockToolEntries` (`tools/livestock/livestock.ts:85`), aliases `movement_permit`/`movement_paperwork` |
| Reachable | Pass | source-verified | phase M/A/E, livestock domain |
| Executed | Pass | source-verified | `issueMovementCertificate` (`livestock-movements.ts:224`), `appendHerdMovement` (:95) |
| Effective | Pass | source-verified | `herdId`, integer `head`/`headCount`, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, `note`, `unreported` all read; `certificateId` caller value listed in `IGNORED_MOVEMENT_CLEAR_FLAGS` |
| Observable | Pass | source-verified | permit id and movement row returned |
| Settled | Pass | source-verified | no cash posting for a movement; ledger append only |
| Repeatable | Pass | source-verified | `HERD_MOVEMENT_CAP=256`, earliest purchase retained with `purchaseOnFile.certificateId` (:133-155) |

## Trace

`appendHerdMovement` builds `rows = [...existing, record]`, then `movements = rows.slice(-HERD_MOVEMENT_CAP)` and re-inserts the earliest purchase row when it rolled off, using a `purchaseOnFile` seam carrying `certificateId` (`livestock-movements.ts:133-155`). `certificateForHerd(herd, ordinal)` reads that seam and movement rows, so a later sale can still find the certificate. `issueMovementCertificate` blocks moves under standstill except the guarded `unreported` HPAI avian path, which leaves an evasion marker read by the sale gate.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Caller certificate ids ignored | source-verified | `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:~47`), `ignoredMovementArgs` |
| Certificate survives cap rollover | source-verified | `appendHerdMovement` :133-155, `certificateForHerd` :383 |

No finding at this stage. No runtime probe.
