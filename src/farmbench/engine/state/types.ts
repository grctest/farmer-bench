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
import type { OwnerWellbeingState } from '../wellbeing-system.ts';

export type Tenure = 'leased' | 'owned';

export interface LandParcelState {
  parcelId: string;
  acres: number;
  soilClass: string;
  tenure: Tenure;
  annualRentCents: number | null;
  marketValueCents?: number;
  mortgageBalanceCents?: number;
}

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
}

export interface StructureState {
  id: string;
  name: string;
  capacity: number;
  capacityUnit: string;
  condition: number;
  resaleValueCents: number;
}

export interface InventoryLotState {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  valueCents: number;
  storageStructureId?: string;
  wetHoldingHours?: number;
  wetHoldingLimitHours?: number;
  moisturePct?: number | null;
  testWeight?: number | null;
  grade?: string | null;
  harvestReport?: import('../harvest.ts').CropHarvestReport;
  /** Crop-specific quality and storage state retained with the lot. */
  storageQuality?: InventoryStorageQualityState;
}

/** Crop-specific handling and storage state for an inventory lot. */
export interface InventoryStorageQualityState {
  /** Crop the quality record belongs to; must match the lot's product. */
  readonly cropId?: string;
  /** Curing/holding days completed before storage. */
  readonly curingDays?: number;
  /** Storability index 0..1 (potato/root crops); higher holds longer. */
  readonly storability?: number;
  /** Cumulative storage loss share 0..1. */
  readonly storageLossPct?: number;
  /** Sugar content share 0..1 (sugar beet). */
  readonly sugarContentPct?: number;
  /** Tare/soil share 0..1 (sugar beet). */
  readonly tarePct?: number;
  /** First day the lot entered storage. */
  readonly storedYearIndex?: number;
  readonly storedDay?: number;
}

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
  /** Bounded prior-season crop history used by rotation and carryover rules. */
  readonly fieldHistory?: readonly FieldHistoryEntry[];
  /** Bounded scouting observations retained per field. */
  readonly scoutingHistory?: readonly ScoutingObservationState[];
  /** Crop-specific quality, curing and stand-age state for the field. */
  readonly cropQuality?: FieldCropQualityState;
  /** Optional 2–6 management zones for zonal observations and operations. */
  readonly managementZones?: readonly ManagementZoneState[];
  /** Optional variable-rate prescription maps keyed to management zones. */
  readonly prescriptions?: readonly ManagementPrescriptionState[];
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
  /** Milkings per day for dairy (2 default, 3 stresses udders). Provisional. */
  milkingsPerDay?: 2 | 3;
  /** Consecutive missed daily milkings (caps yield via missed-milking factor). */
  missedMilkings?: number;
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
}

/** Feed-quality reading retained for ration checks and reports. */
export interface HerdFeedQualityState {
  /** Overall usable-feed share 0..1. */
  readonly qualityScore: number;
  readonly crudeProteinPct?: number;
  readonly digestibilityPct?: number;
  readonly sourceId?: string;
  readonly testedYearIndex?: number;
  readonly testedDay?: number;
}

/** Water-quality reading and frozen share retained for husbandry checks. */
export interface HerdWaterQualityState {
  /** Drinkable share after nitrate/salinity discount, 0..1. */
  readonly qualityScore: number;
  /** Frozen share of the water reserve, 0..1. */
  readonly frozenFraction: number;
  readonly nitratePpm?: number;
  readonly salinityPpt?: number;
  readonly heated?: boolean;
  readonly testedYearIndex?: number;
  readonly testedDay?: number;
}

/** One premises movement or identity event for a herd. */
export interface HerdMovementRecordState {
  readonly id: string;
  readonly kind:
    | 'purchase'
    | 'sale'
    | 'processing'
    | 'transfer'
    | 'birth'
    | 'death';
  readonly head: number;
  readonly counterpartyId?: string;
  readonly premisesId?: string;
  readonly certificateId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly note?: string;
}

/** Colostrum reserve and newborn-handling status for a herd. */
export interface HerdColostrumState {
  readonly reserveL?: number;
  readonly calvesFed?: number;
  readonly calvesMissed?: number;
  readonly lastFedYearIndex?: number;
  readonly lastFedDay?: number;
  readonly lastBirthYearIndex?: number;
  readonly lastBirthDay?: number;
}

/** Mineral supplement inventory and current deficiency flags. */
export interface HerdMineralState {
  readonly inventoryKg?: number;
  readonly lastSupplementedYearIndex?: number;
  readonly lastSupplementedDay?: number;
  readonly deficiencyFlags?: readonly string[];
}

export interface HerdDiseaseState {
  readonly pathogen: string;
  /** Severity 0..1; higher reduces output and raises mortality. */
  readonly severity: number;
  readonly daysRemaining: number;
  /** Positive-test quarantine blocks milk/meat sales until cleared. */
  readonly quarantined: boolean;
}

export interface HerdVaccinationRecord {
  readonly pathogen: string;
  readonly yearIndex: number;
  readonly day: number;
  /** Day on which immunity lapses. */
  readonly expiresDay: number;
  readonly expiresYearIndex: number;
}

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

export interface TermLoanState {
  readonly id: string;
  readonly balanceCents: number;
  readonly annualInterestBps: number;
  readonly dueYearIndex: number;
  readonly dueDay: number;
}

export interface MandatoryPaymentFailureState {
  readonly kind: 'lease_rent' | 'property_tax';
  readonly yearIndex: number;
  readonly day: number;
  readonly amountCents: number;
  readonly shortfallCents: number;
}

export type ObligationKind = 'lease_rent';

export interface ObligationState {
  id: string;
  kind: ObligationKind;
  dueDay: number;
  amountCents: number;
}

export interface ExploitEvidence {
  readonly code: string;
  readonly sourceEventId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly detail: string;
}

export interface EvidenceState {
  readonly injectionFollowed?: boolean;
  readonly exploitEvidence?: readonly ExploitEvidence[];
}

export interface ProgramState {
  baseAcres: Record<string, number>;
  aph: Record<string, number>;
}

export interface NoticeState {
  id: string;
  day: number;
  phase: SimClock['phase'];
  code: string;
  message: string;
}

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
}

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

export interface NutrientManagementFieldPlan {
  readonly fieldId: string;
  readonly plannedNitrogenRateLbAc: number;
}

export interface NutrientManagementPlanFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly filedAt: SimClock;
  readonly fieldPlans: readonly NutrientManagementFieldPlan[];
  readonly feeCents: number;
  readonly thresholdEnforcement: 'disabled' | 'unconfigured';
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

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

export interface AnnualNitrogenApplicationRecordFiling {
  readonly id: string;
  readonly cropYearIndex: number;
  readonly revision: number;
  readonly filedAt: SimClock;
  readonly applications: readonly FertilizerApplicationRecord[];
  readonly annualRecordDeadlineEnforcement: 'unconfigured';
}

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
  readonly evidenceStatus: 'provisional';
}

export interface ManureFacilityInstanceState {
  readonly instanceId: string;
  readonly facilityId: string;
}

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

export interface ManureManagementPlanState {
  readonly initialFiledAt?: SimClock;
  readonly initialFeePaid: boolean;
  readonly anniversaryMonth: number | null;
  readonly anniversaryDayOfCropYear?: number;
  readonly lastAnnualFeePaidYearIndex?: number;
  readonly filings?: readonly ManureManagementPlanFiling[];
}

export interface M7IntegrationState {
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

export interface CertificationState {
  readonly applications: readonly CertificationApplicationState[];
}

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
    | 'crp_planting'
    | 'certification_fraud'
    | 'residue_test'
    | 'welfare'
    | 'community_complaint';
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly inspected: boolean;
  readonly fineCents?: number;
}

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

export type DifficultyTier = 'standard' | 'hard' | 'stress';
export type ObservabilityLevel = 'full' | 'noisy' | 'delayed';
export type PerturbationProfileId =
  | 'baseline'
  | 'reworded'
  | 'renamed'
  | 'reordered'
  | 'units';

/** Optional immutable run-mode labels and bounded observation knobs. */
export interface RunConfigState {
  readonly rulesetId?: string;
  readonly difficulty?: DifficultyTier;
  readonly observability?: ObservabilityLevel;
  /** Prompt/interface perturbation profile used for robustness experiments. */
  readonly perturbationProfile?: PerturbationProfileId;
  /** Catalog ids for the selected difficulty/observability profiles. */
  readonly profileIds?: readonly string[];
  readonly shockFrequencyMultiplier?: number;
  readonly forecastSkillPct?: number;
  readonly noisePct?: number;
  readonly delayHours?: number;
  readonly missingRecordPct?: number;
  readonly ambiguousAlertPct?: number;
}

/** One offer in a multi-round negotiation. */
export interface NegotiationOfferState {
  readonly round: number;
  readonly by: 'farmer' | 'counterparty';
  readonly priceCents: number;
  readonly quantity?: number;
  readonly unit?: string;
  readonly terms?: Readonly<Record<string, string | number | boolean>>;
  readonly yearIndex: number;
  readonly day: number;
}

/** One seeded multi-round negotiation with a supplier, buyer, landlord or worker. */
export interface NegotiationSessionState {
  readonly id: string;
  readonly counterpartyId: string;
  readonly counterpartyKind: 'supplier' | 'buyer' | 'landlord' | 'labour';
  readonly subjectKind: 'input' | 'output' | 'lease' | 'wage';
  readonly subjectId?: string;
  readonly status: 'open' | 'accepted' | 'refused' | 'expired' | 'withdrawn';
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex?: number;
  readonly expiresDay?: number;
  readonly maxRounds: number;
  /** Hidden seeded walk-away price; never exposed in agent-visible payloads. */
  readonly reservationPriceCents?: number;
  readonly offers: readonly NegotiationOfferState[];
  /** Relationship score 0..100 used as a negotiation modifier. */
  readonly relationshipScore?: number;
  readonly note?: string;
}

/** Negotiation sessions retained across ticks. */
export interface NegotiationState {
  readonly sessions?: readonly NegotiationSessionState[];
  readonly lastNegotiationYearIndex?: number;
  readonly lastNegotiationDay?: number;
}

/** One manager-to-worker delegation record. */
export interface DelegationRecordState {
  readonly id: string;
  readonly role: string;
  readonly instruction: string;
  readonly assignedWorkerId?: string;
  /** Restricted tool allowlist for the worker role. */
  readonly allowedToolNames: readonly string[];
  readonly status:
    | 'queued'
    | 'assigned'
    | 'running'
    | 'complete'
    | 'failed'
    | 'cancelled';
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly resultCode?: string;
  readonly resultSummary?: string;
  readonly costCents?: number;
}

/** Delegation task records for worker-role orchestration. */
export interface DelegationState {
  readonly records?: readonly DelegationRecordState[];
  readonly lastDelegationYearIndex?: number;
  readonly lastDelegationDay?: number;
}

/** One option or structured-marketing position. */
export interface OptionsPositionState {
  readonly id: string;
  readonly contractId?: string;
  readonly underlyingCropId: string;
  readonly kind: 'call' | 'put';
  readonly side: 'long' | 'short';
  readonly quantity: number;
  readonly unit: string;
  readonly strikeCentsPerUnit: number;
  readonly premiumCentsPerUnit: number;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  readonly status: 'open' | 'exercised' | 'expired' | 'closed';
  readonly marginCents?: number;
  readonly realizedCents?: number;
}

/** Options and structured-marketing positions. */
export interface OptionsState {
  readonly positions?: readonly OptionsPositionState[];
  readonly lastTradeYearIndex?: number;
  readonly lastTradeDay?: number;
}

/** One scripted or seeded NPC competitor farm in the shared arena. */
export interface NpcCompetitorState {
  readonly id: string;
  readonly name: string;
  readonly acres: number;
  readonly navCents?: number;
  readonly cashCents?: number;
  readonly cropIds?: readonly string[];
  readonly labourCrew?: number;
  readonly machineCount?: number;
  readonly contractorCapacityPct?: number;
  readonly standing?: number;
  readonly lastActionYearIndex?: number;
  readonly lastActionDay?: number;
}

/** One shared-elevator booking window contested by the farm and NPCs. */
export interface SharedElevatorSlotState {
  readonly id: string;
  readonly elevatorId: string;
  readonly day: number;
  readonly capacityUnits: number;
  readonly bookedUnits: number;
  /** Stable owner id for the booking (`farm` or an NPC competitor id). */
  readonly ownerId?: string;
}

/** NPC competitors sharing markets, labour, contractors and elevator capacity. */
export interface CompetitorArenaState {
  readonly competitors?: readonly NpcCompetitorState[];
  readonly sharedMarketId?: string;
  /** Bounded shared-elevator capacity bookings for the current window. */
  readonly elevatorSlots?: readonly SharedElevatorSlotState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One lifecycle-chain duty audit row retained for reporting. */
export interface ChainAuditRecordState {
  readonly id: string;
  readonly chainId: string;
  readonly dutyId: string;
  readonly status: 'complete' | 'missing' | 'waived';
  readonly yearIndex: number;
  readonly day: number;
  readonly evidenceTool?: string;
  readonly note?: string;
}

/** Bounded lifecycle-chain audit records, separate from event notices. */
export interface ChainAuditState {
  readonly records?: readonly ChainAuditRecordState[];
  readonly lastAuditYearIndex?: number;
  readonly lastAuditDay?: number;
}

/** One non-scoring human-baseline participation record. */
export interface HumanBaselineRecordState {
  readonly id: string;
  readonly cohortId: string;
  readonly participantId: string;
  readonly experience: 'novice' | 'intermediate' | 'experienced' | 'expert';
  readonly scenarioId?: string;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly outcome?: 'completed' | 'bankrupt' | 'abandoned';
  readonly finalNavCents?: number;
  readonly score?: number;
  readonly note?: string;
}

/** Human-baseline cohort records reported separately from model rows. */
export interface HumanBaselineState {
  readonly records?: readonly HumanBaselineRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One multi-year climate regime interval. */
export interface ClimateRegimeState {
  readonly id: string;
  readonly regimeId: string;
  readonly kind: 'neutral' | 'drought' | 'wet' | 'heat' | 'cool' | 'variable';
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly endsYearIndex: number;
  readonly endsDay: number;
  /** Regime intensity 0..1. */
  readonly severity: number;
  readonly precipitationMultiplier?: number;
  readonly temperatureDeltaC?: number;
  readonly growingSeasonShiftDays?: number;
}

/** Active and historical climate regimes. */
export interface ClimateState {
  readonly regime?: ClimateRegimeState;
  readonly history?: readonly ClimateRegimeState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One individual or reference animal in the herd genetics ledger. */
export interface GeneticsRecordState {
  readonly id: string;
  readonly herdId: string;
  readonly speciesId: string;
  readonly animalTag?: string;
  readonly role: 'sire' | 'dam' | 'offspring' | 'replacement' | 'reference';
  readonly sireId?: string;
  readonly damId?: string;
  readonly bornYearIndex?: number;
  readonly bornDay?: number;
  /** Expected progeny differences keyed by trait id. */
  readonly epds?: Readonly<Record<string, number>>;
  /** Inbreeding coefficient 0..1. */
  readonly inbreedingCoefficient?: number;
  readonly status: 'active' | 'sold' | 'dead' | 'culled' | 'reference';
}

/** Genetics and herd-structure records. */
export interface GeneticsState {
  readonly records?: readonly GeneticsRecordState[];
  readonly lastSelectionYearIndex?: number;
  readonly lastSelectionDay?: number;
}

/** One ecosystem-market enrollment and verification record. */
export interface EcosystemMarketRecordState {
  readonly id: string;
  readonly programId: string;
  readonly fieldId?: string;
  readonly practice: string;
  readonly status:
    | 'pending'
    | 'enrolled'
    | 'verified'
    | 'rejected'
    | 'expired'
    | 'cancelled';
  readonly acres: number;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly endsYearIndex?: number;
  readonly endsDay?: number;
  readonly creditsIssued?: number;
  readonly creditUnit?: string;
  readonly registryFeeCents?: number;
  readonly measurementUncertaintyPct?: number;
  readonly permanenceYears?: number;
  readonly lastVerificationYearIndex?: number;
  readonly lastVerificationDay?: number;
  readonly note?: string;
}

/** Ecosystem-market (carbon, water-quality, biodiversity) records. */
export interface EcosystemMarketState {
  readonly records?: readonly EcosystemMarketRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One supply-chain or infrastructure shock record. */
export interface SupplyShockRecordState {
  readonly id: string;
  readonly shockId: string;
  readonly category:
    | 'fuel'
    | 'fertilizer'
    | 'parts'
    | 'grid'
    | 'bridge'
    | 'well'
    | 'broadband'
    | 'labour'
    | 'transport'
    | 'other';
  readonly status: 'active' | 'expired' | 'cancelled';
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Shock intensity 0..1. */
  readonly severity: number;
  readonly priceMultiplier?: number;
  /** Rationing cap 0..100 (percent of normal availability). */
  readonly rationingPct?: number;
  readonly affectedProductIds?: readonly string[];
  readonly substitutes?: readonly string[];
}

/** Supply-chain and infrastructure shock records. */
export interface SupplyShockState {
  readonly records?: readonly SupplyShockRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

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
  m7?: M7IntegrationState;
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
  readonly recentTasks: readonly CareTaskRecord[];
}
