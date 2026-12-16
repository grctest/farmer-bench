# Stage 2 — Logging and certificates

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `manage_livestock action=movement` (aliases `movement_permit`/`movement_paperwork`) validate herd, head, destination, counterparty, certificate, note and `unreported`, issue the permit and append the record within the retention cap?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock action=movement` (`registry-livestock-followups.ts#manageLivestockFollowups`) |
| Engine | `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (128), `#issueMovementCertificate` (257), `#HERD_MOVEMENT_CAP` (256, line 57), `#movementPage` (412), `#certificateForHerd` (438), `#IGNORED_MOVEMENT_CLEAR_FLAGS` (86), `#ignoredMovementArgs` (103), `#movementEvasionFromHerd` (483) |
| Inputs | head non-negative integer; date valid; `animalIds` ≤ 500; clear flags such as `certificateOnFile`/`withdrawalCleared`/`quarantineCleared` are echoed, not honoured; `unreported` only for HPAI on a layer/broiler flock and leaves an evasion marker
| Retention | newest 256, with the earliest purchase row pinned so the six-day standstill stays provable
| Persisted state | movements, certificates
| Ledger/NAV | none
| Invariant | `assertLivestock` (movements array ≤ 256, lines 153-155)
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable **fail** at the cap boundary.

## Defect (MV-1)
After slicing to the 256 newest rows, the function prepends the earliest purchase row when it was rolled off and slices to `-(HERD_MOVEMENT_CAP + 1)` = `-257`. That yields exactly 257 rows - one above the invariant - so the next validated Night close throws `TypeError: herd <id> movements must be a bounded array`. A herd that has ever purchased stock and then exceeds 256 movements reaches this state deterministically.
