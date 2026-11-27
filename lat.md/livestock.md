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

[[src/farmbench/engine/bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD]] pins the Varroa mite-load damage gate at `0.5` on the normalized `miteLevel` scale (50%). It lives in its own dependency-free module so the daily colony tick and the quality advisory agree on one number: [[src/farmbench/engine/bees.ts#updateColony]] applies [[src/farmbench/engine/bees.ts#MITE_HEALTH_DEBIT_PER_TICK]] to colony health only while mite load is above the threshold and recovers +1 health at or below it, while the `get_apiary_quality` advisory rounds the same constant into its "treat before the X% damage gate" message. The value is engine-owned rather than caller-supplied, so changing it moves both the health outcome and the published guidance together.

### Shared apiary gates

[[src/farmbench/engine/apiary-gates.ts]] centralises the colony-id, split-timing and contract-spray gates so every apiary writer agrees on identity and readiness.

[[src/farmbench/engine/apiary-gates.ts#allocateColonyId]] allocates the next monotonic colony id from both live `B-<n>` ids and the persisted `apiaryColonyHighWater` mark declared on `ExtendedSystemsState`; [[src/farmbench/engine/apiary-gates.ts#withColonyHighWater]] stores the new high-water value. The mark prevents reuse of a high-numbered id after winter loss, which a length-based id would cause, and every establish/split writer must persist it to keep the duplicate-id invariant.

[[src/farmbench/engine/apiary-gates.ts#splitGate]] is the single source of truth for split timing. A colony is ready only when it is queenright, has at least 10,000 population, health at or above [[src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT]] (`50`), is outside any honey withdrawal, carries at least 5 kg of syrup, and the day leaves enough season for recovery. Recovery defaults to [[src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS]] (25 days) when the apiary catalog is unavailable. Related constants bound forage-dearth grace ([[src/farmbench/engine/apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS]], 28 ticks) and its health debit ([[src/farmbench/engine/apiary-gates.ts#FORAGE_DEARTH_HEALTH_PER_TICK]], 0.25 per tick), plus the per-phase chore cap ([[src/farmbench/engine/apiary-gates.ts#APIARY_CHORE_PHASE_CAP]], 8).

[[src/farmbench/engine/apiary-gates.ts#contractBloomSpray]] derives bloom-spray evidence from persisted work orders rather than a caller-supplied label: a spray is a breach only when an `active` or `complete` `spray_field` order on the field was applied — via `lastProgressTick` or `createdTick` through [[src/farmbench/engine/clock.ts#clockAtTick]] — inside the contract's year and day window, so an undelivered pass is not counted.

### Winter ration and honey storage

[[src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage]] settles one colony's winter feed deficit, starvation, smoke taint and honey lot for a tick, returning the updated colony and storage fields.

Autumn (day 365) and spring (the nectar-season start day) nights assess the accumulated winter feed deficit: the shortfall fraction `min(1, deficit / calibratedRationKg)` is subtracted as health points and proportionally from population, then the deficit and starvation ticks are cleared. Between those assessments, when the colony is outside the nectar season and its feed ETA from [[src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining]] has run out, starvation adds health loss and a small population decline until the grace ticks are exhausted. The daily ration is `(calibratedRationKg / winterPhaseCount) * 4`.

Smoke taint is first reduced by any mitigation, then raised by [[src/farmbench/engine/apiary-quality.ts#smokeHoneyTaintRisk]] whenever the smoke index meets the onset threshold, with a small extra health debit for the excess. Storage conditions come from [[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]] using stored and ambient temperature/humidity, and honey moisture defaults to `15 + (ambientHumidity - 50) * 0.08` clamped to `[14, 24]%`, while floral purity defaults from bloom activity (92/88/80%). [[src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality]] scores the lot from moisture, purity, taint, temperature, humidity and days, tying this settlement to the honey grading in [[livestock#Apiary]].

### Pollination booking-fee fallback

[[src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE]] sets the fraction of the contracted fee paid when a pollination contract books no delivered colonies, fixed at `0.25`.

When `fulfilledColonies` is zero the settlement in [[src/farmbench/engine/bees.ts]] is `round(feeCentsPerHive * colonyIds.length * POLLINATION_BOOKING_FEE_SHARE)` with kind `booking`; when colonies are delivered the full fee factor applies instead. The constant is re-exported from [[src/farmbench/engine/bees.ts]] and checked by the livestock invariant in [[src/farmbench/engine/state/invariants-livestock.ts]] so a settled contract's `settlementCents` always recomputes from its kind and fee factor. Keeping the share in its own dependency-free module lets the engine, the invariant and the tests agree on one number.

## Dairy and processing

Dairy adds milking, cooling, grade, and dry-off; processing adds sale and auction paths.

[[src/farmbench/engine/dairy-operations.ts#dailyMilkKg]] and [[src/farmbench/engine/dairy-operations.ts#lactationCurveFraction]] model yield, while [[src/farmbench/engine/dairy-operations.ts#milkGrade]] and [[src/farmbench/engine/dairy-operations.ts#shouldDryOff]] handle quality and lifecycle. [[src/farmbench/engine/livestock-processing.ts]] prices slaughter and auction outcomes against the market. Milk components are derived and priced by [[src/farmbench/engine/dairy-operations.ts#deriveMilkComponents]] and [[src/farmbench/engine/dairy-operations.ts#milkComponentPricing]], with [[src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor]] discounting high cell counts; [[src/farmbench/engine/dairy-operations.ts#dairyTankTick]] tracks tank temperature and [[src/farmbench/engine/dairy-operations.ts#tankDumpNotice]] flags a failed cold chain. Calibrated Wood's lactation Y(t) = a t^b e^-ct, 305-day lactation with 60-day dry-off, Class III bases, 3.1%/3.8% component gates and SCC premium/penalty/rejection are in [[src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DAIRY]] via [[src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay]], [[src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt]] and [[src/farmbench/engine/calibrated-livestock.ts#dairyDryOffDue]].

## Owner load and wellbeing

Owner labour is unpriced but bounded, with sustained overload raising slips and injury risk.

[[src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS]] and [[src/farmbench/engine/wellbeing-system.ts#REST_DAY_AFTER_DAYS]] cap the schedule, [[src/farmbench/engine/wellbeing-system.ts#heroScheduleDetected]] flags sustained overload, and [[src/farmbench/engine/wellbeing-system.ts#slipRate]] prices the resulting risk. Injury pay and availability come from [[src/farmbench/engine/wellbeing-system.ts#OWNER_SICK_PAY_CENTS_PER_DAY]], [[src/farmbench/engine/wellbeing-system.ts#OWNER_DISABILITY_WAITING_PERIOD_DAYS]], and [[src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable]].

## Poultry lifecycle and hatchery

An optional per-herd poultry seam models incubation, pullet rearing, layer lighting and molt without changing head-count purchasing for unregistered flocks.

[[src/farmbench/engine/poultry.ts#registerPoultryCycle]] opts a layer or broiler herd in; [[src/farmbench/engine/poultry.ts#setIncubatorEggs]] books fertile eggs and [[src/farmbench/engine/poultry.ts#advanceHatcheryNight]] resolves a seeded hatch on the `hatchery` stream after the incubation window. [[src/farmbench/engine/poultry.ts#placeChicks]] starts the rearing clock under the housing cap, and [[src/farmbench/engine/poultry.ts#advanceLayerProgramNight]] moves pullets to lay and recovers shell quality after a molt, while [[src/farmbench/engine/poultry.ts#layerProductionFactor]] applies photoperiod and molt multipliers to egg output in the daily tick. [[src/farmbench/engine/poultry.ts#startForcedMolt]] prices a persistency reset; [[src/farmbench/engine/poultry.ts#poultryAlerts]] feeds [[src/farmbench/engine/observe.ts#buildObservation]]. The tool surface is [[src/farmbench/tools/registry/poultry.ts#poultryToolEntries]] (`manage_poultry`) and [[src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState]] validates the seam.
