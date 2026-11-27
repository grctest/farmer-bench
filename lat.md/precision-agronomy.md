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

[[src/farmbench/engine/pests.ts#PEST_PROFILES]] defines pests and [[src/farmbench/engine/pests.ts#advancePestPressure]] advances pressure. [[src/farmbench/engine/pests.ts#diseaseInfectionPressure]] feeds crop-zone pressure and [[src/farmbench/engine/pests.ts#pestTreatmentDecision]] is exposed by an advisory tool, while [[src/farmbench/engine/pests.ts#economicThresholdPressure]] sets the vertebrate-pressure floor; these feed [[crops#Yield and harvest]]. The remaining models — [[src/farmbench/engine/pests.ts#pestDegreeDayPressure]], `pestDailyGrowth` and [[src/farmbench/engine/pests.ts#pestLossBand]] — stay advisory. [[src/farmbench/engine/pests.ts#profileForCropState]] is now the single profile-selection authority used by [[src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop]]: it excludes provisional profiles from settlement, honours susceptible stages and keeps insertion order as the deterministic tie-break. [[src/farmbench/engine/crop-zones.ts#cropWeatherStress]] and [[src/farmbench/engine/crop-completion.ts#applyHarvestCompletion]] now delegate their disease-profile choice to that same authority instead of a separate insertion-order scan.

[[src/farmbench/engine/pests.ts#projectResistanceTrajectory]] now seeds season-opening resistance from prior-year work orders in [[src/farmbench/engine/agronomy.ts#fieldMoaResistance]], so the projected trajectory and the settled factor agree. Standard resistance also derives under-dosing and tank-mix conflict from the completed spray in [[src/farmbench/engine/agronomy.ts#fieldMoaResistance]], using [[src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS]] and [[src/farmbench/engine/application-constraints.ts#firstTankMixConflict]] rather than hard-coded false literals.

Live pressure is no longer profile-agnostic: [[src/farmbench/engine/agronomy.ts#pestPressureComponents]] and [[src/farmbench/engine/agronomy.ts#fieldPestQuality]] accept the profile selected by `profileForCropState`, count only its guild and zero it outside `susceptibleStages`. Harvest settlement books that profile's published cost and efficacy through [[src/farmbench/engine/pests.ts#pestSettlementEconomics]] using the state-derived `settledPestProfileId`, and [[src/farmbench/engine/pests.ts#pestObservationAlerts]] raises an `spray_field` alert from an above-threshold scouting read. [[src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk]] is the single DON-composition authority, now invoked inside [[src/farmbench/engine/drying.ts#mycotoxinRiskIndex]] when a lot carries `donRiskPct`; [[src/farmbench/engine/drying.ts#effectiveGradeForLot]] and the sale/observation readers pass that state-derived floor so a cool dry bin cannot hide a head-blight risk. The spray booking gate refuses a rate above the catalog label with [[src/farmbench/engine/application-constraints.ts#LABEL_RATE_EXCEEDED]] and a repeated same-product pass with [[src/farmbench/engine/application-constraints.ts#DUPLICATE_SPRAY]].

## Beneficial insects

Beneficial releases are paid, bounded field records that suppress named pest guilds for a limited window.

[[src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES]] publishes target pests, efficacy, cost and persistence; [[src/farmbench/engine/beneficials.ts#releaseBeneficials]] posts the purchase and stores a capped release record on the field. [[src/farmbench/engine/beneficials.ts#beneficialFieldFactor]] scales pest damage in [[src/farmbench/engine/agronomy.ts#fieldPestQuality]] while an optional trailing factor, so runs without releases are bit-identical. The `release_beneficials` tool exposes the action.

The cap counts only [[src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease|active releases]], so winter-killed records cannot block a second season; ids come from [[src/farmbench/core/ids.ts#uniqueBeneficialReleaseId]] across all fields. A release on a crop with no targeted guild is refused before any ledger write through [[src/farmbench/engine/beneficials.ts#beneficialTargetsCrop]], and a persisted [[src/farmbench/engine/beneficials.ts#beneficialInputProductId|input lot]] is decremented when present. [[src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView]] exposes id, targets, days remaining and the settlement suppression for field reads. Efficacy/cost/persistence bands are tagged in [[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]] and bound to [[src/farmbench/catalog/source-register.ts#SOURCE_REGISTER]].

## Vertebrate pests

Seeded vertebrate pressure is an opt-in field model: scouting or installing a control creates the seam, and fields without it keep a damage factor of exactly one.

[[src/farmbench/engine/wildlife.ts#WILDLIFE_PROFILES]] publishes crops, run-day season windows around each species' peak, and provisional damage for deer, geese, crows, voles and rabbits; [[src/farmbench/engine/wildlife.ts#WILDLIFE_CONTROLS]] publishes exclusion, netting, repellent and rodent profiles, surfaced by [[src/farmbench/engine/wildlife.ts#wildlifeControlCatalogue]]. [[src/farmbench/engine/wildlife.ts#wildlifePressure]] draws per-species pressure from the dedicated `wildlife` stream in [[src/farmbench/core/rng.ts#RNG_STREAMS]], addressed by seed, day and field, with no out-of-season baseline. [[src/farmbench/engine/wildlife.ts#wildlifeFieldFactor]] returns 1 when the optional [[src/farmbench/engine/state/field-state.ts#WildlifeFieldState]] seam is absent, and otherwise applies run-day-window damage reduced by [[src/farmbench/engine/wildlife.ts#wildlifeDamageRemainingForSpecies]]; it feeds [[src/farmbench/engine/agronomy.ts#fieldPestQuality]] as an optional trailing factor. Hidden pressure stays authoritative after sightings go stale. [[src/farmbench/engine/wildlife.ts#wildlifeObservation]] and [[src/farmbench/engine/wildlife.ts#recordWildlifeObservation]] keep bounded noisy sightings that never publish hidden truth; scouting is the opt-in that activates damage. [[src/farmbench/engine/wildlife.ts#installWildlifeControl]] charges the ledger, refuses duplicate active controls, and reports target-only payback (advisory unless the caller opts into enforcement), while [[src/farmbench/engine/wildlife.ts#controlEfficacy]] decays and expires it. High observed pressure raises an agent alert via [[src/farmbench/engine/wildlife.ts#wildlifeAlerts]] with a registered enabling tool and a `crop_damage` complaint kind in [[src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS]]. The `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` tools expose the surface. [[src/farmbench/engine/observe.ts#buildObservation]] publishes the wildlife control catalogue at the top level so a text-only agent can discover ids, costs, targets and efficacy without reading source.

### Seeded pressure

Pressure draws are stream-addressed and seasonal, so every seed addresses its own isolated vertebrate field before any noise or control math applies.

[[src/farmbench/engine/wildlife.ts#wildlifePressure]] combines a uniform draw on the `wildlife` stream with a peak-day seasonal band per species on the run-day coordinate; [[src/farmbench/engine/wildlife.ts#wildlifeVulnerableOnDay]] gates damage with the same coordinate. [[src/farmbench/engine/wildlife.ts#wildlifeObservation]] adds bounded agent-facing noise that never publishes the hidden draw, and keeps an all-zero draw exactly zero so no absent animal is invented.
