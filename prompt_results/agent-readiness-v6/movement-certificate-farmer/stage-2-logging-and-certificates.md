# Stage 2 — Logging and certificates (movement-certificate farmer)

**Stage verdict: Fully functional.** `manage_livestock action=movement` issues the permit and appends the record; aliases, integer head scope, destinations, counterparties and retention paging are live.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Movement action + permit/paperwork aliases | `manageLivestockFollowups:76` (`registry-livestock-followups.ts`), aliases `:1367-1373` | source-verified | pass |
| Append/certificate issue/cap | `appendHerdMovement:109`, `issueMovementCertificate:238`, `HERD_MOVEMENT_CAP:39` (`livestock-movements.ts`) | source-verified | pass |
| Caller clear flags / certificateId ignored | `IGNORED_MOVEMENT_CLEAR_FLAGS:68`, `ignoredMovementArgs:81`; handler ignore `followups.ts:149-150` | source-verified | pass (resolves MV-03) |
| Earliest purchase row retained on rollover | `appendHerdMovement:147,160` | source-verified | pass (refutes prior drift) |

## Complete trace

- **Public tools / exact schema:** `manage_livestock action=movement` with `herdId`, integer `head`/`headCount`, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, optional `certificateId`, `note`, `unreported`.
- **Registration / availability predicate:** `livestockToolEntries:81`; `availableToolsForState:715`; standstill gate in `issueMovementCertificate:238`.
- **Handler → engine:** `appendHerdMovement:109` appends under cap; `issueMovementCertificate:238` issues permit.
- **Scheduler / Night caller:** Night standstill/evasion clock (`movementEvasionFromHerd:453`).
- **Persisted state / invariants:** movement rows with high-water ids; `assertLivestock`.
- **Observation / alert:** movement/certificate readouts.
- **Ledger / NAV:** no fee; sale gates use certificate.
- **Repeatability:** cap rollover retains earliest purchase row.

No open finding at this stage.
