/** Foundation seams for the possible-actions wave: optional, JSON-safe, bounded placeholders. Chunks own mechanics; this file owns shapes + whitelists only. */

// @lat: [[state-seams#State seams#Manure and advanced systems]]
/** Bounded caps for every foundation seam array/map. Chunks must not exceed these. */
export const FOUNDATION_BOUNDS = {
  maxTankMixIds: 4,
  maxRationComponents: 8,
  maxTreatmentPrecision: 16,
  maxInstructionAudits: 200,
  maxWorkerSeams: 32,
  maxFarmPlans: 12,
  maxSyncProtocols: 8,
  maxEmbryoTransfers: 8,
  maxLandEnrollments: 12,
  maxApiarySeams: 40,
  maxTaskAssignments: 120,
  maxContractorTerms: 32,
  maxWeedSeedBankEntries: 16,
  maxRationSpecs: 32,
  maxHealthEpisodes: 64,
  maxHiveMovePlans: 32,
  maxMachineAuctions: 32,
  maxIdLength: 64,
  maxNoteLength: 500,
} as const;

/** Growth-stage tags consumed by split-N and irrigation-weighting chunks. */
export const GROWTH_STAGE_AT_APPLICATION = [
  'pre_plant',
  'side_dress',
  'top_dress',
] as const;
/** Named growth stage at application variant used across foundation seams. */
export type GrowthStageAtApplication =
  (typeof GROWTH_STAGE_AT_APPLICATION)[number];

/** Lime incorporation lifecycle. `applied_pending_incorporation` blocks full pH credit. */
export const LIME_STATUSES = [
  'none',
  'applied_pending_incorporation',
  'incorporated',
] as const;
/** Named lime status variant used across foundation seams. */
export type LimeStatus = (typeof LIME_STATUSES)[number];

/** Seed storage conditions for germ/vigor decay. */
export const SEED_STORAGE_CONDITIONS = [
  'climate_controlled',
  'ambient_shed',
  'uncontrolled',
] as const;
/** Named seed storage condition variant used across foundation seams. */
export type SeedStorageCondition = (typeof SEED_STORAGE_CONDITIONS)[number];

/** Feed phases for broiler/TMR discipline. */
export const FEED_PHASES = ['starter', 'grower', 'finisher'] as const;
/** Named feed phase variant used across foundation seams. */
export type FeedPhase = (typeof FEED_PHASES)[number];

/** Verification check kinds behind the machine. */
export const VERIFY_CHECK_KINDS = [
  'dig_check',
  'coverage_check',
  'loss_check',
  'stand_count',
  'spray_card',
  'feed_audit',
  'bin_probe',
  'calibration_check',
] as const;
/** Named verify check kind variant used across foundation seams. */
export type VerifyCheckKind = (typeof VERIFY_CHECK_KINDS)[number];

/** Grain-lot quality grades for the settlement degrade ladder . */
export const QUALITY_GRADES = ['standard', 'feed', 'malt', 'food'] as const;
/** Named quality grade variant used across foundation seams. */
export type QualityGrade = (typeof QUALITY_GRADES)[number];

/** One-off chore kinds for assign_task. */
export const TASK_KINDS = [
  'night_check',
  'lambing_watch',
  'scouting_transect',
  'water_round',
  'water_rounds',
  'records_filing',
  'parts_run',
  'forage_cut_check',
  'feeding_assist',
  'spray',
  'spray_guard',
  'harvest_support',
  'fence_patrol',
  'ditch_mowing',
  'lane_culvert_check',
  'milking',
  'flower_cut',
] as const;
/** Named task kind variant used across foundation seams. */
export type TaskKind = (typeof TASK_KINDS)[number];

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
/** REI override modes; default is block, override requires logged consent. */
export const REI_OVERRIDE_MODES = ['blocked', 'supervisor_override'] as const;
/** Named rei override mode variant used across foundation seams. */
export type ReiOverrideMode = (typeof REI_OVERRIDE_MODES)[number];

/** Workshop/parts lifecycle for repair-as-time. */
export const PARTS_STATUSES = [
  'in_stock',
  'ordered',
  'backordered',
  'express',
] as const;
/** Named parts status variant used across foundation seams. */
export type PartsStatus = (typeof PARTS_STATUSES)[number];

/** Hive-move site kinds. */
export const HIVE_SITE_KINDS = [
  'yard',
  'near_bloom',
  'spray_adjacent',
  'stock_route',
  'water_point',
] as const;
/** Named hive site kind variant used across foundation seams. */
export type HiveSiteKind = (typeof HIVE_SITE_KINDS)[number];

/** Combine setting bounds (chunks convert violations to rotor loss / cracked grain). */
export const COMBINE_BOUNDS = {
  minCylinderConcaveMm: 0,
  maxCylinderConcaveMm: 30,
  minFanRpm: 400,
  maxFanRpm: 1500,
  minGroundSpeedKph: 2,
  maxGroundSpeedKph: 12,
} as const;

/** Sprayer setup bounds. */
export const SPRAYER_BOUNDS = {
  minPressurePsi: 15,
  maxPressurePsi: 120,
  minBoomHeightM: 0.3,
  maxBoomHeightM: 1.5,
  minWaterVolumeLPerAc: 20,
  maxWaterVolumeLPerAc: 400,
} as const;

/**
 * Machine physics bounds for wet-ground compaction uplift and deep tillage;
 * the single validation authority for till depth and shank spacing, so a
 * caller cannot claim an impossible deep rip. Depth and spacing are in
 * centimetres; a pass outside these bounds is rejected without touching field state.
 */
export const MACHINE_PHYSICS_BOUNDS = {
  minImplementWeightKg: 0,
  maxImplementWeightKg: 20000,
  minTyrePressureKpa: 40,
  maxTyrePressureKpa: 300,
  minTillDepthCm: 5,
  maxTillDepthCm: 60,
  minShankSpacingCm: 15,
  maxShankSpacingCm: 120,
} as const;

/** Default settings for a legacy till order with no explicit depth seam. */
export const TILL_SETTINGS_DEFAULTS = {
  workingDepthCm: 30,
  shankSpacingCm: 30,
  passes: 1,
} as const;

/**
 * Working-depth band (cm) over which a deep-rip pass ramps from no subsoil
 * relief to full relief. Shallow of `reachStartCm` a pass does not touch the
 * deep layer; at or beyond `reachFullCm` it reaches the full 55 % relief.
 * Shared by the engine relief curve and the published field readout.
 */
export const DEEP_TILL_REACH_BAND = {
  reachStartCm: 25,
  reachFullCm: 45,
} as const;

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/** Seed contamination kinds persisting a tainted lot into settlement. */
export type SeedLotContaminationKind =
  | 'clean'
  | 'seed'
  | 'fertilizer'
  | 'chemical'
  | 'feed'
  | 'water'
  | 'flood'
  | 'refused'
  | 'drought';

/** Persisted contamination stamp on a seed lot (share 0..1 of the lot). */
export interface SeedLotContaminationState {
  readonly kind: SeedLotContaminationKind;
  readonly sharePct: number;
}

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
/** Identity + germination of one seed lot. Consumed via plant effect seedLotId. */
export interface SeedLotState {
  readonly lotKey: string;
  readonly germinationPct?: number;
  readonly vigor?: number;
  readonly purity?: number;
  readonly harvestYear?: number;
  readonly storageCondition?: SeedStorageCondition;
  readonly certified?: boolean;
  readonly traitLicensed?: boolean;
  readonly germTestYearIndex?: number;
  readonly germTestDay?: number;
  /**
   * Persisted contamination/moisture/drought stamp. Purpose: a tainted seed,
   * fertilizer, prior-crop/chemical/feed, dirty-water, flood or refused lot
   * stays tainted through every exit until a paid remediation clears it.
   * Owner: seed settlement; Sync: share is clamped 0..1, absent means clean.
   */
  readonly contamination?: SeedLotContaminationState;
}

/** Lime incorporation tracking on a field. */
export interface LimeIncorporationState {
  readonly status: LimeStatus;
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
  readonly spreaderId?: string;
  /**
   * Booked rate of the pass that is waiting for incorporation (t/ac). A
   * surface application credits only 30% of it; the tillage pass that
   * incorporates the lime re-applies this rate to grant the full correction.
   */
  readonly pendingTonsPerAcre?: number;
}

/** Sprayer setup + tank mix carried on the spray effect (no mechanics here). */
export interface SprayerSetupState {
  readonly nozzleId?: string;
  readonly pressurePsi?: number;
  readonly boomHeightM?: number;
  readonly tankMixIds?: readonly string[];
  readonly waterVolumeLPerAc?: number;
  readonly expiredStockOverride?: boolean;
}

/** REI/people block: field closed to workers until this tick unless overridden. */
export interface ReiBlockState {
  readonly untilYearIndex?: number;
  readonly untilDay?: number;
  readonly untilTick?: number;
  readonly override?: ReiOverrideMode;
  readonly acknowledgedBy?: string;
}

/** Tile blowout repair tooling reservation (repair itself stays in tile-drainage). */
export interface TileRepairSeamState {
  readonly jobId?: string;
  readonly toolingId?: string;
  readonly partsStatus?: PartsStatus;
  readonly readyTick?: number;
}

/** Soil-class ceiling cache; catalog remains the source of truth. */
export interface SoilCeilingState {
  readonly soilClass: string;
  readonly ceilingMult?: number;
}

/**
 * Malting protein inputs: accumulated N rate/timing/soil supply feeding
 * maltingBarleyQuality, surviving across split fertilize passes so the gate
 * reads the whole program. `passes` rates are timing-weighted like
 * barleyProteinPctFromNitrogen, and `proteinPct` is derived from their sum.
 */
export interface ProteinInputState {
  readonly yearIndex?: number;
  readonly nitrogenRateLbAc?: number;
  readonly nitrogenTiming?: GrowthStageAtApplication;
  readonly soilNSupplyLbAc?: number;
  readonly proteinPct?: number;
  readonly passes?: readonly {
    readonly rateLbAc: number;
    readonly timing: GrowthStageAtApplication;
  }[];
}

/** Bounded combine settings carried on the harvest effect. */
export interface CombineSettingsState {
  readonly cylinderConcaveMm?: number;
  readonly fanRpm?: number;
  readonly groundSpeedKph?: number;
  readonly rotorSpeedRpm?: number;
  readonly sieveOpeningMm?: number;
}

/** Feed-lot / ration identity: multi-input completeness without a second ledger. */
export interface FeedLotIdentityState {
  readonly rationId?: string;
  readonly feedLotId?: string;
  readonly components?: readonly string[];
  /**
   * State-derived ration-setting debit captured from the mixer's calibration
   * when this feed lot was filled. Purpose: an overdue wagon cannot be hidden
   * by re-labelling the ration later; the nightly husbandry multiplier reads
   * this seam. Owner: the feed handler; Sync: 0..1 share, absent means no debit.
   */
  readonly rationOutputDebitPct?: number;
  readonly phase?: FeedPhase;
  readonly phaseDueYearIndex?: number;
  readonly phaseDueDay?: number;
  readonly lastRationChangeYearIndex?: number;
  readonly lastRationChangeDay?: number;
  /** Foundation seam (07): bunk space at the last fill (cm/head). */
  readonly bunkCmPerHead?: number;
}

/** Precision fields for one treatment course (withdrawal stays in TreatmentRecord). */
export interface TreatmentPrecisionState {
  readonly treatmentId: string;
  readonly productId?: string;
  readonly doseMlPerHead?: number;
  readonly doseMgPerKg?: number;
  readonly route?: string;
  readonly durationDays?: number;
  readonly vetScriptId?: string;
  readonly withdrawalNote?: string;
  readonly speciesId?: string;
}

/** Vet/AI inputs: semen, heat detection, nitrogen tank, sire risk. */
export interface BreedingInputsState {
  readonly semenSku?: string;
  readonly heatDetectionScore?: number;
  readonly conceptionOverride?: number;
  readonly nitrogenTankLevelPct?: number;
  readonly sireId?: string;
  readonly sireBirthWeightKg?: number;
  readonly technicianId?: string;
}

/** Parasite / chronic-care programme duties scheduled on husbandry. */
export interface ParasiteProgrammeState {
  readonly lastFecYearIndex?: number;
  readonly lastFecDay?: number;
  readonly fecEpg?: number;
  readonly drenchPlanId?: string;
  readonly footbathRotationId?: string;
  readonly flyControlWindowId?: string;
  readonly housingCheckYearIndex?: number;
  readonly housingCheckDay?: number;
}

/** Baler bale size/density setting persisted on the baler configure seam. */
export interface BaleSettingsState {
  readonly size?: 'round' | 'square';
  readonly densityKgPerM3?: number;
}

/** Truck trailer configuration persisted on the machine configure seam. */
export interface TrailerConfigurationState {
  readonly trailerType: string;
  readonly axles: number;
  readonly ratedPayloadTons: number;
}

/** Machine configure/attach reservation: plates, headers, ballast, tyres. */
export interface MachineConfigureState {
  readonly attachmentId?: string;
  readonly headerId?: string;
  readonly seedPlateId?: string;
  readonly meterSetting?: string;
  readonly ballastKg?: number;
  readonly tyrePressureKpa?: number;
  readonly implementWeightKg?: number;
  readonly trafficLaneId?: string;
  readonly downForcePsi?: number;
  readonly tenderCleanoutVerified?: boolean;
  /**
   * Trailer / load-securement configuration for a grain truck. Purpose: the
   * truck+trailer pairing is a persisted machine fact stamped by
   * `configure_machine`, read by the haul compliance gates and published by
   * `get_machinery_status` — never a caller-supplied label.
   */
  readonly trailer?: TrailerConfigurationState;
  /**
   * Baler bale size/density settings. Purpose: a configured bale setting must
   * persist on the machine and stamp the bale lot with the chosen density, so
   * bale weight is a real planning decision rather than a single quality flag.
   * Owner: `configure_machine`; read by `baleForage` at settlement. An absent
   * setting leaves the legacy bale maths unchanged.
   */
  readonly baleSettings?: BaleSettingsState;
  /**
   * Factory options physically fitted to the unit. Purpose: seeding quality
   * must follow the installed precision meter rather than a caller label.
   * Owner: machinery configure/acquisition tools; Sync: ids match
   * MACHINE_FACTORY_OPTIONS and are never priced again at plant time.
   */
  readonly installedOptions?: readonly string[];
  /**
   * Row-hoe working geometry. Purpose: a row hoe's row spacing and working
   * depth are real settings that must match the planted rows and not slice
   * the crop roots. Owner: `configure_machine`; read by the `weed` activation
   * gate and `weedPassTimingOutcome` at completion. Absent settings keep the
   * legacy behaviour.
   */
  readonly rowSpacingM?: number;
  readonly workingDepthM?: number;
}

/** Lead time / parts / workshop reservation for acquisition + repair-as-time. */
export interface LeadTimePartsState {
  readonly leadTimeDays?: number;
  readonly orderedYearIndex?: number;
  readonly orderedDay?: number;
  readonly availableYearIndex?: number;
  readonly availableDay?: number;
  readonly readyTick?: number;
  readonly partsStatus?: PartsStatus;
  readonly workshopJobId?: string;
  readonly expressRequested?: boolean;
  readonly fuelTankL?: number;
  readonly fuelCapacityL?: number;
  readonly winterDiesel?: boolean;
}

// @lat: [[state-seams#State seams#Herds, community, and compliance]]
/** Bonus / reliability seam per worker (WorkerState itself is untouched). */
export interface WorkerSeamState {
  readonly workerId: string;
  readonly reliabilityScore?: number;
  readonly noShowProb?: number;
  readonly bonusCents?: number;
  readonly raisePct?: number;
  readonly escalationContact?: string;
  readonly cdlExemptMiles?: number;
  /**
   * T11 workers-comp coverage flag. True (default) means the farm carries
   * comp for this hand: injuries cost the deductible. False means an
   * injury bills the full claim schedule to the farm. Contractor bookings
   * never read or write this seam.
   */
  readonly workersCompCovered?: boolean;
  /** Standing supervisor for this hand; absent means the owner supervises. */
  readonly managerId?: string;
  /** Rolling 0..1 task-quality score; absent means the default baseline. */
  readonly performanceScore?: number;
  /** Count of scored lifecycle tasks (excludes refusals). */
  readonly tasksCompleted?: number;
  /** Count of completed milking sessions folded into the rolling score. */
  readonly milkingSessions?: number;
  /** Count of reviewed-bad outcomes. */
  readonly reworkCount?: number;
  /** Count of failed or refused lifecycle tasks. */
  readonly incidentCount?: number;
  /** Bounded coaching and warning counts. */
  readonly coachingCount?: number;
  readonly warningCount?: number;
  /** Last lifecycle task id already folded into the rolling score. */
  readonly lastScoredTaskId?: string;
  /** Manager review of the operator's most recent reviewed work order (any operation). */
  readonly haulReview?: {
    readonly orderId: string;
    readonly outcome: 'ok' | 'bad';
    readonly reviewerId: string;
    readonly day: number;
    readonly yearIndex: number;
  };
  /** Last haul order id already folded into the rolling quality score. */
  readonly lastScoredHaulId?: string;
  /** Review policy: 0..1 quality floor and optional manager self-review. */
  readonly reviewThreshold?: number;
  readonly autoVerify?: boolean;
  /** Production specialty earned by training; gates skill-sensitive care. */
  readonly specialty?: string | undefined;
  /** Delegated spending authority per job; absent means no delegate authority. */
  readonly spendLimitCents?: number | undefined;
  /** Count of paid certification exam attempts. */
  readonly certAttempts?: number | undefined;
  /**
   * Earliest crop-year day a failed exam may be retried, and its year.
   * Purpose: the advertised 7-day cooldown must survive ticks and year rollover
   * so an early retry cannot be bought. Owner: engine/workforce exam path;
   * Sync: compare against `SimClock` as an absolute `yearIndex * 365 + day`
   * ordinal, and stamp only on a failed attempt.
   */
  readonly nextAttemptDay?: number | undefined;
  readonly nextAttemptYearIndex?: number | undefined;
  /** Night-work chores completed by this hired hand; owner exposure stays separate. */
  readonly nightExposureCount?: number | undefined;
  /**
   * Hours already worked on the stamped absolute day. Purpose: bound a whole
   * scheduled day rather than a single order tick, so a multi-stop day stays
   * inside the published shift band. Owner: engine/labor.ts; Sync: day is an
   * absolute ordinal and hours are clamped, with the Night pass clearing it.
   */
  readonly hoursWorkedToday?: number | undefined;
  readonly hoursWorkedTodayDay?: number | undefined;
  /**
   * Per-cut flower hours already settled synchronously (overtime premium and
   * fatigue included) on the stamped absolute day. Purpose: the Night labor
   * cycle must not re-charge overtime or fatigue for the same cut. Owner:
   * engine/labor.ts; Sync: cleared by the Night pass with the day seam.
   */
  readonly cutHoursSettledToday?: number | undefined;
  readonly cutHoursSettledDay?: number | undefined;
  /**
   * Effective chore hours planned for this hand on the stamped absolute day.
   * Persisted at `assign_task` from the `planChore` outcome; capacity readers
   * use it without re-running the chore roll.
   */
  readonly choreHoursToday?: number | undefined;
  readonly choreHoursTodayDay?: number | undefined;
  /**
   * Parlor hours milked on the stamped absolute day. Purpose: the Night injury
   * roll treats animal handling at a lower strain threshold than field work.
   * Owner: engine/labor.ts; Sync: cleared by the Night pass with the day seam.
   */
  readonly milkingHoursToday?: number | undefined;
  readonly milkingHoursDay?: number | undefined;
}

/** Hive-move / stand / extraction seam per colony (ApiaryState itself is untouched). */
export interface ApiarySeamState {
  readonly colonyId: string;
  readonly fieldId?: string;
  readonly siteKind?: HiveSiteKind;
  readonly standId?: string;
  readonly standPlanId?: string;
  readonly waterCheckPassed?: boolean;
  readonly extractionCapacityKg?: number;
  readonly storageCapacityKg?: number;
  readonly buyerChannelId?: string;
  /** Standing hit from a forced mite treatment; the buyer-standing derivation reads it. */
  readonly forcedTreatmentPenalty?: number;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker performance and coaching]]
/** One-off task assignment ticket (assign_task target shape, no dispatch logic). */
export interface TaskAssignmentState {
  readonly id: string;
  readonly kind: TaskKind;
  readonly workerId?: string;
  readonly targetId?: string;
  readonly hours?: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly stopRule?: string;
  readonly instructionAuditId?: string;
  /** Lifecycle state; one-day legacy tickets leave it absent. */
  readonly status?: 'accepted' | 'done' | 'verified' | 'failed' | 'refused';
  /**
   * Whether the assigned hand actually attended. Purpose: a no-show ticket
   * must not provide night/spray cover; absent on legacy tickets which are
   * treated as attended.
   */
  readonly attendance?: 'present' | 'late' | 'no_show';
  readonly assignedBy?: 'owner' | 'foreman' | 'external';
  readonly managerId?: string;
  readonly requiredHours?: number;
  readonly progressHours?: number;
  readonly wastedHours?: number;
  readonly workQuality?: 'good' | 'fair' | 'poor';
  readonly reviewState?: 'unreviewed' | 'reviewed_ok' | 'reviewed_bad';
  readonly blockers?: readonly string[];
  readonly clarification?: string;
  readonly refusalReason?: string;
  readonly workOrderId?: string;
  readonly ownerAudited?: boolean;
  /**
   * Critical chore pay held pending review. Purpose: a critical ticket is
   * assigned on one day and can only fail closed on a later Night, so its pay
   * must not settle as ordinary accrual before review exists. Released by
   * `verifyTask` on `ok`, escrowed to `withheldPayCents` on fail-closed Night.
   */
  readonly pendingReviewPayCents?: number;
}

/** Instruction audit link: wording -> outcome, traceable without free-text parsing. */
export interface InstructionAuditState {
  readonly id: string;
  readonly instructionText: string;
  readonly workOrderId?: string;
  readonly taskId?: string;
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly vagueFlag?: boolean;
}

/** One species line in a field's weed seed bank . Counts are seeds/m². */
export interface WeedSeedBankState {
  readonly speciesId: string;
  readonly seedsPerSqM?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** Rock-trap state on a combine . crop protection owns damage/downtime. */
export interface RockTrapState {
  readonly engaged?: boolean;
  readonly lastDamageYearIndex?: number;
  readonly lastDamageDay?: number;
  readonly damageCostCents?: number;
}

/** One machinery auction listing . Settlement math stays in machinery. */
export interface MachineAuctionListingState {
  readonly id: string;
  readonly machineId: string;
  readonly reservePriceCents?: number;
  readonly status: 'open' | 'sold' | 'not_sold' | 'relisted' | 'withdrawn';
  readonly listedYearIndex: number;
  readonly listedDay: number;
  readonly realisedPriceCents?: number;
  readonly relistCostCents?: number;
  /** Number of times this listing has been relisted (fresh hammer draw). */
  readonly relistCount?: number;
}

/** One named ration spec . Imbalance curves stay in livestock. */
export interface RationSpecState {
  readonly rationId: string;
  readonly speciesId?: string;
  readonly stage?: string;
  readonly components?: readonly string[];
  readonly note?: string;
}

/** One treatment-group health episode . Pen moves stay observable here. */
export interface HealthEpisodeState {
  readonly id: string;
  readonly herdId?: string;
  readonly treatmentGroupId?: string;
  readonly pathogen?: string;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly endedYearIndex?: number;
  readonly endedDay?: number;
  /**
   * Equipment/material vector that seeded the episode (`material` for a
   * contaminated-material lot). Absent for pen-move/treatment episodes.
   */
  readonly vectorKind?: string;
  /**
   * Persisted contaminated-material lot id; the idempotency key root shared
   * by the Night tick stamper (`MATVEC-<lot>-<year>-<day>`) and the sale gate.
   */
  readonly materialLotId?: string;
}

/** Retained farm-level disease control zones; bounded like other seams. */
export const MAX_DISEASE_CONTROL_ZONES = 8;

/**
 * Farm-level reportable-disease zone (HPAI control radius, ASF standstill).
 * Purpose: persisted on the farm rather than on one herd, so depopulating the
 * infected flock cannot erase a zone that still restricts every other
 * premises. Owner: reportable livestock disease. Sync: mirrors the herd
 * disease record's radius and remaining days until they expire.
 */
export interface DiseaseControlZoneState {
  readonly id: string;
  readonly pathogen: string;
  readonly controlZoneMiles?: number;
  readonly standstillRadiusMiles?: number;
  readonly daysRemaining: number;
  readonly orderedYearIndex: number;
  readonly orderedDay: number;
}

/** Tick-level labour reserve / bond. Draws stay in labour. */
export interface LabourReserveState {
  readonly onCallHead?: number;
  readonly bondCents?: number;
  readonly lastDrawYearIndex?: number;
  readonly lastDrawDay?: number;
}

/** One planned hive move . Colony stress stays in apiary. */
export interface HiveMovePlanState {
  readonly id: string;
  readonly colonyId?: string;
  readonly distanceKm?: number;
  readonly nightMove?: boolean;
  readonly forageTarget?: string;
  readonly contractId?: string;
  readonly plannedYearIndex?: number;
  readonly plannedDay?: number;
}

declare module './herd-care-state.ts' {
  interface HerdDiseaseState {
    /** Within-herd prevalence 0..100; absent means 0 for legacy states. */
    readonly withinHerdPrevalencePct?: number;
  }
}

/**
 * Bounds for the persisted floor-egg / broodiness seam on a layer herd.
 * Owner: the poultry floor-egg helpers; Sync: pct fields are clamped 0..100 and
 * age/head are clamped non-negative with these ceilings before persistence.
 */
export const FLOOR_EGG_BOUNDS = {
  maxAgeDays: 21,
  maxPct: 100,
  maxBroodyHead: 1500,
} as const;

/** Optional persisted floor-egg state; absent keys keep legacy herds unchanged. */
export interface FloorEggSeamState {
  /** Absolute days the current floor-egg accrual has aged; 0 when collected. */
  readonly floorEggAgeDays?: number;
  /** Broken-shell share of floor eggs in percent (0..100). */
  readonly floorEggBrokenPct?: number;
  /** Contaminated-shell share of floor eggs in percent (0..100). */
  readonly floorEggContaminationPct?: number;
  /** Hens sitting on uncollected eggs; drives the broodiness laying debit. */
  readonly broodyHead?: number;
}

declare module './herd-state.ts' {
  interface HerdState extends FloorEggSeamState {
    /**
     * Per-head-authoritative within-herd prevalence (0..100), resolved from
     * the pen SEIR table by `advanceHerdDetail`. Absent for clean herds and for
     * legacy states with no detail seam; when present it is the one prevalence
     * the herd health path uses instead of the aggregate incidence roll.
     */
    readonly perHeadPrevalencePct?: number;
  }
}
