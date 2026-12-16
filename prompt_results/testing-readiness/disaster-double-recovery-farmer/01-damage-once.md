# Path 1 - Damage applied once

Claim under test: hail, frost and heat factors must reduce yield and quality
once, not once per claim (`lat.md/crops.md#Planting timing and weather losses`).

## Source evidence (source-verified)

- Weather damage enters the stand through the agronomy quality product:
  `createAgronomySystem` folds daily stress into `dailyQualityProduct`
  (`src/farmbench/engine/phenology.ts`), and `crop-kill-gates.ts#evaluateCropKillGates` is the single hard-kill verdict shared by whole-field and zoned stands.
- Hail prices through `hailDamageForField`/`hailDamageFactor` in the agronomy
  path (`lat.md/weather.md#Field weather`), frost through the kill gate and
  `timing-curves.ts#frostKillFactor`, heat through
  `timing-curves.ts#floweringHeatYieldFactor`.
- Insurance does not re-apply those factors: `cropClaimReadiness` decides
  readiness and `indemnityCents` prices the shortfall against `APH × coverage`
  from the harvest log. Filing a notice (`reportCropLoss`), a second claim or an
  appeal changes policy fields, not crop state.
- `reportCropLossNotice` is a pure policy update (`insurance-engine.ts`), and a
  second notice in the same year is refused with `ALREADY_FILED`.

## Observed state changes

Weather damage: stand quality/yield and stand status. Claim filing: policy
claim fields and notices. No path re-runs the hail/frost/heat factors.

## Rejection codes

`ALREADY_FILED`, readiness reasons (`no_claim`, `late_notice`,
`missing_documents`, `adjuster_hold`).

## Score effect

One NAV effect from the physical loss; the indemnity is a cash offset, not a
second damage.

## Verdict

PASS (source-verified).
