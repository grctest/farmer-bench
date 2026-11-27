# Land, leases, and water

Land ownership, lease terms, irrigation rights, drainage, and crop history shape long-run costs and rotation choices.

Land is the least liquid asset: purchases and leases carry multi-year obligations, and water rights cap what fields can grow. See [[finance#Obligations, tax, and bankruptcy]] for how these settle.

## Parcels and ownership

Parcels carry tenure, acreage, market value, and mortgages that feed NAV and obligations.

[[src/farmbench/engine/state/land-state.ts]] defines parcel and machine records, including owned versus leased tenure and mortgage balances. Ownership changes flow through land auctions and acquisition paths, and land value is part of [[src/farmbench/engine/scoring.ts#scoreFarmRun]]. Buys close at market value plus closing via [[src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents]] and sales report capital gains via [[src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents]] through the `buy_land` and `sell_land` tools. Calibrated Story County cash-rent tiers, farmland value bands and FINBIN top-20% benchmarks are in [[src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND]] with [[src/farmbench/engine/calibrated-finance.ts#storyCountyCashRentCentsPerAcre]] and [[src/farmbench/engine/calibrated-finance.ts#finbinTop20PercentStatus]].

## Leases

Leases fix terms, rent schedules, notices, and crop-share settlement.

[[src/farmbench/engine/lease-engine.ts#createLeaseAgreement]] builds an agreement and [[src/farmbench/engine/lease-engine.ts#LEASE_TERM_LENGTH_DAYS]] fixes the term. [[src/farmbench/engine/lease-engine.ts#leaseRentDueToday]] and [[src/farmbench/engine/lease-engine.ts#cropShareSettlement]] settle rent, while [[src/farmbench/engine/leases.ts#leaseRenews]] decides renewal from notice timing. [[src/farmbench/engine/lease-shared.ts#leaseInstallments]] splits rent into two payments, [[src/farmbench/engine/leases.ts#leaseNoticeRequiredDay]] is the termination-notice deadline, and [[src/farmbench/engine/leases.ts#cropShareSettlementCents]] divides gross by the landlord share; a missed notice rolls forward via [[src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay]]. The lease engine builds terms over [[src/farmbench/engine/lease-engine.ts#LEASE_TERM_START_DAY]] and [[src/farmbench/engine/lease-engine.ts#LEASE_TERM_END_DAY]], with [[src/farmbench/engine/lease-engine.ts#flexLeaseRentCents]] and [[src/farmbench/engine/lease-engine.ts#leaseImprovementCompensationCents]] adjusting rent; [[src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent]] and [[src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay]] handle renewal, and the public `bid_on_land_auction` tool from [[src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries]] replaces the internal `settleLeaseAuction` helper; [[src/farmbench/engine/lease-engine.ts#settleDueCropShare]] settles crop-share leases. Fixed, flex and 50/50 crop-share terms plus per-acre/per-AUM pasture and grazing leases are the only allowed contracts via [[src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents]], [[src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents]] and [[src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents]] through `settle_crop_share` and `lease_pasture`; hunting leases and conservation easements are now available as annual [[land-water#Reconsidered land enterprises]]; utility easements, water-quality trading credits, exchange brokerage and multi-decade forestry remain excluded. `cropShareSettlementCents`, `leaseNoticeRequiredDay` and `missedNoticeRecurrenceDay` in [[src/farmbench/engine/leases.ts]] are published advisory helpers with no engine callers; live rent settlement and renewal use the lease-engine paths above.

## Water rights

Water rights cap annual volume, well flow, and irrigation energy cost.

[[src/farmbench/engine/water-rights.ts#LITRES_PER_ACRE_MM]] converts depth to volume, and [[src/farmbench/engine/water-rights.ts#acquireWaterRight]] grants rights. [[src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility]] gates watering, and [[src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents]] prices pumping. The provisional defaults pin a [[src/farmbench/engine/water-rights.ts#DEFAULT_ANNUAL_LIMIT_ML]] annual cap, [[src/farmbench/engine/water-rights.ts#DEFAULT_WELL_FLOW_LPM]] well flow, and [[src/farmbench/engine/water-rights.ts#DEFAULT_ENERGY_KWH_PER_ML]] pumping efficiency; [[src/farmbench/engine/water-rights.ts#pivotUniformityFactor]] reduces delivered depth for an uneven pivot. Well purchases compare against [[src/farmbench/tools/registry/water.ts#parityWellCapacityLpm]], a catalog-derived baseline for the field's parcel features, so a 150 LPM domestic well on `home_yard` is not a spurious regression from the 3,000 LPM default; an existing higher-flow well still gates real downgrades. [[src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates]] is the single order-time feasibility/setback gate shared by `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`.

## Drainage

Tile drainage changes waterlogging, trafficability, and blowout risk.

Ditches, culverts, lanes and field entrances have a bounded asset inventory with condition, due days, seeded inspection failures and repair costs in [[src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState]]; [[src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField]] blocks field work on failed assets, [[src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight]] rolls night failures from the run seed and emits notices, and [[src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState]] validates the inventory. [[src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate]] names the failed asset ids, kinds and repair tool for a block, and night failure notices carry kind-specific codes with the same ids.

[[src/farmbench/engine/tile-drainage.ts#installTile]] adds a tile system and [[src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm]] drains fields. [[src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor]] improves yield conditions, while [[src/farmbench/engine/tile-drainage.ts#tileBlowoutProbability]] models failures. [[src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay]] scales the design coefficient for condition, a blocked outlet and the persisted [[src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor]] derate from failed ditch/culvert/lane/entrance assets; [[src/farmbench/engine/tile-drainage.ts#setOutletBlocked]] is the pure seam reached through `manage_water_ops` block/unblock. [[src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain]] reopens drained fields sooner, and [[src/farmbench/engine/tile-drainage.ts#applyTileBlowout]], [[src/farmbench/engine/tile-drainage.ts#repairTileBlowout]], and [[src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa]] price failure and erosion.

## Irrigation hazards and frost

Frost gates and winterisation deadlines bound the irrigation season, with a burst-pipe bill for skipping close-out.

[[src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS]] lists crops a forecast freeze blocks at planting, [[src/farmbench/engine/water-rights.ts#frostPlantingGate]] requires an explicit override, and [[src/farmbench/engine/water-rights.ts#frostProtectionOutcome]] caps a protection pass. At season end [[src/farmbench/engine/water-rights.ts#winterisationStatus]] marks a system overdue past [[src/farmbench/engine/water-rights.ts#WINTERISATION_DEADLINE_DAY]], and [[src/farmbench/engine/water-rights.ts#burstPipeOutcome]] charges [[src/farmbench/engine/water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS]] when it meets a cold snap. [[src/farmbench/engine/water-rights.ts#pipeBurstIrrigationGate]] makes the burst a physical state: irrigation is refused with [[src/farmbench/engine/water-rights.ts#PIPE_BURST_IRRIGATION_CODE]] until `repair_burst_pipe` clears the stamp and posts the outcome-derived cost. [[src/farmbench/engine/water-rights.ts#frostGuardActiveOn]] is the canonical previous-night guard predicate consumed by [[src/farmbench/engine/water-operations.ts#advanceWaterOpsNight]] and water-operations status rather than an inline duplicate.

## Crop history and rotation

Bounded field and zone history drives rotation penalties and acceptance.

[[src/farmbench/engine/field-history.ts#rotationAcceptance]] and [[src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop]] evaluate rotations, and [[src/farmbench/engine/field-history.ts#rotationDiversityIndex]] scores diversity. Zone history merges into field history so realism and standard runs agree.

## Irrigation timing

Well capacity, stage-weighted demand, and irrigation windows decide when watering pays.

[[src/farmbench/engine/water-rights.ts#wellCapacityMm]] bounds delivery and [[src/farmbench/engine/water-rights.ts#irrigationVolumeLitres]] converts depth to volume. [[src/farmbench/engine/water-rights.ts#irrigationStageWeight]] scales demand by crop stage, and [[src/farmbench/engine/water-rights.ts#irrigationWindowAdvice]] recommends timing.

## Farm utilities

The infrastructure inventory and power seam cover durable farm assets beyond drainage.

[[src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS]] now includes fences, gates, barns, silos, grain bins, wells, pumps and generators with per-kind inspection due days. [[src/farmbench/engine/power-system.ts#powerAvailable]] treats grid supply or an automatic-transfer generator with fuel as available; [[src/farmbench/engine/power-system.ts#reportGridOutage]] and [[src/farmbench/engine/power-system.ts#advancePowerNight]] model a bounded outage that burns fuel nightly and stops automation until supply returns. Failed wells/pumps refuse `irrigate_field` and failed fences/gates refuse pasture assignment through `failedInfrastructureKinds`; failed barns remove `FAILED_BARN_CAPACITY_LOSS_HEAD` head of usable housing capacity at move time, and failed grain bins/silos raise nightly grain shrink through [[src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor]]. [[src/farmbench/engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES]] publishes the live derates: failed ditch/culvert/lane/entrance assets reduce the drainage coefficient, [[src/farmbench/engine/farm-security.ts#theftExposureFactor]] raises realized theft loss through broken fences/gates, [[src/farmbench/engine/water-operations.ts#waterSystemStatus]] refuses stock water on a failed pump, and [[src/farmbench/engine/power-system.ts#generatorInfrastructureFactor]] disables a failed generator. `report_grid_outage` and `get_power_status` expose the power seam.

[[src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation]] stores bounded per-zone multipliers from the agent's own zone map, and [[src/farmbench/engine/variable-irrigation.ts#variableIrrigationFactor]] scales effective water in irrigation settlement. The `set_variable_irrigation` and `schedule_fertigation` tools expose variable-rate and paired water/nutrient passes. [[src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice]] proposes a pass from a bounded, seeded reading of field moisture whose error shrinks when an active soil probe is installed; the exact hidden moisture is never published.

## Farm security

Security controls, patrols and alarms are optional bounded records that change realized theft loss through a single deterrence factor.

[[src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS]] publishes lighting, alarm, lock and GPS tracker costs, coverage and power needs; [[src/farmbench/engine/farm-security.ts#installSecurityControl]] buys one at a farm site. [[src/farmbench/engine/farm-security.ts#runSecurityPatrol]] refreshes a seven-day deterrence clock, and [[src/farmbench/engine/farm-security.ts#raiseSecurityAlarm]] plus [[src/farmbench/engine/farm-security.ts#investigateSecurityAlarm]] turn alarms into paid response work. [[src/farmbench/engine/farm-security.ts#theftDeterrenceFactor]] combines serviced cameras from [[src/farmbench/engine/automation-assets.ts#installedSecurityCameras]] with controls and patrol recency, and [[src/farmbench/engine/finance/transfers-night.ts#theftNight]] multiplies its severity loss by that factor. Alerts are surfaced by [[src/farmbench/engine/farm-security.ts#securityAlerts]]. Tools: `install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status`.

## Reconsidered land enterprises

Conservation easements and hunting leases are annual land-income choices; utility easements, water-quality trading, exchange brokerage and multi-decade forestry stay out of scope.

[[src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES]] publishes annual payment bands and restrictions; [[src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise]] books the payment, records a stewardship or safety notice and takes easement acres out of crop development through `field.enterpriseUse`, which [[src/farmbench/engine/agronomy.ts#createAgronomySystem]] skips. [[src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise]] frees the field with a published clawback, and [[src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts]] reports active obligations. Tools: `enroll_land_enterprise`, `terminate_land_enterprise`, `get_land_enterprise_status`.

## Water operations

An optional seam arms frost protection for Night execution and records stock-water, pivot and drainage decisions.

[[src/farmbench/engine/water-operations.ts#armFrostProtection]] books a priced Evening arm; [[src/farmbench/engine/water-operations.ts#advanceWaterOpsNight]] resolves it against actual temperature using the existing `frostProtectionOutcome`. [[src/farmbench/engine/water-operations.ts#checkStockWater]] records freeze exposure via `waterFreezeFraction`, [[src/farmbench/engine/water-operations.ts#servicePivot]] raises the existing uniformity factor, and [[src/farmbench/engine/water-operations.ts#setDrainageOutlet]] writes a controlled-drainage setting on the field. Tools are [[src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries]] (`manage_water_ops`).
