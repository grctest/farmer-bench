# Path 3 - Projections are inert

Claim under test: `survivorsAfterDays` and genetics helpers must not change
inventory or cash (`lat.md/livestock.md#Herds`).

## Source evidence (source-verified)

- `survivorsAfterDays` (`src/farmbench/engine/calibrated-livestock.ts:158`) is a
  pure projection of surviving head; it has no caller outside its module (grep
  in this checkout).
- `projectHerdStructure` (`src/farmbench/engine/livestock-genetics.ts`) is a
  pure projection with no live caller; `selectMatings` is called only from the
  read-only genetics status path in
  `src/farmbench/tools/livestock/registry-livestock-depth.ts:1019`.
- The live mortality authority is `settleMortality` in
  `src/farmbench/engine/livestock-tick-helpers.ts`, and live breeding is
  `advanceHerdGestation`/`advanceReproductionNight` (`lat.md/livestock.md#Detail
  levels`).

## Observed state changes

None - pure functions over supplied state.

## Rejection codes

`RangeError`/`TypeError` for malformed engine inputs; the tool rejects
replacement-rate assumptions outside 0..1 with `VALIDATION_ERROR`.

## Score effect

None; they inform planning reads only.

## Verdict

PASS (source-verified).
