# 01 — Unreported escape (T7 avian-ban path)

Grounding: `lat.md/livestock-systems.md#Movement, processing, and reportables` (the `unreported`
escape is avian-HPAI only and leaves a marker), `lat.md/tool-domains.md#Result codes`.

## What the code does

`issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`,
lines 258-410):

1. Computes `ignoredArgs` from `IGNORED_MOVEMENT_CLEAR_FLAGS` (lines 262, 97-106).
2. Resolves arrival standstill and treatment withdrawal (264-277).
3. Treats the herd as under standstill when `herd.disease?.quarantined === true || arrival.blocked`
   (277).
4. Validates positive integer head and `head <= herd.head` (281-302).
5. In the standstill branch, admits the move only when all of:
   `input.unreported === true`, `pathogen === 'high_path_ai'`, `isAvianFlockSpecies(herd.speciesId)`
   (303-309). A live withdrawal still refuses (312-322).
6. On evasion it mints a certificate id from state (`movementCertificateId`), sets
   `evasionMarker = {pathogen, movementId, day, yearIndex}`, appends a `transfer` movement with
   the certificate and an evasion note, and returns
   `{allowed: true, certificateId, reason: null, standstill: false, evasion: {pathogen}}`
   (323-362).

`movementEvasionFromHerd` (lines 484-511) reads `herd.evasionMarker` first and falls back to the
newest movement note matching `/unreported movement under (.+?) standstill/`. The marker is also
carried to a replacement herd by `migrateHerdHealthStamps` (lines 740-785).

## Runtime probe (seed 1, layer flock H-001)

Sequence: report `respiratory` (accepted), then report `high_path_ai` (accepted, 30-day
standstill + 6.2-mile control zone), then a movement without `unreported` and one with it.

- Plain movement: `STANDSTILL_BLOCK` (standstill true).
- `unreported: true` movement: `OK`, `certificateId: MOV-0-1-H-001-1`, `evasion: true`,
  `pathogen: high_path_ai`, `evasionFineCents: 25000`, `evasionFinePosted: true`.
- Immediately after: `standstill_status` still `active: true`, `daysRemaining: 30`,
  `controlZoneMiles: 6.2`; a live sale returns `QUARANTINE_BLOCK`.

Also probed: with a `respiratory` standstill (not HPAI), `unreported: true` is still refused with
`STANDSTILL_BLOCK`, so the escape is pathogen-scoped as documented.

## Assessment

The escape is narrow, marked and never free. It does not clear the disease, does not clear
withdrawal, and does not enable a sale while quarantine is active. The one shape problem is
that the evasion returns the same `allowed`/`certificateId` surface as a lawful movement; see
finding UM-3 and document 04.
