# Precision agronomy

Scouting, soil tests, variable-rate prescriptions, strip trials, and pest models turn information into yield.

These systems let agents spend money and time to reduce uncertainty and target inputs. See [[weather]] for drivers and [[information-programs#Sensors and subscriptions]] for fidelity upgrades.

## Scouting

Scouting reveals field truth with cost, owner hours, and bounded history.

[[src/farmbench/engine/scouting.ts#SCOUTING_BASE_FEE_CENTS]] and [[src/farmbench/engine/scouting.ts#SCOUTING_CENTS_PER_ACRE]] price visits, while [[src/farmbench/engine/scouting.ts#scoutingTruth]] reveals findings. [[src/farmbench/engine/scouting.ts#scoutingObservation]] shapes the report, and [[src/farmbench/engine/scouting.ts#createScoutingRecord]] stores it. [[src/farmbench/engine/scouting.ts#scoutingCostCents]] and [[src/farmbench/engine/scouting.ts#scoutingOwnerHours]] bound the spend, and [[src/farmbench/engine/scouting.ts#SCOUTING_HISTORY_LIMIT]] caps retained history.

## Soil testing

Soil tests have composite costs, sampling-condition uncertainty, turnaround, and nitrate credits.

[[src/farmbench/engine/soil-test.ts#SOIL_TEST_COST_CENTS_PER_COMPOSITE]] prices sampling, and [[src/farmbench/engine/soil-test.ts#createSoilTestRecord]] records a test. [[src/farmbench/engine/soil-test.ts#soilTestResultAvailable]] gates results, and [[src/farmbench/engine/soil-test.ts#soilTestNitrateCredit]] converts results into nutrient credit. Sampling is pinned by [[src/farmbench/engine/soil-test.ts#SOIL_TEST_SAMPLE_DEPTH_CM]] and [[src/farmbench/engine/soil-test.ts#SOIL_TEST_CORES_PER_COMPOSITE]] and assessed by [[src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions]]; [[src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw]] builds a raster, and [[src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays]] with [[src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays]] gates availability.

## Variable rate

Management zones and prescriptions let inputs vary across a field.

[[src/farmbench/engine/soil-variable-rate.ts#buildManagementZones]] groups samples and [[src/farmbench/engine/soil-variable-rate.ts#variableRatePrescription]] builds a prescription. [[src/farmbench/engine/soil-variable-rate.ts#phosphorusRecommendationKgHa]] and [[src/farmbench/engine/soil-variable-rate.ts#applyVariableRatePrescription]] apply it. [[src/farmbench/engine/soil-variable-rate.ts#prescriptionRatesByZone]] and [[src/farmbench/engine/soil-variable-rate.ts#prescriptionRatePerAcre]] set per-zone rates, [[src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre]] handles lime, and [[src/farmbench/engine/soil-variable-rate.ts#applyVariableRateToField]] commits the prescription.

## Strip trials

Strip trials estimate product response over replicates and years at a real cost.

[[src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_BASE_FEE_CENTS]] and [[src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_MIN_REPLICATES]] bound design. [[src/farmbench/engine/strip-trials.ts#createStripTrialRecord]] records one, and [[src/farmbench/engine/strip-trials.ts#stripTrialEstimate]] returns a response estimate. [[src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_CENTS_PER_ACRE_REPLICATE]] and [[src/farmbench/engine/strip-trials.ts#stripTrialCostCents]] price replicates, [[src/farmbench/engine/strip-trials.ts#stripTrialOwnerHours]] bounds owner time, and [[src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_MIN_YEARS]] with [[src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_MAX_YEARS]] bound the horizon.

## Pest pressure

Pest and disease models combine degree days, leaf wetness, and treatment decisions.

[[src/farmbench/engine/pests.ts#PEST_PROFILES]] defines pests and [[src/farmbench/engine/pests.ts#advancePestPressure]] advances pressure. [[src/farmbench/engine/pests.ts#diseaseInfectionPressure]] feeds crop-zone pressure and [[src/farmbench/engine/pests.ts#pestTreatmentDecision]] is exposed by an advisory tool, while [[src/farmbench/engine/pests.ts#economicThresholdPressure]] sets the vertebrate-pressure floor; these feed [[crops#Yield and harvest]]. The remaining models — [[src/farmbench/engine/pests.ts#pestDegreeDayPressure]], `pestDailyGrowth`, `pestLossBand` and [[src/farmbench/engine/pests.ts#projectResistanceTrajectory]] — are pure advisory helpers with no production callers, so they do not yet change settlement or same-mode resistance across seasons.

## Beneficial insects

Beneficial releases are paid, bounded field records that suppress named pest guilds for a limited window.

[[src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES]] publishes target pests, efficacy, cost and persistence; [[src/farmbench/engine/beneficials.ts#releaseBeneficials]] posts the purchase and stores a capped release record on the field. [[src/farmbench/engine/beneficials.ts#beneficialFieldFactor]] scales pest damage in [[src/farmbench/engine/agronomy.ts#fieldPestQuality]] while an optional trailing factor, so runs without releases are bit-identical. The `release_beneficials` tool exposes the action.

## Vertebrate pests

Seeded vertebrate pressure is an opt-in field model: scouting or installing a control creates the seam, and fields without it keep a damage factor of exactly one.

[[src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES]] publishes crops, season windows and provisional damage for deer, geese, crows, voles and rabbits; [[src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS]] publishes exclusion, netting, repellent and rodent profiles. [[src/farmbench/engine/wildlife.ts#wildlifePressure]] draws per-species pressure from the dedicated `wildlife` stream in [[src/farmbench/core/rng.ts#RNG_STREAMS]], addressed by seed, day and field. [[src/farmbench/engine/wildlife.ts#wildlifeFieldFactor]] returns 1 when the optional [[src/farmbench/engine/state/field-state.ts#WildlifeFieldState]] seam is absent, and otherwise applies stage-weighted damage reduced by active control efficacy; it feeds [[src/farmbench/engine/agronomy.ts#fieldPestQuality]] as an optional trailing factor. [[src/farmbench/engine/wildlife.ts#wildlifeObservation]] and [[src/farmbench/engine/wildlife.ts#recordWildlifeObservation]] keep bounded noisy sightings that never publish hidden truth; [[src/farmbench/engine/wildlife.ts#installWildlifeControl]] charges the ledger and stores a capped control, while [[src/farmbench/engine/wildlife.ts#controlEfficacy]] decays and expires it. High observed pressure raises an agent alert via [[src/farmbench/engine/wildlife.ts#wildlifeAlerts]] and a `crop_damage` complaint kind in [[src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS]]. The `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` tools expose the surface.

### Seeded pressure

Pressure draws are stream-addressed and seasonal, so every seed addresses its own isolated vertebrate field before any noise or control math applies.

[[src/farmbench/engine/wildlife.ts#wildlifePressure]] combines a uniform draw on the `wildlife` stream with a peak-day seasonal band per species; [[src/farmbench/engine/wildlife.ts#wildlifeObservation]] adds bounded agent-facing noise that never publishes the hidden draw.
