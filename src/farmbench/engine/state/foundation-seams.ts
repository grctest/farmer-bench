/** Foundation seams for the possible-actions wave: optional, JSON-safe, bounded placeholders. Chunks own mechanics; this file owns shapes + whitelists only. */

/** Bounded caps for every foundation seam array/map. Chunks must not exceed these. */
export const FOUNDATION_BOUNDS = {
  maxTankMixIds: 4,
  maxRationComponents: 8,
  maxTreatmentPrecision: 16,
  maxInstructionAudits: 200,
  maxWorkerSeams: 32,
  maxApiarySeams: 40,
  maxTaskAssignments: 120,
  maxContractorTerms: 32,
  maxIdLength: 64,
  maxNoteLength: 500,
} as const;

/** Growth-stage tags consumed by split-N and irrigation-weighting chunks. */
export const GROWTH_STAGE_AT_APPLICATION = [
  'pre_plant',
  'side_dress',
  'top_dress',
] as const;
export type GrowthStageAtApplication =
  (typeof GROWTH_STAGE_AT_APPLICATION)[number];

/** Lime incorporation lifecycle. `applied_pending_incorporation` blocks full pH credit. */
export const LIME_STATUSES = [
  'none',
  'applied_pending_incorporation',
  'incorporated',
] as const;
export type LimeStatus = (typeof LIME_STATUSES)[number];

/** Seed storage conditions for germ/vigor decay. */
export const SEED_STORAGE_CONDITIONS = [
  'climate_controlled',
  'ambient_shed',
  'uncontrolled',
] as const;
export type SeedStorageCondition = (typeof SEED_STORAGE_CONDITIONS)[number];

/** Feed phases for broiler/TMR discipline. */
export const FEED_PHASES = ['starter', 'grower', 'finisher'] as const;
export type FeedPhase = (typeof FEED_PHASES)[number];

/** Verification check kinds behind the machine. */
export const VERIFY_CHECK_KINDS = [
  'dig_check',
  'coverage_check',
  'loss_check',
] as const;
export type VerifyCheckKind = (typeof VERIFY_CHECK_KINDS)[number];

/** One-off chore kinds for assign_task. */
export const TASK_KINDS = [
  'night_check',
  'lambing_watch',
  'scouting_transect',
  'water_round',
  'records_filing',
  'parts_run',
  'forage_cut_check',
] as const;
export type TaskKind = (typeof TASK_KINDS)[number];

/** REI override modes; default is block, override requires logged consent. */
export const REI_OVERRIDE_MODES = ['blocked', 'supervisor_override'] as const;
export type ReiOverrideMode = (typeof REI_OVERRIDE_MODES)[number];

/** Workshop/parts lifecycle for repair-as-time. */
export const PARTS_STATUSES = [
  'in_stock',
  'ordered',
  'backordered',
  'express',
] as const;
export type PartsStatus = (typeof PARTS_STATUSES)[number];

/** Hive-move site kinds. */
export const HIVE_SITE_KINDS = [
  'yard',
  'near_bloom',
  'spray_adjacent',
  'stock_route',
  'water_point',
] as const;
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

/** Machine physics bounds for wet-ground compaction uplift. */
export const MACHINE_PHYSICS_BOUNDS = {
  minImplementWeightKg: 0,
  maxImplementWeightKg: 20000,
  minTyrePressureKpa: 40,
  maxTyrePressureKpa: 300,
} as const;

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
}

/** Lime incorporation tracking on a field. */
export interface LimeIncorporationState {
  readonly status: LimeStatus;
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
  readonly spreaderId?: string;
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

/** Malting protein inputs: N rate/timing/soil supply feeding maltingBarleyQuality. */
export interface ProteinInputState {
  readonly nitrogenRateLbAc?: number;
  readonly nitrogenTiming?: GrowthStageAtApplication;
  readonly soilNSupplyLbAc?: number;
  readonly proteinPct?: number;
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
  readonly phase?: FeedPhase;
  readonly phaseDueYearIndex?: number;
  readonly phaseDueDay?: number;
  readonly lastRationChangeYearIndex?: number;
  readonly lastRationChangeDay?: number;
}

/** Precision fields for one treatment course (withdrawal stays in TreatmentRecord). */
export interface TreatmentPrecisionState {
  readonly treatmentId: string;
  readonly productId?: string;
  readonly doseMlPerHead?: number;
  readonly route?: string;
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

/** Bonus / reliability seam per worker (WorkerState itself is untouched). */
export interface WorkerSeamState {
  readonly workerId: string;
  readonly reliabilityScore?: number;
  readonly noShowProb?: number;
  readonly bonusCents?: number;
  readonly raisePct?: number;
  readonly escalationContact?: string;
  readonly cdlExemptMiles?: number;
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
}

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
