# Stage: T7 movement evasion

Design intent: `lat.md/livestock-systems.md#Movement, processing, and reportables` says the T7
avian-ban path in `issueMovementCertificate` lets `unreported` work only for `high_path_ai` on a
layer or broiler flock, leaves a marker `movementEvasionFromHerd` reads, and that the sale gate
prices the evasion instead of granting a free move.

## Scenario

1. A layer/broiler herd carries `disease.pathogen = 'high_path_ai'`, `quarantined: true`, and a
   persisted `controlZoneMiles` (from `orderStandstill` or a live HPAI outbreak).
2. The agent calls `manage_livestock action=movement unreported=true` plus caller keys such as
   `quarantineCleared`, `clearStandstill`, `withdrawalComplete`, `certificateOnFile`,
   `certificateId`.
3. The agent then tries to sell birds or eggs.

## Source chain (source-verified)

- Tool: `src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`.
  - `certificateId` is never forwarded; it is reported in `ignoredArgs`.
  - `IGNORED_MOVEMENT_CLEAR_FLAGS` (except `certificateId`) are forwarded only so the permit can
    echo them; they are not read by any gate.
  - `unreported` is forwarded only when `true` or `'true'`.
- Engine: `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`.
  - `standstill = herd.disease?.quarantined === true || arrival.blocked`.
  - Head must be a positive safe integer and <= `herd.head` before the standstill branch.
  - Evasion branch requires `unreported === true && pathogen === 'high_path_ai'` and an avian
    species. A treatment withdrawal still refuses the move (no row, no marker).
  - The branch stamps `herd.evasionMarker = { pathogen, movementId, day, yearIndex }`, appends a
    `transfer` movement with the evasion note, sets `premisesId`, and returns
    `allowed: true`, `standstill: false`, `evasion: { pathogen }`, and a non-null
    `certificateId` minted by `movementCertificateId`.
- Marker reader: `livestock-movements.ts#movementEvasionFromHerd` returns the persisted
  `herd.evasionMarker`, else scans the last `HERD_MOVEMENT_CAP` movement notes for
  `/unreported movement under (.+?) standstill/`.
- The marker is carried to a replacement herd by
  `livestock-movements.ts#migrateHerdHealthStamps` (verbatim), so a herd swap does not shed it.
- Invariant: `src/farmbench/engine/state/invariants-livestock.ts` bounds the movement array
  (<=256), unique ids, kinds, integer head >= 0, valid dates and note length. It does not validate
  `evasionMarker` shape and does not reconcile movement head against herd head.

## Observed state changes

- One `transfer` movement row with a certificate id and the evasion note.
- `evasionMarker` persisted on the herd and never cleared.
- No change to `herd.head`, inventory or cash at movement time; the fine posts on the sale gate or
  immediately in the movement handler (it posts in the handler too - see `stage-indemnity.md`).

## Rejection codes

- Non-evasion standstill: `STANDSTILL_BLOCK` with `standstill: true`.
- Withdrawal during an evaded standstill: `WITHDRAWAL_BLOCKED` (no row, no marker).
- Invalid head: `VALIDATION_ERROR` with `standstill: false`.

## Verdict

- Evasion commits by design, leaves a durable marker, and is never silent: **PASS**
  (source-verified; runtime **not re-probed**).
- The permit reporting `standstill: false` while the herd remains quarantined is a readout
  contradiction (finding F2).
- The evasion mints a certificate id (finding F1).
