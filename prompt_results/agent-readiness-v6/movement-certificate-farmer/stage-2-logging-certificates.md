# Stage 2 - Logging and certificates

Does `manage_livestock action=movement` (aliases `movement_permit`, `movement_paperwork`) admit `herdId`, integer head/animal scope, premises/counterparty ids, optional `certificateId`, `note`, `unreported`, and does it both issue a permit and append a movement record within a live retention cap?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action and schema | Handler | Engine | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=movement|movement_permit|movement_paperwork` | `registry-livestock-followups.ts#manageLivestockFollowups` action table (`movement_permit`, `movement_paperwork` aliases at 1569-1570) | - | - | - | `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup` | source-verified |
| Herd + scope | `herdId`, `head`/`headCount`, `animalIds`/`tag`/`cohortId` | `parseAnimalScope` | - | - | - | `src/farmbench/engine/livestock-cohorts.ts#parseAnimalScope` | source-verified |
| Premises/counterparty | `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId` | `stringArgAny` | - | movement row `premisesId`, `counterpartyId` | - | same | source-verified |
| Certificate | caller `certificateId` | echoed as ignored (never accepted as proof); the id is minted from state by `movementCertificateId` | - | `movements[].certificateId` | - | `src/farmbench/engine/livestock-movements.ts#movementCertificateId`, `#IGNORED_MOVEMENT_CLEAR_FLAGS` | source-verified |
| Permit + append | - | `issueMovementCertificate` checks arrival standstill, quarantine, withdrawal, head validity, then `appendHerdMovement({kind:'transfer', certificateId, ...})` | - | `herd.movements` | - | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#appendHerdMovement` | source-verified |
| Retention cap | - | `HERD_MOVEMENT_CAP` = 256, newest kept, earliest purchase pinned | - | - | - | `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | source-verified |
| Paged read | `get_livestock_movements` | `movementPage` cursor/limit (limit 1..200) | - | - | - | `#movementPage` | source-verified |

## Findings

- **F1 (Critical): the movement ledger can exceed its own invariant.** `appendHerdMovement` slices to 256, then prepends the earliest purchase when it was trimmed and slices to `-(HERD_MOVEMENT_CAP + 1)` = 257 rows (`src/farmbench/engine/livestock-movements.ts` lines 161-177). `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` throws when `movements.length > 256` (line 154). After 256 later movements on a purchased herd, the night close fails with a `TypeError` (harness-class). Fix: do not prepend the purchase row (`purchaseOnFile` already persists its date and certificate), or slice to exactly `HERD_MOVEMENT_CAP` after prepending. See F2 for the duplicated cap.
- **F2 (Low): the cap is duplicated.** `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` is a literal `256` with a "mirrors HERD_MOVEMENT_CAP" comment, not a re-export. Fix: `export { HERD_MOVEMENT_CAP as MOVEMENT_RECORD_CAP } from './livestock-movements.ts'`.
- Correct: `unreported:true` is a priced violation (fine plus exposure of a contacted flock), not a bypass; head validity is checked before the append so an evasion cannot persist an impossible row; certificate ids come from a high-water mark over retained rows.

## Fix detail

`appendHerdMovement` (F1). Positive regression: a purchased herd with 300 later movements keeps at most 256 rows and `assertLivestock` passes; the purchase certificate remains resolvable through `purchaseOnFile` in `certificateForHerd`. Negative regression: an unbounded movements array still fails the invariant.
