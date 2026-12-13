# Stage 4 - Stage consequence

Does a chill-reduced population change stand quality and eventual grade through the
planting settlement path?

**Verdict: PARTIAL.** Population and the establishment bonus reach yield and value. They do
not reach grade, and the positive bonus is diluted 100x on zoned fields.

## What reaches yield

- `src/farmbench/engine/yield.ts#yieldPotential` (lines 17-25) is
  `catalogMaxYield * soilClassMultiplier * plantingFitness * seedQuality * populationFactor`.
  `populationFactor` is the chill-scaled stand population.
- Whole-field settlement multiplies the result by `(1 + establishmentBonus)`
  (`src/farmbench/engine/crop-completion.ts`, lines 1033-1054), where
  `establishmentBonus = establishmentBonusPct({..., priorBonusPct: field.transplantBonusPct})`
  (lines 994-998). The cap is `MAX_ESTABLISHMENT_BONUS = 0.05`
  (`src/farmbench/engine/yield.ts`, lines 492-515).
- Harvest settlement converts biological yield into a lot; `computeNav`
  (`src/farmbench/engine/scoring.ts#computeNav`, line 1063) values inventory and growing
  crops through `navCore` with the `growing` haircut bucket. The credit is therefore
  economically live, not notice-only.

## What does not reach grade

Grade is produced from quality and moisture at harvest (`src/farmbench/engine/harvest.ts`,
`harvestGrade`), and population does not enter the daily quality product
(`src/farmbench/engine/phenology.ts#dailyQualityProduct`). A thinner stand lowers yield, not
grade. The only population-to-quality path is `alfalfaEstablishmentFactor`
(`src/farmbench/engine/crop-quality.ts`, line 572), which does not apply to the six
transplant crops. This is a design consequence, not a broken seam, but it means the stage
question's "eventual grade" half is answered *no*.

## Zoned unit mismatch (new finding)

On zoned fields - the default in this project (`SPATIAL_DEFAULTS` enables zones and every
field gets opening zones from `buildOpeningStripZonesForField`) - the producer stores
`field.transplantBonusPct` as a fraction (0.02 for pumpkin; the field invariant allows
0-0.05, `src/farmbench/engine/state/invariants-foundation.ts`, lines 95-98). The whole-field
consumer treats it as a fraction. The zoned consumer does not:
`src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` computes
`effectiveSeedQuality = seedQuality * (1 + transplantBonusPct / 100)` (lines 839-847),
so a stored 0.02 becomes a 0.02% uplift instead of 2%. The uplift is also applied to
`seedQuality` capped at 1, so a high-quality seed lot absorbs it entirely. This is TCE-03.

## Chill consequence

A cold hand-off night sets `transplantHealthPct = 90` (or 95), which lowers
`planterPopulationFactor` by the same share on both settlement paths, and lowers the bonus
from 2% to 1.8% in the whole-field path. The population loss is the larger economic effect.

## References

- `lat.md/crops.md#Yield and harvest` (yield potential and stress factors).
- `lat.md/crops.md#Planting timing and weather losses` (calendar and weather losses).
- `lat.md/enterprise-economics.md#Ancillary income` (nursery batch value context).
