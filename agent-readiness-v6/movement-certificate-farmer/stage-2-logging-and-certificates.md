# Stage 2 — Logging and certificates

## Stage verdict

Partially functional. `manage_livestock action=movement` issues a permit and appends a bounded movement record with aliases and chain-audit evidence; caller-supplied certificate IDs are accepted verbatim and record rollover can erase the purchase evidence (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=movement` and its `movement_permit`/`movement_paperwork` aliases: `herdId`, integer `head`/`headCount`, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, optional `certificateId`, `note`, `unreported`, retention cap and paginated reads.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, phase `M/A/E`; `movement` action in `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` action table. | source-verified |
| Provider schema / fallback / aliases | Fallback admits `head`/`headCount`, `toPremisesId`, `counterpartyId`, `certificateId`, `note`, `unreported`; `TOOL_ARG_ALIASES` mirrors `to_premises_id`, `counterparty_id`, `certificate_id`, `head`. | source-verified |
| Dispatcher validation | `validateToolArgs` over closed fallback; scope errors return `VALIDATION_ERROR`/`ANIMAL_NOT_FOUND`. | source-verified |
| Handler | `movementFollowup` (:108-289) resolves aliases, parses animal scope, calls `issueMovementCertificate`, writes chain audit and returns the certificate/head. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (:136-234) and `#appendHerdMovement` (:39-80): integer head, date bounds, cap 256 with `slice(-256)`. | source-verified |
| Scheduler / Night caller | None; movement logging is synchronous. | source-verified |
| Persisted state / invariants | `HerdMovementRecordState` rows with id `MV-{herd}-{n}`; `assertLivestock` and `assertStateInvariants` validate movement shape. | source-verified |
| Observation | `get_livestock_movements`, `get_herd_status.movements/certifications`, `buildObservation`. | source-verified |
| Ledger / NAV / scoring | Unreported high-path-AI evasion posts a bounded fine and violation; ordinary moves post nothing. | source-verified |

## Positive path

A cleared herd moves 10 head to a new premises; a certificate is issued, a movement row and a chain-audit records row are appended, and the certificate is returned to the agent.

## Negative / guard path

Standstill → `STANDSTILL_BLOCK`; head above herd head or non-integer → `VALIDATION_ERROR`; `unreported:true` under high-path AI commits the move but books a violation/fine rather than a bypass.

## Citations

`src/farmbench/tools/livestock/registry-livestock-followups.ts:108-289`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#appendHerdMovement`, `#HERD_MOVEMENT_CAP`; `src/farmbench/engine/chain-audit.ts#recordChainAudit`.

## Stage findings

- **MV-02 — Medium:** `issueMovementCertificate` uses `input.certificateId ?? generated` (:148-150,:208-210) and `movementFollowup` forwards caller `certificateId` (:121,146-148), so certificate labels are caller-controlled even though the movement record is state-owned.
- **MV-01 — High (stage 7):** `slice(-HERD_MOVEMENT_CAP)` can drop the original purchase row; see stage 7.
