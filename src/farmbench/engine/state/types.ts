/** Declares the aggregate farm-state data model shared across engine systems. */
import type { ApiaryPollinationContract, ApiaryState } from '../bees.ts';
import type { SimClock } from '../clock.ts';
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
  readonly wellbeing?: { readonly fatigue: number; readonly stress: number };
  readonly waste?: {
    readonly lastCollectionDay?: number;
    readonly lastCollectionYearIndex?: number;
    readonly spills?: readonly WasteSpillRecordState[];
  };
  readonly ancillary?: { readonly incomeCents: number };
  readonly infoNetwork?: { readonly rumours: number };
  readonly coop?: { readonly equityCents: number };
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
