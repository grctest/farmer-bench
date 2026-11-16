# Livestock and apiary

Herds, colonies, and dairy systems model animal production, health, and welfare under detail levels.

Livestock is optional per run and scales from herd aggregates to cohorts and individuals. The apiary adds pollination and honey as a separate enterprise. See [[architecture#Rulesets and comparability]] for detail selection.

## Herds

Herd-level state covers head count, feed, health, and production per species.

[[src/farmbench/engine/state/herd-state.ts#HerdState]] is the core shape, and [[src/farmbench/engine/livestock.ts#HERD_HOUSING_CAPS]] bounds capacity. [[src/farmbench/engine/livestock.ts#updateLivestock]] and [[src/farmbench/engine/livestock.ts#mortalityCheck]] run the daily update through [[src/farmbench/engine/livestock.ts#createLivestockSystem]], while [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] advances a herd within a tick.

## Detail levels

Cohort and individual detail add genetics, growth, disease, and welfare resolution.

[[src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail]] drives finer simulation when the run selects cohort or individual detail via [[src/farmbench/engine/run-config.ts#resolveLivestockDetail]]. Feed, ration, breeding, health, and welfare modules operate on the same herd state, so detail upgrades never fork the scoring path.

## Apiary

Colonies forage, pollinate crops, and produce honey under weather and placement constraints.

[[src/farmbench/engine/bees.ts#createApiarySystem]] runs colonies, [[src/farmbench/engine/bees.ts#updateColony]] advances them, and [[src/farmbench/engine/bees.ts#pollinationFactor]] converts effective hives into crop benefit. [[src/farmbench/engine/bees.ts#effectiveHives]], [[src/farmbench/engine/bees.ts#requiredHivesPerAcre]], and [[src/farmbench/engine/bees.ts#resolveHoneyOversupply]] encode placement and market limits.

## Dairy and processing

Dairy adds milking, cooling, grade, and dry-off; processing adds sale and auction paths.

[[src/farmbench/engine/dairy-operations.ts#dailyMilkKg]] and [[src/farmbench/engine/dairy-operations.ts#lactationCurveFraction]] model yield, while [[src/farmbench/engine/dairy-operations.ts#milkGrade]] and [[src/farmbench/engine/dairy-operations.ts#shouldDryOff]] handle quality and lifecycle. [[src/farmbench/engine/livestock-processing.ts]] prices slaughter and auction outcomes against the market.
