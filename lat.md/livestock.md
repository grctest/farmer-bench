# Livestock and apiary

Herds, colonies, and dairy systems model animal production, health, and welfare under detail levels.

Livestock is optional per run and scales from herd aggregates to cohorts and individuals. The apiary adds pollination and honey as a separate enterprise. See [[architecture#Rulesets and comparability]] for detail selection.

## Herds

Herd-level state covers head count, feed, health, and production per species.

[[src/farmbench/engine/state/herd-state.ts#HerdState]] is the core shape, and [[src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS]] bounds capacity. [[src/farmbench/engine/livestock.ts#updateLivestock]] and [[src/farmbench/engine/livestock.ts#mortalityCheck]] are compatibility shims; the live daily path is [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] through [[src/farmbench/engine/livestock-tick-helpers.ts#settleMortality]], which settles integer head loss and the mortality debt. [[src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays]] projects surviving head from the calibrated baseline and is advisory only — it is not the settlement authority inside `settleMortality`, so never credit it with an actual death or sale. `get_herd_status` publishes each herd's ledger-derived care ages, neglect flag and reasons from [[src/farmbench/engine/care.ts#careStatus]], so an agent can see due feed, water, bedding, vet and inspection work without hidden truth.

## Detail levels

Cohort and individual detail add genetics, growth, disease, and welfare resolution.

[[src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail]] drives finer simulation when the run selects cohort or individual detail via [[src/farmbench/engine/run-config.ts#resolveLivestockDetail]]. Feed, ration, breeding, health, and welfare modules operate on the same herd state, so detail upgrades never fork the scoring path. [[src/farmbench/engine/livestock-growth.ts#advanceReproduction]] is an advisory one-step reproduction projection (sow 114-day gestation, 10-piglet litter); the live breeding authority is [[src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation]] on the Night tick and [[src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight]] for timed AI. Do not attribute a farrowing or conception to the growth-curve helper alone.

## Apiary

Colonies forage, pollinate crops, and produce honey under weather and placement constraints.

[[src/farmbench/engine/bees.ts#createApiarySystem]] runs colonies, [[src/farmbench/engine/bees.ts#updateColony]] advances them, and [[src/farmbench/engine/bees.ts#pollinationFactor]] converts effective hives into crop benefit. [[src/farmbench/engine/bees.ts#effectiveHives]], [[src/farmbench/engine/bees.ts#requiredHivesPerAcre]], and [[src/farmbench/engine/bees.ts#resolveHoneyOversupply]] encode placement and market limits. Site quality is graded by [[src/farmbench/engine/apiary-quality.ts#assessHiveSiting]] and [[src/farmbench/engine/apiary-quality.ts#geographyForageFactor]], bloom nectar by [[src/farmbench/engine/apiary-quality.ts#bloomBonusForField]] over a [[src/farmbench/engine/apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS]] window, and saleable honey by [[src/farmbench/engine/apiary-quality.ts#harvestCapacity]] and [[src/farmbench/engine/apiary-quality.ts#buyerStanding]]. Unplanned moves cost health through [[src/farmbench/engine/bees.ts#hiveMoveStress]], and bumper honey is discounted at [[src/farmbench/engine/bees.ts#HONEY_OVERSUPPLY_DISCOUNT_SHARE]] with [[src/farmbench/engine/bees.ts#HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK]] carryover. The calibrated bloom calendar, surplus/reserve honey bands, Varroa treatment economics, winter-loss curve and pollination contract terms are in [[src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR]] and [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY]], re-exported from [[src/farmbench/engine/bees.ts]]. [[src/farmbench/engine/bees.ts#deriveSplitReady]] and [[src/farmbench/engine/bees.ts#deriveWinterRisk]] publish split readiness and a winter-risk band from population, syrup reserve, withdrawal, mites and survivors; both reach `ApiaryObservation` and `get_apiary_quality` with an enabling-tool hint.

## Dairy and processing

Dairy adds milking, cooling, grade, and dry-off; processing adds sale and auction paths.

[[src/farmbench/engine/dairy-operations.ts#dailyMilkKg]] and [[src/farmbench/engine/dairy-operations.ts#lactationCurveFraction]] model yield, while [[src/farmbench/engine/dairy-operations.ts#milkGrade]] and [[src/farmbench/engine/dairy-operations.ts#shouldDryOff]] handle quality and lifecycle. [[src/farmbench/engine/livestock-processing.ts]] prices slaughter and auction outcomes against the market. Milk components are derived and priced by [[src/farmbench/engine/dairy-operations.ts#deriveMilkComponents]] and [[src/farmbench/engine/dairy-operations.ts#milkComponentPricing]], with [[src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor]] discounting high cell counts; [[src/farmbench/engine/dairy-operations.ts#dairyTankTick]] tracks tank temperature and [[src/farmbench/engine/dairy-operations.ts#tankDumpNotice]] flags a failed cold chain. Calibrated Wood's lactation Y(t) = a t^b e^-ct, 305-day lactation with 60-day dry-off, Class III bases, 3.1%/3.8% component gates and SCC premium/penalty/rejection are in [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY]] via [[src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay]], [[src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt]] and [[src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue]].

## Owner load and wellbeing

Owner labour is unpriced but bounded, with sustained overload raising slips and injury risk.

[[src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS]] and [[src/farmbench/engine/wellbeing-system.ts#REST_DAY_AFTER_DAYS]] cap the schedule, [[src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected]] flags sustained overload, and [[src/farmbench/engine/wellbeing-system.ts#slipRate]] prices the resulting risk. Injury pay and availability come from [[src/farmbench/engine/wellbeing-system.ts#OWNER_SICK_PAY_CENTS_PER_DAY]], [[src/farmbench/engine/wellbeing-system.ts#OWNER_DISABILITY_WAITING_PERIOD_DAYS]], and [[src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable]].

## Poultry lifecycle and hatchery

An optional per-herd poultry seam models incubation, pullet rearing, layer lighting and molt without changing head-count purchasing for unregistered flocks.

[[src/farmbench/engine/poultry.ts#registerPoultryCycle]] opts a layer or broiler herd in; [[src/farmbench/engine/poultry.ts#setIncubatorEggs]] books fertile eggs and [[src/farmbench/engine/poultry.ts#advanceHatcheryNight]] resolves a seeded hatch on the `hatchery` stream after the incubation window. [[src/farmbench/engine/poultry.ts#placeChicks]] starts the rearing clock under the housing cap, and [[src/farmbench/engine/poultry.ts#advanceLayerProgramNight]] moves pullets to lay and recovers shell quality after a molt, while [[src/farmbench/engine/poultry.ts#layerProductionFactor]] applies photoperiod and molt multipliers to egg output in the daily tick. [[src/farmbench/engine/poultry.ts#startForcedMolt]] prices a persistency reset; [[src/farmbench/engine/poultry.ts#poultryAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]. The tool surface is [[src/farmbench/tools/registry/poultry.ts#poultryToolEntries]] (`manage_poultry`) and [[src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState]] validates the seam.
