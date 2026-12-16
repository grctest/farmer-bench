# Standstill and the `unreported` escape

Covers `lat.md/livestock-systems.md#Movement, processing, and reportables` (committed-artifact)
against source (source-verified).

## Standstill is authoritative

`orderStandstill` (`src/farmbench/engine/livestock-reportable.ts:195`) ignores a caller
`standstillDays` for reportable pathogens and uses the calibrated per-pathogen window;
`REPORTABLE_STANDSTILL_DAYS` is 30. HPAI on poultry persists `controlZoneMiles` from the
calibrated response. The herd's `disease.quarantined` flag is what `issueMovementCertificate`
and the sale gate read.

## The `unreported` escape

`issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:257`):

- ignores and echoes caller clear flags from `IGNORED_MOVEMENT_CLEAR_FLAGS` (86):
  `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`,
  `withdrawalCleared`, `withdrawalComplete`, `certificateId`;
- still runs `checkLivestockSaleAllowed` when a tick is supplied, so an evasion does not
  clear a treatment withdrawal (returns "treatment withdrawal blocks movement" with no row
  and no marker);
- allows `unreported: true` only for `high_path_ai` on an avian flock, appends a movement row
  whose note is `unreported movement under high_path_ai standstill`, and stamps
  `herd.evasionMarker`;
- returns `standstill: false` and `evasion: null` for an ordinary blocked move.

`movementEvasionFromHerd` (`src/farmbench/engine/livestock-movements.ts:483`) reads the
persisted marker (or the last movement note), and the sale gate consumes it
(`livestock-sale-gate.ts:740`) to price the evasion (`evasionFineCents`) instead of granting
a clean move.

## Observed outcome

The move is recorded but not clean: the marker persists and the next sale is priced for the
evasion. Caller `quarantineCleared`-style keys have no effect and appear in `ignoredArgs`.
