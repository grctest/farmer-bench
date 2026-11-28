# Stage 2 — Logging and certificates (Fully functional)

`manage_livestock action=movement` and its aliases issue the permit and append a bounded, paginated movement record with caller forgery ignored.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | aliases `movement_permit`/`movement_paperwork` (`registry-livestock-followups.ts:1367-1368`); action documented in `livestock.ts:90` |
| Executed | Pass | source-verified | `issueMovementCertificate` (`livestock-movements.ts:224`), `appendHerdMovement:133`, count/scope parsing (`followups.ts:151-163`) |
| Effective | Pass | source-verified | certificate minted from persisted history; `certificateId` caller label ignored (`followups.ts:149-150`) |
| Durable | Pass | source-verified | `movementPage`/`HERD_MOVEMENT_CAP` paging; earliest purchase row retained |

## Trace

Aliases `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, integer `head`/`headCount`, optional `certificateId`, `note`, `unreported` are handled. `unreported:true` is a guarded violation path, not a bypass. MV-03 resolved.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Permit + record written | source-verified | `livestock-movements.ts#issueMovementCertificate:224`, `#appendHerdMovement:133` |
| Caller certificate ignored | source-verified | `registry-livestock-followups.ts:149-150` |

Finding MV-03 resolved. No runtime probe.
