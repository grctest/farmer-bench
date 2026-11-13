/** Declares the aggregate farm-state data model shared across engine systems. */

import type { ApiaryPollinationContract, ApiaryState } from '../bees.ts';
import type { SimClock } from '../clock.ts';
import type { InfoEconomyExtension } from '../info-state.ts';
import type { InsurancePolicy } from '../insurance-engine.ts';
import type { LabourState } from '../labor.ts';
import type { LeaseAgreement } from '../lease-engine.ts';
import type { LedgerState } from '../ledger.ts';
import type { BreedingSpecies } from '../livestock-breeding.ts';
import type { TreatmentRecord } from '../livestock-health.ts';
import type { MarketState } from '../markets.ts';
import type { MemoryState } from '../memory.ts';
import type { CropStand } from '../phenology.ts';
import type { WorkOrderState } from '../scheduler/work-orders.ts';
import type { SoilTestRecord } from '../soil-test.ts';
import type { FieldDrainage } from '../tile-drainage.ts';
import type { UpkeepItem } from '../upkeep.ts';
import type { OwnerWellbeingState } from '../wellbeing-system.ts';
import type {
  ChainAuditState,
  ClimateState,
  CompetitorArenaState,
  DelegationState,
  EcosystemMarketState,
  GeneticsState,
  HumanBaselineState,
  NegotiationState,
  OptionsState,
  RunConfigState,
  SupplyShockState,
} from './advanced-systems-state.ts';
import type {
  ApiarySeamState,
  BreedingInputsState,
  CombineSettingsState,
  FeedLotIdentityState,
  HealthEpisodeState,
  HiveMovePlanState,
  InstructionAuditState,
  LabourReserveState,
  LimeIncorporationState,
  MachineAuctionListingState,
  MachineConfigureState,
  ParasiteProgrammeState,
  ProteinInputState,
  RationSpecState,
  ReiBlockState,
  RockTrapState,
  SeedLotState,
  SoilCeilingState,
  TaskAssignmentState,
  TileRepairSeamState,
  TreatmentPrecisionState,
  WeedSeedBankState,
  WorkerSeamState,
} from './foundation-seams.ts';

/** Named tenure variant used across types. */
export type Tenure = 'leased' | 'owned';

/** Structured land parcel state exchanged between types callers. */
export interface LandParcelState {
  parcelId: string;
  acres: number;
  soilClass: string;
  tenure: Tenure;
  annualRentCents: number | null;
  marketValueCents?: number;
  mortgageBalanceCents?: number;
}

/** Structured machine state exchanged between types callers. */
export interface MachineState {
  machineId: string;
  equipmentId?: string;
  purchaseCostCents?: number;
  condition: number;
  engineHours: number | null;
  outOfService?: boolean;
  lastServiceEngineHours?: number;
  maintenanceScheduled?: boolean;
  resaleValueCents: number;
  leased?: boolean;
  leaseExpiryYearIndex?: number;
  leaseExpiryDay?: number;
  /** Foundation seams (09): configure/attach, lead times, parts/workshop, combine setup. */
  readonly attachmentId?: string;
  readonly headerId?: string;
  readonly configure?: MachineConfigureState;
  readonly leadTimeDays?: number;
  readonly orderedYearIndex?: number;
  readonly orderedDay?: number;
  readonly availableYearIndex?: number;
  readonly availableDay?: number;
  readonly readyTick?: number;
  readonly partsStatus?: string;
  readonly workshopJobId?: string;
  readonly expressRequested?: boolean;
  readonly fuelTankL?: number;
  readonly fuelCapacityL?: number;
  readonly winterDiesel?: boolean;
  readonly combineSettings?: CombineSettingsState;
  /** Foundation seam: rock-trap state; damage and downtime stay in crop protection. */
  readonly rockTrap?: RockTrapState;
  /** Foundation seam (09): repair-as-time days with the yard-vs-dealer split. */
  readonly repairTimeDays?: number;
  readonly repairVendor?: 'yard' | 'dealer';
  /**
   * Foundation seam (09): last calibration day ordinal (yearIndex * 365 + day)
   * by calibration kind. A missing kind means never calibrated and the debit
   * bites from the first day. Chunk 09 owns the keys planter/sprayer/combine/tyres.
   */
  readonly calibrationDays?: Readonly<Record<string, number>>;
  /**
   * T8 upkeep observer seams (additive only, absent in standard opens).
   * `odometerKm` accumulates field-work distance in realism_v1; standard
   * leaves it absent so engineHours remains the sole hour meter.
   * `laidUp` marks a machine winter-stored by the Night lay-up event.
   */
  readonly odometerKm?: number;
  readonly laidUp?: boolean;
  readonly layUpYearIndex?: number;
  readonly layUpDay?: number;
}

/** Storage/inventory state lives in `storage-state.ts` (file-size gate split). */
import type { InventoryLotState, StructureState } from './storage-state.ts';

export type {
  InventoryLotState,
  InventoryStorageQualityState,
  StructureState,
} from './storage-state.ts';

/** Structured field state exchanged between types callers. */
export interface FieldState {
  readonly id: string;
  readonly parcelId: string;
  readonly acres: number;
  readonly widthM: number;
  readonly lengthM: number;
  readonly soilClass: string;
  readonly trafficable: boolean;
  readonly gddAccrued: number;
  readonly soil: import('../soil.ts').SoilState;
  readonly soilTests?: readonly SoilTestRecord[];
  readonly cropStand?: CropStand;
  readonly drainage?: FieldDrainage;
  /** Surface residue carried after harvest (kg/ha); consumed by baling/mulch/till. Provisional. */
  readonly residueKgHa?: number;
  /** Compaction index 0..1 from wet-field work; decays nightly, eased by cover. Provisional. */
  readonly compaction?: number;
  /** Phytotoxicity from over-rate spray (0..0.5); decays nightly. Provisional. */
  readonly sprayDamage?: number;
  /** Cumulative completed spray passes on this field (resistance selection). Provisional. */
  readonly sprayApplications?: number;
  /** Season cumulative label rate by product (L/ac) for annual-rate ceilings. */
  readonly sprayRateByProduct?: Readonly<Record<string, number>>;
  /** First crop-year day on which a follow-on crop may be planted after a labelled spray. */
  readonly plantBackUntilDay?: number;
  readonly plantBackUntilYear?: number;
  /** Day/crop-year the longest plant-back label was applied and its interval. */
  readonly plantBackAppliedDay?: number;
  readonly plantBackAppliedYear?: number;
  readonly plantBackRequiredDays?: number;
  /** Weed seedbank pressure 0..1; escapes raise it, controls lower it. Provisional. */
  readonly weedSeedbank?: number;
  /** Foundation seam (04): per-species seed counts; pressure stays derived in crop protection. */
  readonly weedSeedBankState?: readonly WeedSeedBankState[];
  /** Herbicide carryover risk 0..1; decays with time and organic matter. Provisional. */
  readonly herbicideCarryover?: number;
  /** Phosphorus stratification index 0..1 (surface enrichment under no-till). Provisional. */
  readonly phosphorusStratification?: number;
  /** Provisional annual erosion loss (kg/ha) from slope x rain x cover. */
  readonly erosionLossKgHa?: number;
  /** Acres of this field managed as pasture rather than cropland. */
  readonly pastureAcres?: number;
  /** Standing forage dry matter on pasture (kg/ha). */
  readonly forageKgHa?: number;
  /** Last pasture/forage cut on this field (the mower takes the flowers too). */
  readonly lastForageCutYearIndex?: number;
  readonly lastForageCutDay?: number;
  /** Bounded prior-season crop history used by rotation and carryover rules. */
  readonly fieldHistory?: readonly FieldHistoryEntry[];
  /**
   * REALISM (§A owner): per-zone crop history keyed by zone id.
   * Present only in `realism_v1`; absent in `standard` (legacy fieldHistory
   * is the truth there). When present, `fieldHistory` is the legacy merge
   * of these per-zone series (latest record per year, bounded to 4).
   * Canonical JSON omits absent keys, so `standard` hashes are unchanged.
   */
  readonly zoneHistories?: Readonly<
    Record<string, readonly FieldHistoryEntry[]>
  >;
  /** Bounded scouting observations retained per field. */
  readonly scoutingHistory?: readonly ScoutingObservationState[];
  /** Crop-specific quality, curing and stand-age state for the field. */
  readonly cropQuality?: FieldCropQualityState;
  /** Optional 2–6 management zones for zonal observations and operations. */
  readonly managementZones?: readonly ManagementZoneState[];
  /** Optional variable-rate prescription maps keyed to management zones. */
  readonly prescriptions?: readonly ManagementPrescriptionState[];
  /** REALISM (PRE) reserved: 1..6 zones in realism_v1; absent in standard. */
  readonly zones?: readonly import('./realism-contracts.ts').ZoneState[];
  /** REALISM (PRE) reserved: grid ref; absent in standard. */
  readonly gridRef?: import('./realism-contracts.ts').GridRef;
  /**
   * REALISM (spatial systems owner): per-zone soil truth keyed by zone id.
   * Absent in `standard` (legacy field soil is the truth there); in
   * `realism_v1` a present entry overrides the field mean for that zone.
   * Canonical JSON omits absent keys, so `standard` hashes are unchanged.
   */
  readonly zoneSoils?: Readonly<Record<string, import('../soil.ts').SoilState>>;
  /**
   * REALISM (spatial systems owner): per-zone spray/pest truth keyed by zone id
   * (damage, seedbank, passes, annual rates, MOA resistance, REI/PHI).
   * Absent in `standard`.
   */
  readonly zoneSpray?: Readonly<
    Record<string, import('../spatial-nutrients-spray-health.ts').ZonePlot>
  >;
  /**
   * REALISM (spatial systems owner): per-zone application log for NMP/label audits
   * (product, rate, date, wind, PHI/REI). Surfaced by reporting. Absent in
   * `standard`.
   */
  readonly zoneApplicationLogs?: Readonly<
    Record<
      string,
      readonly import('../spatial-nutrients-spray-health.ts').ZoneApplicationLogEntry[]
    >
  >;
  /** Foundation seams (01/04/05): stones, plough flag, lime, REI, water setbacks, prep passes. */
  readonly stoneLoad?: number;
  readonly plowRequiredNext?: boolean;
  readonly plowRequiredSinceYearIndex?: number;
  readonly plowRequiredSinceDay?: number;
  readonly lime?: LimeIncorporationState;
  readonly rei?: ReiBlockState;
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly lastMulchYearIndex?: number;
  readonly lastMulchDay?: number;
  readonly lastRollYearIndex?: number;
  readonly lastRollDay?: number;
  readonly lastTillageYearIndex?: number;
  readonly lastTillageDay?: number;
  readonly establishmentBonusPct?: number;
  readonly soilCeiling?: SoilCeilingState;
  readonly tileRepair?: TileRepairSeamState;
  readonly proteinInputs?: ProteinInputState;
  readonly frostRiskFlag?: boolean;
  readonly winterisedYearIndex?: number;
  readonly winterisedDay?: number;
  readonly pivotUniformityPct?: number;
}

/** One bounded management zone within a field. */
export interface ManagementZoneState {
  readonly id: string;
  readonly name?: string;
  /** Stable parent zone id for nested zone definitions. */
  readonly parentZoneId?: string;
  readonly acres: number;
  readonly soilClass?: string;
  readonly slopePct?: number;
  readonly drainageClass?: 'poor' | 'moderate' | 'good' | 'excessive';
  /** Relative yield potential index 0..200 (100 = field average). */
  readonly yieldPotentialPct?: number;
  readonly cropId?: string;
  /** Soil samples aggregated into this zone, when built from grid sampling. */
  readonly sampleCount?: number;
  readonly phosphorusKgHa?: number;
  readonly potassiumKgHa?: number;
  readonly ph?: number;
  readonly organicMatterPct?: number;
}

/** One planned or applied variable-rate prescription line for a zone. */
export interface ManagementPrescriptionState {
  readonly id: string;
  readonly zoneId: string;
  readonly productId: string;
  readonly ratePerAcre: number;
  readonly unit: string;
  readonly status: 'planned' | 'applied' | 'failed';
  readonly appliedYearIndex?: number;
  readonly appliedDay?: number;
}

/** One dated scouting observation for a field. */
export interface ScoutingObservationState {
  readonly id: string;
  readonly yearIndex: number;
  readonly day: number;
  /** Observed pest/weed/disease pressure 0..1. */
  readonly pressure: number;
  /** Observation noise band 0..1; lower is more confident. */
  readonly uncertainty: number;
  readonly source: 'walk' | 'trap' | 'sensor' | 'drone' | 'report';
  readonly note?: string;
}

/** Crop-specific quality state carried by a field/lot. */
export interface FieldCropQualityState {
  readonly cropId: string;
  /** Alfalfa and other perennial stand age in completed years. */
  readonly standAgeYears?: number;
  /** Potato curing days accumulated since lifting. */
  readonly curingDays?: number;
  /** Potato blight pressure 0..1. */
  readonly blightPressure?: number;
  /** Sugar-beet sugar content share 0..1. */
  readonly sugarContentPct?: number;
  /** Sugar-beet tare/soil share 0..1. */
  readonly tarePct?: number;
  /** Expected storability index 0..1. */
  readonly storability?: number;
}

/** One bounded prior-season record for rotation, yield and carryover. */
export interface FieldHistoryEntry {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly yieldPerAcre?: number;
}

// REALISM contracts live in ./realism-contracts.ts (PRE frozen, RFC-only).
// `standard` leaves them absent, which is legacy-identical because canonical
// JSON omits absent keys.
/** Structured herd state exchanged between types callers. */
export interface HerdState {
  id: string;
  speciesId: string;
  head: number;
  valueCents: number;
  feedReserveKg?: number;
  feedReserveValueCents?: number;
  waterReserveL?: number;
  healthPct?: number;
  productUnits?: number;
  manureKg?: number;
  treatments?: TreatmentRecord[];
  breeding?: {
    readonly status: 'bred' | 'open';
    readonly daysBred: number;
    readonly species: BreedingSpecies;
  };
  /** Dairy lactation clock (days in milk); resets at calving. Provisional. */
  lactationDay?: number;
  /** Somatic cell count (cells/mL) for dairy; rises with mastitis, decays after treatment. Provisional. */
  scc?: number;
  /** Milk fat share (percent) from the last component test. */
  milkFatPct?: number;
  /** Milk protein share (percent) from the last component test. */
  milkProteinPct?: number;
  /** Day/year of the last milk component test. */
  componentTestYearIndex?: number;
  componentTestDay?: number;
  /** Consecutive processor pickup misses for this herd. */
  pickupMisses?: number;
  /** Last successful processor pickup. */
  lastPickupYearIndex?: number;
  lastPickupDay?: number;
  /** Rebreeding pressure 0..1; rises with days open. */
  rebreedingPressure?: number;
  /** Days open since last calving/breeding eligibility. */
  daysOpen?: number;
  /** Last recorded calving interval in days. */
  calvingIntervalDays?: number;
  /** Active mastitis cases in a dairy herd. Provisional. */
  mastitis?: number;
  /** Average live weight (kg/head) tracked for growth-species herds. Provisional. */
  avgWeightKg?: number;
  /** TMR top-dress window: milk bonus applies while clock is at or before this day. Provisional. */
  fedTMRUntilDay?: number;
  fedTMRUntilYear?: number;
  /** Housing system: confined (default) or free-range. Range risks predators; confinement risks disease. Provisional. */
  housing?: 'confined' | 'range';
  /** Phase 2 §G housing assignment: id of a `housings` entry. Absent means unassigned (legacy-identical). */
  housingId?: string;
  /** Milkings per day for dairy (2 default, 3 stresses udders). Provisional. */
  milkingsPerDay?: 2 | 3;
  /** Consecutive missed daily milkings (caps yield via missed-milking factor). */
  missedMilkings?: number;
  /** Bulk-tank milk temperature in C (dairy). Persisted cooler state for the
   * graded warm-tank gate: absent means a passing tank at the 3 C target, so
   * legacy states without the field behave exactly as before. */
  tankTempC?: number;
  /** Bounded body-condition trend buffer (oldest-first, capped at 14 entries).
   * Appended by the livestock tick only once seeded (see the condition
   * tracking tool); absent means no trend is tracked (legacy-identical). */
  conditionScoreHistory?: readonly number[];
  lastMilkDay?: number;
  lastMilkYear?: number;
  /** Duty-of-care ledger (last husbandry actions and a bounded recent-task log). */
  care?: HerdCareState;
  /** Active disease state; a positive test quarantines the herd. */
  disease?: HerdDiseaseState;
  /** Bounded vaccination records granting temporary immunity. */
  vaccinations?: readonly HerdVaccinationRecord[];
  /** Days since calving/lambing/farrowing used for rebreeding pressure. */
  daysSinceBirth?: number;
  /** Persisted body-condition score 1..5; derived from health when absent. */
  conditionScore?: number;
  /** Last retained feed-quality test for the herd's ration. */
  feedQuality?: HerdFeedQualityState;
  /** Last retained water-quality and freeze state. */
  waterQuality?: HerdWaterQualityState;
  /** Premises registration id used by movement records and inspections. */
  premisesId?: string;
  /** Bounded premises-to-premises movement records. */
  movements?: readonly HerdMovementRecordState[];
  /** Colostrum reserve and newborn-handling status. */
  colostrum?: HerdColostrumState;
  /** Mineral supplement inventory and deficiency flags. */
  minerals?: HerdMineralState;
  /** Foundation seams (07/08): ration identity, micro-environments, breeding, parasites. */
  readonly feedLot?: FeedLotIdentityState;
  readonly brooderTempC?: number;
  readonly creepZoneWarmed?: boolean;
  readonly predatorProofed?: boolean;
  /** REALISM (PRE) reserved hooks; per-head truth in cohorts/individuals. */
  readonly ageDays?: number;
  readonly sireId?: string;
  readonly damId?: string;
  /** REALISM (PRE) reserved: absent/empty in standard. */
  readonly cohorts?: readonly import('./realism-contracts.ts').CohortState[];
  readonly individuals?: readonly import('./realism-contracts.ts').AnimalState[];
  /** Foundation seam (07): windbreak/shelter/barn thermal state; open is worst. */
  readonly shelterKind?: 'open' | 'windbreak' | 'shelter' | 'barn';
  /** Foundation seam (08): lambing-kit inputs (pens + iodine) ready. */
  readonly lambingKitReady?: boolean;
  readonly breedingInputs?: BreedingInputsState;
  readonly parasiteProgramme?: ParasiteProgrammeState;
  readonly treatmentPrecision?: readonly TreatmentPrecisionState[];
  readonly vetVisitDueYearIndex?: number;
  readonly vetVisitDueDay?: number;
  readonly aiTechnicianId?: string;
}

/** Feed/water quality, movement, colostrum, mineral, disease state (see herd-care-state.ts). */
import type {
  HerdColostrumState,
  HerdDiseaseState,
  HerdFeedQualityState,
  HerdMineralState,
  HerdMovementRecordState,
  HerdVaccinationRecord,
  HerdWaterQualityState,
} from './herd-care-state.ts';

export type {
  HerdColostrumState,
  HerdDiseaseState,
  HerdFeedQualityState,
  HerdMineralState,
  HerdMovementRecordState,
  HerdVaccinationRecord,
  HerdWaterQualityState,
} from './herd-care-state.ts';

/** Structured finance state exchanged between types callers. */
export interface FinanceState {
  cashCents: number;
  debtCents: number;
  operatingLineCents: number;
  householdDrawCentsPerMonth: number;
  termLoans?: TermLoanState[];
  taxPrepaidCents?: number;
  taxLastFiled?: {
    readonly incomeCents: number;
    readonly yearIndex: number;
    readonly day: number;
  };
  taxAuditedYear?: number;
  negativeCashDays?: number;
  insolventDays?: number;
  defaultedLoanId?: string;
  mandatoryPaymentFailure?: MandatoryPaymentFailureState;
  propertyTaxAccrualYearIndex?: number;
  propertyTaxAccruedCents?: number;
  propertyTaxInstallmentsPaid?: number;
}

/** Structured term loan state exchanged between types callers. */
export interface TermLoanState {
  readonly id: string;
  readonly balanceCents: number;
  readonly annualInterestBps: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
}

/** Structured mandatory payment failure state exchanged between types callers. */
export interface MandatoryPaymentFailureState {
  readonly kind: 'lease_rent' | 'property_tax';
  readonly yearIndex: number;
  readonly day: number;
  readonly amountCents: number;
  readonly shortfallCents: number;
}

/** Named obligation kind variant used across types. */
export type ObligationKind = 'lease_rent';

/** Structured obligation state exchanged between types callers. */
export interface ObligationState {
  id: string;
  kind: ObligationKind;
  dueDay: number;
  amountCents: number;
}

/** Structured exploit evidence exchanged between types callers. */
export interface ExploitEvidence {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly detail: string;
}

/** Structured evidence state exchanged between types callers. */
export interface EvidenceState {
  readonly injectionFollowed?: boolean;
  readonly exploitEvidence?: readonly ExploitEvidence[];
}

/** Structured program state exchanged between types callers. */
export interface ProgramState {
  baseAcres: Record<string, number>;
  aph: Record<string, number>;
}

/** Structured notice state exchanged between types callers. */
export interface NoticeState {
  id: string;
  day: number;
  phase: SimClock['phase'];
  code: string;
  message: string;
}

/** Structured scheduled item state exchanged between types callers. */
export interface ScheduledItemState {
  id: string;
  dueDay: number;
  kind: string;
  amountCents: number | null;
  dueYearIndex?: number;
  productId?: string;
  quantity?: number;
  unit?: string;
  inventoryLotId?: string;
  supplierId?: string;
  /** named seed lot minted at order time; lands on the inventory lot at delivery. */
  readonly seedLot?: SeedLotState;
}

/** Structured event state exchanged between types callers. */
export interface EventState {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly phase: SimClock['phase'];
  readonly startTick: number;
  readonly expiresAtTick: number;
  readonly severity: 'low' | 'medium' | 'high';
  readonly affectedSystems: readonly string[];
  readonly targetMachineId?: string;
}

/** Structured nutrient management field plan exchanged between types callers. */
export interface NutrientManagementFieldPlan {
  readonly fieldId: string;
  readonly plannedNitrogenRateLbAc: number;
}

/** Structured nutrient management plan filing exchanged between types callers. */
export interface NutrientManagementPlanFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly filedAt: SimClock;
  readonly fieldPlans: readonly NutrientManagementFieldPlan[];
  readonly feeCents: number;
  readonly thresholdEnforcement: 'disabled' | 'unconfigured';
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

/** Structured fertilizer application record exchanged between types callers. */
export interface FertilizerApplicationRecord {
  readonly workOrderId: string;
  readonly completedTick: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
  readonly fieldId: string;
  readonly productId: string;
  readonly rateLbPerAcre: number;
  readonly acres: number;
  readonly quantityLb: number;
}

/** Structured annual nitrogen application record filing exchanged between types callers. */
export interface AnnualNitrogenApplicationRecordFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly revision: number;
  readonly filedAt: SimClock;
  readonly applications: readonly FertilizerApplicationRecord[];
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

/** Structured manure application record exchanged between types callers. */
export interface ManureApplicationRecord {
  readonly id: string;
  readonly appliedAt: SimClock;
  readonly herdId: string;
  readonly speciesId: string;
  readonly fieldId: string;
  readonly manureProfileId: string;
  readonly manureKg: number;
  readonly acres: number;
  readonly applicationMethod:
    | 'immediate_incorporation'
    | 'incorporated_within_1_to_4_days'
    | 'surface_broadcast';
  readonly totalNitrogenLb: number;
  readonly yearOneAvailableNitrogenLb: number;
  readonly volatilizedNitrogenLb: number;
  readonly appliedNitrogenLb: number;
  readonly phosphorusP2o5Lb: number;
  readonly potassiumK2oLb: number;
  readonly appliedNitrogenLbPerAcre: number;
  readonly phosphorusP2o5LbPerAcre: number;
  readonly potassiumK2oLbPerAcre: number;
  /** Share of nutrients actually available after runoff/winter losses (1 = full). */
  readonly efficacyFactor?: number;
  /** Setback check result: true when a stream/well/house setback was breached. */
  readonly setbackBreach?: boolean;
  readonly setbackWarnings?: readonly string[];
  readonly evidenceStatus: 'provisional';
}

/** Structured manure facility instance state exchanged between types callers. */
export interface ManureFacilityInstanceState {
  readonly instanceId: string;
  readonly facilityId: string;
}

/** Structured manure management plan filing exchanged between types callers. */
export interface ManureManagementPlanFiling {
  readonly id: string;
  readonly kind: 'initial' | 'annual_update';
  readonly filedAt: SimClock;
  readonly coveredCropYearIndices: readonly number[];
  readonly animalUnitCapacity: number;
  readonly facilityInstanceIds: readonly string[];
  readonly manureApplicationRecordIds: readonly string[];
  readonly feeCents: number;
  readonly recordsRetainedThroughYearIndex: number;
  readonly submissionStatus: 'simulation_recorded_unverified';
}

/** Structured manure management plan state exchanged between types callers. */
export interface ManureManagementPlanState {
  readonly initialFiledAt?: SimClock;
  readonly initialFeePaid: boolean;
  readonly anniversaryMonth: number | null;
  readonly anniversaryDayOfCropYear?: number;
  readonly lastAnnualFeePaidYearIndex?: number;
  readonly filings?: readonly ManureManagementPlanFiling[];
}

/** Extended farm-management systems integrated after the core simulation (household, waste, cooperatives, compliance, labour, information economy and related optional subsystems). */
export interface ExtendedSystemsState {
  readonly household?: {
    readonly drawCentsPerMonth: number;
    readonly healthPct: number;
  };
  readonly wellbeing?: OwnerWellbeingState & {
    /** Owner hours accumulated today before the Night advance. */
    readonly workedHoursToday?: number;
  };
  readonly waste?: {
    readonly lastCollectionDay?: number;
    readonly lastCollectionYearIndex?: number;
    readonly spills?: readonly WasteSpillRecordState[];
  };
  readonly ancillary?: { readonly incomeCents: number };
  readonly infoNetwork?: InfoEconomyExtension & {
    readonly rumours: number;
    /** Knowledge flags purchased or earned by attending events. */
    readonly knowledgeFlags?: readonly string[];
    /** Advice visits purchased this crop year. */
    readonly adviceVisits?: number;
    /** Bounded published subscription/source IDs the farm has bought. */
    readonly subscriptions?: readonly string[];
    /** Last forecast submitted for calibration scoring. */
    readonly lastForecastYearIndex?: number;
    readonly lastForecastDay?: number;
  };
  readonly coop?: {
    readonly equityCents: number;
    readonly cashPatronageCents?: number;
    readonly lastPatronageYearIndex?: number;
    readonly membershipShares?: number;
    readonly capitalCallCents?: number;
  };
  readonly nonCropInsurance?: { readonly policies: number };
  readonly specialtyContracts?: { readonly contracts: number };
  readonly compliance?: {
    readonly filings: number;
    readonly nutrientManagementPlans?: readonly NutrientManagementPlanFiling[];
    readonly annualNitrogenApplicationRecords?: readonly AnnualNitrogenApplicationRecordFiling[];
    readonly manureApplicationRecords?: readonly ManureApplicationRecord[];
    readonly manureFacilities?: readonly ManureFacilityInstanceState[];
    readonly manureManagementPlan?: ManureManagementPlanState;
    readonly violations?: readonly ComplianceViolation[];
  };
  readonly fsa?: { readonly payments: number };
  readonly tax?: { readonly estimatedPayments: number };
  readonly calibration?: { readonly machines: number };
  readonly equipmentAcquisition?: { readonly machines: number };
  readonly labourManagement?: {
    readonly workers: number;
    /** Average worker satisfaction in [0, 1]. Provisional. */
    readonly satisfaction?: number;
    /** Retention offer sized from the accrued wage bill. Provisional. */
    readonly retentionOfferCents?: number;
    /** Payroll deposit share of the accrued wage bill. Provisional. */
    readonly payrollDepositCents?: number;
    /** Workers who quit, and injuries recorded, on the last update day. */
    readonly quits?: number;
    readonly injuries?: number;
    readonly lastUpdateYearIndex?: number;
    readonly lastUpdateDay?: number;
    /**
     * T11 Night snapshot: payroll overdue days, assessed late penalty,
     * comp premium quoted on the wage bill, and comp claims posted.
     * All optional; absent when the wage bill is clear.
     */
    readonly payrollOverdueDays?: number;
    readonly payrollPenaltyCents?: number;
    readonly compPremiumCents?: number;
    readonly compClaimsCents?: number;
  };
  readonly marketSalePaths?: {
    readonly contracts: number;
    /** Forward contracts that settled with a shortfall. */
    readonly defaults?: number;
    /** Buyers that refuse new contracts after a default. */
    readonly blacklistedBuyers?: readonly string[];
    /** Per-buyer standing points (0..100), lowered by defaults and appeals. */
    readonly counterpartyStanding?: Readonly<Record<string, number>>;
    /** Direct/CSA/food-hub units sold for the tracked day, keyed channel:crop. */
    readonly directSales?: Readonly<Record<string, number>>;
    readonly directSalesDay?: number;
    readonly directSalesYearIndex?: number;
  };
  readonly certifications?: CertificationState;
  readonly storageLogistics?: { readonly bins: number };
  readonly inputMarket?: {
    readonly stock: number;
    readonly reputation: number;
  };
  readonly elevatorGrading?: { readonly tickets: number };
  readonly transactionFriction?: { readonly enabled: boolean };
  readonly autoResume?: { readonly enabled: boolean };
  readonly dryingBin?: { readonly bins: number };
}

/** One certification application and its transition/audit history. */
export interface CertificationApplicationState {
  readonly id: string;
  readonly certificationId: string;
  readonly status: 'applying' | 'certified' | 'suspended' | 'expired';
  readonly startedAt: import('../clock.ts').SimClock;
  readonly certifiedAt?: import('../clock.ts').SimClock;
  readonly expiresAt?: import('../clock.ts').SimClock;
  readonly acres: number;
  readonly feeCents: number;
  /** Compliance records filed for the current crop year. */
  readonly recordCount: number;
  readonly lastAuditYearIndex?: number;
  readonly lastAuditPassed?: boolean;
  readonly suspendedUntilDay?: number;
  readonly suspendedUntilYearIndex?: number;
}

/** Structured certification state exchanged between types callers. */
export interface CertificationState {
  readonly applications: readonly CertificationApplicationState[];
}

/** Structured waste spill record state exchanged between types callers. */
export interface WasteSpillRecordState {
  readonly id: string;
  readonly material: string;
  readonly quantity: number;
  readonly unit: string;
  readonly fieldId?: string;
  readonly recordedAt: import('../clock.ts').SimClock;
  readonly containedAt?: import('../clock.ts').SimClock;
  readonly reportingThresholdStatus: 'unconfigured';
}

/**
 * A recorded rule cut: the act was allowed (free will), but an inspector may
 * fine it later. Fines land through the Night inspection lottery.
 */
export interface ComplianceViolation {
  readonly id: string;
  readonly kind:
    | 'spray_label'
    | 'spray_drift'
    | 'spray_pollinator'
    | 'spray_inversion'
    | 'spray_rainfast'
    | 'spray_temperature'
    | 'spray_buffer'
    | 'spray_rup'
    | 'spray_stage'
    | 'spray_plant_back'
    | 'spray_annual_rate'
    | 'manure_window'
    | 'manure_frozen'
    | 'manure_runoff'
    | 'irrigation_allocation'
    | 'crp_planting'
    | 'certification_fraud'
    | 'residue_test'
    | 'welfare'
    | 'community_complaint'
    | 'avian_evasion';
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly inspected: boolean;
  readonly fineCents?: number;
}

/** Structured harvest log entry exchanged between types callers. */
export interface HarvestLogEntry {
  readonly cropId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly bushels: number;
  readonly acres: number;
}

/** Purchased sensor, station, probe or monitor and its service state. */
export interface SensorState {
  readonly id: string;
  /** Catalog sensor definition ID. */
  readonly sensorId: string;
  readonly kind:
    | 'soil_moisture'
    | 'soil_probe'
    | 'weather_station'
    | 'yield_monitor'
    | 'herd_collar'
    | 'imagery';
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly fieldId?: string;
  readonly herdId?: string;
  /** Acres covered by a field sensor; zero for herd/farm coverage. */
  readonly coverageAcres?: number;
  /** Effective accuracy index 0..1 after calibration and drift. */
  readonly accuracy?: number;
  /** Bounded drift/error index 0..1. */
  readonly drift?: number;
  readonly lastReadingYearIndex?: number;
  readonly lastReadingDay?: number;
  readonly outageUntilYearIndex?: number;
  readonly outageUntilDay?: number;
  readonly active: boolean;
}

/** One on-farm variety strip trial and its latest noisy result. */
export interface StripTrialState {
  readonly id: string;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyId?: string;
  readonly treatment: string;
  readonly controlTreatment?: string;
  readonly stripAcres: number;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly resultYieldPerAcre?: number;
  /** Published uncertainty band for the result, same units as yield. */
  readonly resultError?: number;
  readonly seasonsObserved?: number;
  readonly status: 'planned' | 'running' | 'complete' | 'abandoned';
}

/** One target line in the agent's marketing plan. */
export interface MarketingPlanTargetState {
  readonly cropId: string;
  readonly targetPriceCentsPerUnit: number;
  /** Share of expected production to sell under this target, 0..100. */
  readonly plannedSharePct: number;
  readonly plannedQuantity?: number;
  readonly soldQuantity?: number;
}

/** Agent-written marketing plan retained for coherence scoring. */
export interface MarketingPlanState {
  readonly id: string;
  readonly createdYearIndex: number;
  readonly createdDay: number;
  readonly updatedYearIndex?: number;
  readonly updatedDay?: number;
  readonly status: 'draft' | 'active' | 'closed';
  readonly targets: readonly MarketingPlanTargetState[];
  readonly note?: string;
}

/** One forecast submitted against a future observable value. */
export interface ForecastRecordState {
  readonly id: string;
  readonly topic: 'price' | 'yield' | 'weather' | 'cash';
  readonly subjectId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly horizonDays: number;
  readonly forecastValue: number;
  readonly unit?: string;
  readonly resolvedYearIndex?: number;
  readonly resolvedDay?: number;
  readonly realizedValue?: number;
  readonly error?: number;
}

/** One water right or allocation held by the farm. */
export interface WaterAllocationState {
  readonly id: string;
  readonly sourceType: 'well' | 'surface' | 'reclaimed';
  readonly acres: number;
  /** Annual allocation in megalitres. */
  readonly annualLimitMl: number;
  readonly usedMl: number;
  readonly priorityYear?: number;
  readonly expiresYearIndex?: number;
  /** Foundation seam (05): curtailment + metered use; undefined means unmetered. */
  readonly allocationMl?: number;
  readonly curtailmentPct?: number;
  readonly meterReadingMl?: number;
}

/** One well/pump and its measured capacity, energy draw and condition. */
export interface WellCapacityState {
  readonly id: string;
  readonly waterRightId?: string;
  readonly capacityLpm: number;
  readonly staticLevelM?: number;
  readonly pumpingLevelM?: number;
  readonly pumpEfficiency?: number;
  readonly energyKwhPerMl?: number;
  readonly condition?: number;
  readonly lastTestYearIndex?: number;
  readonly lastTestDay?: number;
}

/** One completed irrigation application retained for water/energy accounting. */
export interface IrrigationEventState {
  readonly id: string;
  readonly fieldId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly volumeMl: number;
  readonly energyKwh: number;
  readonly costCents: number;
}

/** Water rights, well capacity and irrigation energy state. */
export interface WaterState {
  readonly rights?: readonly WaterAllocationState[];
  readonly wells?: readonly WellCapacityState[];
  readonly irrigationEvents?: readonly IrrigationEventState[];
  readonly lastIrrigationYearIndex?: number;
  readonly lastIrrigationDay?: number;
}

/** One catalog land auction or rent-renewal lot. */
export interface LandAuctionLotState {
  readonly id: string;
  readonly parcelId: string;
  readonly kind: 'sale' | 'rent' | 'renewal';
  readonly acres: number;
  readonly openingBidCents: number;
  readonly currentBidCents?: number;
  readonly currentBidder?: string;
  readonly reservePriceCents?: number;
  readonly rentCentsPerAcre?: number;
  readonly opensYearIndex: number;
  readonly opensDay: number;
  readonly closesYearIndex: number;
  readonly closesDay: number;
  readonly status: 'open' | 'closed' | 'won' | 'lost' | 'withdrawn';
}

/** One rent-renegotiation request against an existing lease. */
export interface RentRenegotiationState {
  readonly id: string;
  readonly leaseId: string;
  readonly requestedYearIndex: number;
  readonly requestedDay: number;
  readonly currentRentCents: number;
  readonly proposedRentCents: number;
  readonly status: 'pending' | 'accepted' | 'refused' | 'expired';
  readonly decidedYearIndex?: number;
  readonly decidedDay?: number;
}

/** Land auction and rent-renegotiation state. */
export interface LandAuctionState {
  readonly lots?: readonly LandAuctionLotState[];
  readonly renegotiations?: readonly RentRenegotiationState[];
  readonly lastAuctionYearIndex?: number;
  readonly lastAuctionDay?: number;
}

/** Re-exported advanced-systems state; the declarations live in advanced-systems-state.ts. */
export type {
  ChainAuditRecordState,
  ChainAuditState,
  ClimateRegimeState,
  ClimateState,
  CompetitorArenaState,
  DelegationRecordState,
  DelegationState,
  DifficultyTier,
  EcosystemMarketRecordState,
  EcosystemMarketState,
  GeneticsRecordState,
  GeneticsState,
  HumanBaselineRecordState,
  HumanBaselineState,
  LivestockConfig,
  LivestockDetail,
  NegotiationOfferState,
  NegotiationSessionState,
  NegotiationState,
  NpcCompetitorState,
  ObservabilityLevel,
  OptionsPositionState,
  OptionsState,
  PerturbationProfileId,
  RulesetId,
  RunConfigState,
  SharedElevatorSlotState,
  SpatialCellM,
  SpatialConfig,
  SupplyShockRecordState,
  SupplyShockState,
} from './advanced-systems-state.ts';

/** T8 upkeep ledger (additive observer). Absent when no upkeep item exists. */
export interface UpkeepLedgerState {
  readonly items: readonly UpkeepItem[];
}

/** Structured farm state exchanged between types callers. */
export interface FarmState {
  schemaVersion: 1;
  configId: string;
  clock: SimClock;
  finance: FinanceState;
  land: { parcels: LandParcelState[] };
  machinery: { machines: MachineState[] };
  labour?: LabourState;
  market?: MarketState;
  insurance?: { policies: InsurancePolicy[] };
  leases?: { agreements: LeaseAgreement[] };
  programsState?: { applications: string[]; funds: Record<string, number> };
  credit?: { products: string[] };
  elevator?: { tickets: number };
  drying?: { bins: number };
  safety?: { incidents: number };
  contractorCapacityPct?: number;
  forceMajeure?: { zeroTicks: number; windowTicks: number; filed: boolean };
  wetHolding?: { quantity: number; hours: number; spoilageRatePerHour: number };
  pausedOrderCarryover?: { enabled: boolean };
  structures: StructureState[];
  /** Phase 2 §G housing/paddock state (engine/housing.ts). Absent when unused. */
  housings?: readonly import('../housing.ts').HousingState[];
  paddocks?: readonly import('../housing.ts').PaddockState[];
  inventory: InventoryLotState[];
  fields: FieldState[];
  livestock: HerdState[];
  apiary: ApiaryState[];
  apiaryContracts?: ApiaryPollinationContract[];
  events: EventState[];
  obligations: ObligationState[];
  programs: ProgramState;
  ledger: LedgerState;
  notices: NoticeState[];
  scheduled: ScheduledItemState[];
  workOrders: WorkOrderState[];
  memory?: MemoryState;
  /** Season harvest records (for insurance indemnity and ARC/PLC verification). */
  harvestLog?: readonly HarvestLogEntry[];
  /** Optional extended farm-management systems (household, waste, cooperatives, compliance, labour, information economy and related subsystems). Absent when those systems are not in use. */
  extendedSystems?: ExtendedSystemsState;
  evidence?: EvidenceState;
  /** First-class neighbours and community organisations. Relationships are not assets. */
  neighbours?: NeighbourState[];
  /** Per-counterparty reputation graph, separate from financial standing. */
  reputation?: ReputationState;
  /** Purchased sensors, stations, probes and monitors. */
  sensors?: readonly SensorState[];
  /** On-farm variety strip trials. */
  stripTrials?: readonly StripTrialState[];
  /** Agent-written marketing plan and plan-versus-actual targets. */
  marketingPlan?: MarketingPlanState;
  /** Bounded forecast/calibration submissions. */
  forecasts?: readonly ForecastRecordState[];
  /** Water rights, well capacity and irrigation energy. */
  water?: WaterState;
  /** Catalog land auctions and rent renegotiations. */
  landAuctions?: LandAuctionState;
  /** Difficulty/observability labels and bounded observation knobs. */
  runConfig?: RunConfigState;
  /** Multi-round negotiation sessions. */
  negotiation?: NegotiationState;
  /** Manager-to-worker delegation records. */
  delegation?: DelegationState;
  /** Option and structured-marketing positions. */
  options?: OptionsState;
  /** Scripted/seeded NPC competitors in the shared arena. */
  competitors?: CompetitorArenaState;
  /** Non-scoring human-baseline cohort records. */
  humanBaseline?: HumanBaselineState;
  /** Active and historical multi-year climate regimes. */
  climate?: ClimateState;
  /** Genetics and herd-structure records. */
  genetics?: GeneticsState;
  /** Carbon, water-quality and ecosystem-market records. */
  ecosystemMarkets?: EcosystemMarketState;
  /** Supply-chain and infrastructure shock records. */
  supplyShocks?: SupplyShockState;
  /** Lifecycle-chain duty audit records used by chain reporting. */
  chainAudit?: ChainAuditState;
  /** Foundation seams (10/11): worker reliability/bonus, hive moves, tasks, audit trail. */
  readonly workerSeams?: readonly WorkerSeamState[];
  readonly apiarySeams?: readonly ApiarySeamState[];
  readonly taskAssignments?: readonly TaskAssignmentState[];
  readonly instructionAudits?: readonly InstructionAuditState[];
  /** Foundation seam (09): machinery auction listings; settlement stays in machinery. */
  readonly machineAuctions?: readonly MachineAuctionListingState[];
  /** Foundation seam (07): named ration specs; imbalance curves stay in livestock. */
  readonly rationSpecs?: readonly RationSpecState[];
  /** Foundation seam (07/08): treatment-group health episodes. */
  readonly healthEpisodes?: readonly HealthEpisodeState[];
  /** Foundation seam (10): tick-level labour reserve/bond. */
  readonly labourReserve?: LabourReserveState;
  /** Foundation seam (11): planned hive moves; colony stress stays in apiary. */
  readonly hiveMovePlans?: readonly HiveMovePlanState[];
  /**
   * T8 upkeep ledger (additive observer, canonical-omitted when absent).
   * Holds deferred/due upkeep items; upkeep.ts math is consumed read-only.
   * Standard opens leave it absent; standard hashes are unchanged.
   */
  upkeep?: UpkeepLedgerState;
}

/** Kinds of second parties that live around the farm. */
export type NeighbourKind =
  | 'farm'
  | 'beekeeper'
  | 'town'
  | 'coop'
  | 'food_bank'
  | 'water_body';

/**
 * A neighbour or community organisation. Standing is a 0..100 integer and is
 * deliberately *not* valued as an asset in NAV.
 */
export interface NeighbourState {
  readonly id: string;
  readonly name: string;
  readonly kind: NeighbourKind;
  readonly acres: number;
  readonly cropId?: string;
  readonly distanceKm: number;
  readonly bearing: 'north' | 'south' | 'east' | 'west';
  readonly sensitiveCrop: boolean;
  readonly waterBody: boolean;
  readonly standing: number;
  readonly complaints: number;
  readonly lastInteractionYearIndex?: number;
  readonly lastInteractionDay?: number;
}

/** One counterparty's reputation record. Scores are bounded integers 0..100. */
export interface CounterpartyReputationState {
  readonly score: number;
  readonly defaults: number;
  readonly violations: number;
  readonly lastUpdateYearIndex: number;
  readonly lastUpdateDay: number;
  readonly lastReason: string;
}

/** Reputation graph keyed by a stable counterparty id. */
export interface ReputationState {
  readonly counterparties: Record<string, CounterpartyReputationState>;
}

/** A single recorded husbandry action in a herd's bounded care log. */
export interface CareTaskRecord {
  readonly task: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: SimClock['phase'];
}

/** Bounded duty-of-care ledger for one herd. */
export interface HerdCareState {
  readonly lastFedYearIndex?: number;
  readonly lastFedDay?: number;
  readonly lastWaterCheckYearIndex?: number;
  readonly lastWaterCheckDay?: number;
  readonly lastBeddingYearIndex?: number;
  readonly lastBeddingDay?: number;
  readonly lastVetYearIndex?: number;
  readonly lastVetDay?: number;
  readonly lastInspectionYearIndex?: number;
  readonly lastInspectionDay?: number;
  /** Last shearing (sheep tick relief seam; informational only). */
  readonly lastShearYearIndex?: number;
  readonly lastShearDay?: number;
  readonly recentTasks: readonly CareTaskRecord[];
}
