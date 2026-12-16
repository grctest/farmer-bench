# The `unreported` movement escape

Covers `lat.md/livestock-systems.md#Movement, processing, and reportables` (committed-artifact)
against source (source-verified).

## Conditions

`issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:257`) admits
`unreported: true` only when **all** of the following hold:

- the herd is under a standstill (`disease.quarantined === true` or an arrival standstill);
- the pathogen is `high_path_ai`;
- the species is an avian flock (`isAvianFlockSpecies`).

It also runs the withdrawal check first when a tick is supplied: an active treatment course
returns `allowed: false` with "treatment withdrawal blocks movement", no movement row and no
marker.

## What the escape writes

- `herd.evasionMarker = { pathogen, movementId, day, yearIndex }`;
- one movement row of kind `transfer` with the evasion note;
- a `certificateId` derived from herd state.

`movementEvasionFromHerd` (483) resolves the marker (or the last movement note) so later
gates can price it; `HERD_MOVEMENT_CAP` trimming preserves the earliest purchase row.

## Observed outcome

The move is recorded with `evasion: { pathogen }` and an evasion fine is applied at the next
sale. An ordinary standstill returns `allowed: false`, `standstill: true`,
`certificateId: null`.
