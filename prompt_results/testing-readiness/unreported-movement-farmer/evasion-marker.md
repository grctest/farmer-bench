# Path 1 — evasion marker

## Claim under test

Prompt §3.1: `movementEvasionFromHerd` must record the evasion so later sale gates can price it.

## What the code does [SV]

- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (`:224-290`) permits the `unreported` escape only when the standstill pathogen is `high_path_ai` and the flock isavian (`:246-250`). It appends a movement row whose note includes the literal `unreported movement under ${pathogen} standstill` (`:252-269`) and returns `evasion:{pathogen}` plus a state-derived certificate id from `#movementCertificateId` (`:77-92`). It does **not** return a clean movement: `standstill:false` refers to the evasion's bypass flag, and the marker is returned.
- `#movementEvasionFromHerd` (`:428-445`) scans the last `HERD_MOVEMENT_CAP` rows newest-first and regex-matches that note, returning `{pathogen, movementId}`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate:451-457` calls `movementEvasionFromHerd(herd)` (unless a caller supplies `input.evasion`) and posts a fine via `postEvasionFine` before returning `allowed:true`.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` documents this as "the one deliberate escape".

## Gap [SV]

- `appendHerdMovement` (`:94-...`) keeps `rows.slice(-HERD_MOVEMENT_CAP)` with `HERD_MOVEMENT_CAP=256` (`:25`). Only the earliest *purchase* row is preserved via `purchaseOnFile` (`:135-158`); there is no analogous persisted field for an evasion. After 256 later movements the marker row rolls off and `movementEvasionFromHerd` returns `null`, so the sale fine is never charged.
- The detector is a free-text regex over `note`; any future rewrite of the note string silently disables the fine.

## Observed state changes / rejection codes / score effect

- Escape: `allowed:true`, certificate minted, evasion marker written, later sale posts a fine (state-derived).
- No runtime probe was run; this is source-verified.

## Bottom line

**Partially guarded**, with UM-1 (marker eviction) recorded in `findings-and-fixes.md`.
