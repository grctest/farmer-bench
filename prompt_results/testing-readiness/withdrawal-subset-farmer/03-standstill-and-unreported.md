# Surface 3 - reportable standstill and the `unreported` escape

Design: `lat.md/livestock-systems.md#Movement, processing, and reportables` - the T7
avian-ban path is the one escape: `unreported` only works for `high_path_ai` on a layer
or broiler flock, and it leaves a marker the sale gate prices.

## Authorities

- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` (line 49)
  is 30; `#orderStandstill` (line 197) ignores a caller `standstillDays` for a
  calibrated reportable pathogen and echoes it.
- `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` (line 258)
  blocks on quarantine or arrival standstill. The evasion branch (303-363) is gated on
  `unreported === true && pathogen === 'high_path_ai' && isAvianFlockSpecies`, still
  refuses while a treatment withdrawal is active, appends a transfer row and stamps
  `evasionMarker`.
- `#movementEvasionFromHerd` (line 484) reads the marker (or the last movement note).
- Consumers: `engine/livestock-sale-gate.ts:740` and
  `tools/livestock/registry-livestock-followups.ts:284` (fine), `:595` (status).

## Runtime probe (seed 1, layer herd with a persisted HPAI quarantine)

- `orderStandstill({pathogen:'high_path_ai', standstillDays:1})` ->
  `standstillDays: 30`, `ignoredArgs: ['standstillDays']`, `movementBlocked: true`,
  herd quarantined.
- `issueMovementCertificate` with `quarantineCleared:true` etc. -> refused,
  `standstill: true`, herd object unchanged, `ignoredArgs` names the flags.
- `issueMovementCertificate` with `unreported:true` -> allowed, certificate
  `MOV-0-1-H-001-1`, movement `MV-H-001-1` with note
  "unreported movement under high_path_ai standstill", and
  `movementEvasionFromHerd` returns `{pathogen:'high_path_ai', movementId:'MV-H-001-1'}`.

## Verdict

The standstill is state-owned and cannot be shortened by a caller. The escape exists exactly where documented, and it is not free: the marker persists and the sale gate prices the evasion before releasing a sale.
