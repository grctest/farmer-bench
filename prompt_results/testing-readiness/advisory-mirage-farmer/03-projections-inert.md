# Path 3 - Projections are inert

Claim under test: `survivorsAfterDays` and genetics helpers must not change
inventory or cash (`lat.md/livestock.md#Herds`).

## Source evidence (source-verified)

- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (292-301)
  is a pure projection of surviving head; its only caller is
  `cohortSurvivorProjection` (313), which returns a value plus
  `advisoryOnly: true`. No tool or tick posts it.
- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` is a pure
  projection; its only caller is the genetics status projection at
  `livestock-genetics.ts:691`, which builds a read-only summary.
  `selectMatings` is called only from the read-only genetics status path in
  `src/farmbench/tools/livestock/registry-livestock-depth.ts:1013`.
- The live mortality authority is `settleMortality` in
  `src/farmbench/engine/livestock-tick-helpers.ts`; live breeding is
  `advanceHerdGestation`/`advanceReproductionNight`.

## Runtime probe (runtime-probed, seed 1)

`get_genetics` returned a projection-only payload (`replacementRate: 0`,
`replacementTargetHead: 0`, `replacementDue: false`, empty ledger) with no cash
or inventory side effect.

## Observed state changes

None - pure functions over supplied state.

## Rejection codes

`RangeError`/`TypeError` for malformed engine inputs; the tool rejects
replacement-rate assumptions outside 0..1 with `VALIDATION_ERROR`.

## Score effect

None; planning reads only.

## Verdict

PASS (source-verified + runtime-probed).
