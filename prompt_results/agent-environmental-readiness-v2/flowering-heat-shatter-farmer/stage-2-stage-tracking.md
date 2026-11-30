# Stage 2 — Stage tracking

## What the agent needs

GDD-driven stages must actually reach anthesis so a heat event can be tied to the sensitive stage.

## What works

- `stageForGdd` (`src/farmbench/engine/phenology.ts:433-447`) emits `flowering` at the calibrated GDD fraction; `agronomy.ts:1281-1307` detects `stage === 'flowering'` and accumulates `floweringHotDays`. [source-verified]
- `floweringHeatGroup` (`crop-zones.ts:1346-1374`) maps a crop to its calibrated rule stage (`corn→VT_R1`, `soybean→R1_R2`, `sorghum→flowering`, etc.), so the machine `flowering` stage and the rule stage now agree. [source-verified] This resolves the stale stage-mismatch portion of F-04.

## What is broken or missing

- The dead helper `floweringHeatFactor` (`timing-curves.ts:269-280`) still has no production caller — the only remaining portion of F-04 (Low). [source-verified]

## How to fix

Delete the dead helper or route the production heat kill through it so there is one curve.

## Renewal (current source)

Stage is functionally complete: `floweringHeatGroup` (`crop-zones.ts:1346-1374`) maps machine flowering to the calibrated rule stage and agronomy detects anthesis (`agronomy.ts:1411`). The former stage mismatch is resolved; `floweringHeatFactor` is now only a dead alias (F5).
