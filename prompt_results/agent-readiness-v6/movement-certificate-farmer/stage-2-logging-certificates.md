# Stage 2 - Logging and certificates

Does `manage_livestock action=movement` (and its `movement_permit`/`movement_paperwork` aliases) accept the documented fields, issue the permit and append the record, and is the retention cap live and paginated?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `movement` action with aliases |
| Reachable | Pass | herd lookup, standstill/withdrawal checked |
| Executed | Pass | handler appends movement and certificate |
| Effective | Pass | certificate is state-derived |
| Observable/recoverable | Pass | rejection names enabling tool; paging |
| Settled/durable | Pass | bounded history retains earliest purchase row |
| Repeatable | Pass | multiple moves within cap |

## Trace

- **Tool/schema:** `movement` (`herdId`, `head`/`headCount` or animal scope, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, optional `certificateId`, `note`, `unreported`).
- **Registration/availability:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` -> `manageLivestockFollowups` (`movement` action).
- **Handler:** movement branch (permit -> herd update -> chain audit record at `:344-354`).
- **Engine mutation:** `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (`:124`), `#issueMovementCertificate` (`:253`).
- **Scheduler/Night caller:** n/a (synchronous); the empty/health pass can migrate stamps later.
- **Persisted state/invariants:** movement rows, certificate ids, high-water id mark; `state/invariants-livestock.ts#assertLivestock`.
- **Observation/alert:** movement page; standstill status.
- **Ledger/NAV:** evasion fine (if any) posts through the ledger.
- **Source symbols:** `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (256), `#HERD_MOVEMENT_PAGE` (50), `#appendHerdMovement`, `#issueMovementCertificate`, `#movementPage`, `#IGNORED_MOVEMENT_CLEAR_FLAGS`; `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` (re-exports `HERD_MOVEMENT_CAP`), `#ANIMAL_PAGE_LIMIT` (50).
- **Evidence class:** source-verified.

## Assessment

Functional. The live cap is `HERD_MOVEMENT_CAP` (256); `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts` now re-exports it, so there is one authority (prior MV-01 resolved). `movementPage` clamps pages, and `appendHerdMovement` deliberately retains the earliest purchase row when trimming so the six-day arrival standstill stays provable. Caller clear flags such as `certificateOnFile`, `withdrawalCleared` and `quarantineCleared` are reported but never honoured.
