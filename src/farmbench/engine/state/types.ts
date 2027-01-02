/**
 * Compatibility hub for the aggregate farm-state data model: domain shapes live in
 * their owning modules and are re-exported here. Add new shapes to the owning module,
 * never here; prefer an optional ExtendedFarmSystems entry over a required FarmCore field.
 */

import type { ApiaryPollinationContract, ApiaryState } from '../bees.ts';
import type { SimClock } from '../clock.ts';
import type { InfoEconomyExtension } from '../info-state.ts';
import type { InsurancePolicy } from '../insurance-engine.ts';
import type { LabourState } from '../labor.ts';
import type { LeaseAgreement } from '../lease-engine.ts';
import type { LedgerState } from '../ledger.ts';
import type { MarketAdviceExtension } from '../market-advice.ts';

import type { MarketState } from '../markets.ts';
import type { MemoryState } from '../memory.ts';
import type { WorkOrderState } from '../scheduler/work-orders.ts';
import type { UpkeepItem } from '../upkeep.ts';
import type { OwnerWellbeingState } from '../wellbeing-system.ts';
import type {
  AutomationState,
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

export { AUTOMATION_RULE_KINDS } from './advanced-systems-state.ts';

import type {
  FoodBankIntakeState,
  NeighbourNotificationState,
  NeighbourState,
  ReputationState,
} from './community-state.ts';
import type {
  CertificationState,
  ComplianceViolation,
  WasteSpillRecordState,
} from './compliance-state.ts';
import type { FieldState } from './field-state.ts';
import type { FinanceState, ObligationState } from './finance-state.ts';
import type {
  ApiarySeamState,
  DiseaseControlZoneState,
  HealthEpisodeState,
  HiveMovePlanState,
  InstructionAuditState,
  LabourReserveState,
  MachineAuctionListingState,
  RationSpecState,
  TaskAssignmentState,
  WorkerSeamState,
} from './foundation-seams.ts';
/** Named tenure variant used across types. */
import type { HerdState } from './herd-state.ts';
import type { LandAuctionState } from './land-auction-state.ts';
import type { LandParcelState, MachineState } from './land-state.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  ManureApplicationRecord,
  ManureFacilityInstanceState,
  ManureManagementPlanState,
  NutrientManagementPlanFiling,
} from './manure-state.ts';
import type {
  CommunityEquipmentLoan,
  EventState,
  EvidenceState,
  NoticeState,
  ProgramState,
  ScheduledItemState,
} from './record-state.ts';
import type {
  ForecastRecordState,
  HarvestLogEntry,
  MarketingPlanState,
  SensorState,
  StripTrialState,
} from './sensing-state.ts';
import type { InventoryLotState, StructureState } from './storage-state.ts';
import type { WaterState } from './water-state.ts';

export type {
  CounterpartyReputationState,
  DonationRecord,
  FoodBankIntakeState,
  NeighbourKind,
  NeighbourNotificationState,
  NeighbourState,
  ReputationEvent,
  ReputationState,
  ViolationHitMark,
} from './community-state.ts';
export {
  FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
  FOOD_BANK_INTAKE_PHASES,
  FOOD_BANK_RECEIPT_WINDOW,
  NEIGHBOUR_NOTIFICATION_WINDOW_DAYS,
} from './community-state.ts';
export type {
  CertificationApplicationState,
  CertificationRecord,
  CertificationState,
  ComplianceViolation,
  WasteSpillRecordState,
} from './compliance-state.ts';
export type {
  AmendmentRecord,
  CoverGrazingRecord,
  FieldCropQualityState,
  FieldHistoryEntry,
  FieldState,
  IntercropState,
  ManagementPrescriptionState,
  ManagementZoneState,
  PerennialBlockState,
  PerennialYieldRecord,
  ScoutingObservationState,
  TillageHistoryEntry,
  WildlifeControlRecord,
  WildlifeFieldState,
  WildlifeObservationRecord,
} from './field-state.ts';
export type {
  FinanceState,
  MandatoryPaymentFailureState,
  ObligationKind,
  ObligationState,
  TermLoanState,
} from './finance-state.ts';
export type {
  CareTaskRecord,
  HerdCareState,
  HerdColostrumState,
  HerdDiseaseState,
  HerdFeedQualityState,
  HerdMineralState,
  HerdMovementRecordState,
  HerdVaccinationRecord,
  HerdWaterQualityState,
} from './herd-care-state.ts';
export type {
  AdvancedReproductionState,
  EmbryoTransferRecord,
  HealthTaskRecord,
  HerdAuctionOutcome,
  HerdPredationState,
  HerdState,
  PoultryBatchState,
  PoultryCycleState,
  PredationEventState,
  PredatorControlState,
  SpeciesDetailState,
  SyncProtocolRecord,
} from './herd-state.ts';
export type {
  LandAuctionLotState,
  LandAuctionState,
  RentRenegotiationState,
} from './land-auction-state.ts';
/**
 * Owned state modules. types.ts is the compatibility hub: every symbol that
 * used to live here is re-exported below, so importers keep working while
 * ownership moves to the module that actually maintains the shape.
 * The mid-file imports this replaces now sit at the top of each module.
 */
export type { LandParcelState, MachineState, Tenure } from './land-state.ts';
export type {
  AnnualNitrogenApplicationRecordFiling,
  FertilizerApplicationRecord,
  ManureApplicationRecord,
  ManureFacilityInstanceState,
  ManureManagementPlanFiling,
  ManureManagementPlanState,
  NutrientManagementFieldPlan,
  NutrientManagementPlanFiling,
} from './manure-state.ts';
export type {
  CommunityEquipmentLoan,
  EventState,
  EvidenceState,
  ExploitEvidence,
  NoticeState,
  ProgramState,
  ScheduledItemState,
} from './record-state.ts';
export type {
  ForecastRecordState,
  HarvestLogEntry,
  MarketingPlanState,
  MarketingPlanTargetState,
  SensorState,
  StripTrialState,
} from './sensing-state.ts';
export type {
  InventoryLotState,
  InventoryStorageQualityState,
  StagedExposureState,
  StructureState,
} from './storage-state.ts';
export type {
  IrrigationEventState,
  WaterAllocationState,
  WaterState,
  WellCapacityState,
} from './water-state.ts';

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry#Disposal compounding and pen recovery actions]]
/** Optional farm-management systems integrated after the core simulation. */
export interface ExtendedSystemsState {
  /**
   * Farm-level reportable-disease zones (HPAI control radius, ASF standstill).
   * Kept off the herd record so a depopulation cannot lift the zone.
   */
  readonly diseaseControlZones?: readonly DiseaseControlZoneState[];
  readonly wellbeing?: OwnerWellbeingState & {
    /** Owner hours accumulated today before the Night advance. */
    readonly workedHoursToday?: number;
    /**
     * Owner hours a capital build could not fit inside today's 24-hour cap.
     * Purpose: deferred work is a real debt, not a silent gift; the next Night
     * charge works it off exactly once. Owner: wellbeing; Sync: written by the
     * build tools, cleared by `advanceOwnerWellbeingTick`.
     */
    readonly deferredOwnerHours?: number;
  };
  readonly waste?: {
    readonly lastCollectionDay?: number;
    readonly lastCollectionYearIndex?: number;
    readonly spills?: readonly WasteSpillRecordState[];
  };
  readonly ancillary?: {
    readonly incomeCents: number;
    readonly capYearIndex?: number;
    readonly capDay?: number;
    readonly capPhase?: string;
    readonly recordedThisPhaseCents?: number;
  };
  readonly infoNetwork?: InfoEconomyExtension &
    MarketAdviceExtension & {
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
    /** Cumulative conforming bushels delivered on the co-op channel. */
    readonly deliveredBushels?: number;
    /** Delivered bushels whose patronage has already been posted. */
    readonly patronizedBushels?: number;
    /** Crop-year/day of the last departure, used for the published rejoin cooldown. */
    readonly leftYearIndex?: number;
    readonly leftDay?: number;
    /** Crop year whose failure write-down was applied, so it cannot repeat. */
    readonly failedYearIndex?: number;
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
  /** Open and closed equipment loans shared with neighbours. */
  readonly communityEquipmentLoans?: readonly CommunityEquipmentLoan[];
  /** Pre-spray advance notices recorded for neighbours. */
  readonly neighbourNotifications?: readonly NeighbourNotificationState[];
  /**
   * Daily neighbour input supply drawn through `trade_with_neighbour` buys.
   * Purpose: bounds the local input market to a neighbour-acreage-derived
   * ceiling so repeated calls cannot act as an unlimited supplier.
   */
  readonly neighbourSupply?: {
    readonly yearIndex: number;
    readonly day: number;
    readonly usedByNeighbour: Readonly<Record<string, number>>;
    readonly soldByNeighbour?: Readonly<Record<string, number>>;
  };
  /** Food-bank donation receipts, daily intake and standing NAV neutralizer. */
  readonly foodBank?: FoodBankIntakeState;
  readonly labourManagement?: {
    readonly workers: number;
    /** Average worker satisfaction in [0, 1]. Provisional. */
    readonly satisfaction?: number;
    /** Retention offer sized from the accrued wage bill. Provisional. */
    readonly retentionOfferCents?: number;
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
    /** Residue-fine keys (product:lot:year) already settled, so a retry cannot re-fine. */
    readonly residueFinePosted?: Readonly<Record<string, true>>;
    /** Direct/CSA/food-hub units sold for the tracked day, keyed channel:crop. */
    readonly directSales?: Readonly<Record<string, number>>;
    readonly directSalesDay?: number;
    readonly directSalesYearIndex?: number;
    /** Honey pounds cleared through buyer channels this crop year, keyed yearIndex. */
    readonly honeyClearedLb?: Readonly<Record<string, number>>;
    /** Co-op settlement ticket ids already settled, so a replay is refused. */
    readonly coopTickets?: readonly string[];
  };
  readonly certifications?: CertificationState;
  readonly storageLogistics?: { readonly bins: number };
  readonly inputMarket?: {
    readonly stock: number;
    readonly reputation: number;
    /** Per-category supplier stock after orders deplete the listed shelf. */
    readonly stockByCategory?: Readonly<Record<string, number>>;
    /** Monotonic attempt counter so a strike/day key never poisons retries. */
    readonly orderSequence?: number;
    /** Replay records for `order_input` idempotency keys. */
    readonly idempotencyKeys?: Readonly<
      Record<
        string,
        {
          readonly id?: string;
          readonly orderId: string;
          readonly productId: string;
          readonly quantity: number;
          readonly costCents: number;
          readonly depositCents: number;
          readonly dueYearIndex: number;
          readonly dueDay: number;
        }
      >
    >;
  };
  readonly elevatorGrading?: { readonly tickets: number };
  readonly transactionFriction?: { readonly enabled: boolean };
  readonly autoResume?: { readonly enabled: boolean };
  readonly dryingBin?: { readonly bins: number };
  /**
   * Variety-ranking decision persisted when a planting is created, keyed by
   * `${yearIndex}:${fieldId}` so one season's field choice is visible on the
   * next read instead of living only in the agent's head.
   */
  readonly varietyRankingDecisions?: Readonly<
    Record<string, VarietyRankingDecisionState>
  >;
}

/** Persisted variety decision for one field-year planting. */
export interface VarietyRankingDecisionState {
  readonly yearIndex: number;
  readonly day: number;
  readonly fieldId: string;
  readonly cropId: string;
  readonly varietyId: string | null;
  readonly expectedYieldFactor: number | null;
  readonly source: 'planting';
}

/** Re-exported advanced-systems state; the declarations live in advanced-systems-state.ts. */
export type {
  AutomationRuleKind,
  AutomationRuleState,
  AutomationState,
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

// @lat: [[state-model#State model#Core and extensions]]
/** Required farm core: always present, fully read-only.
 *
 * Purpose: the state every system may read without existence checks.
 * Owner: engine/state/types.ts. Sync: adding a required subsystem here is
 * a breaking change — prefer an optional ExtendedFarmSystems entry.
 */
export interface FarmCore {
  readonly schemaVersion: 1;
  readonly configId: string;
  readonly clock: SimClock;
  readonly finance: FinanceState;
  readonly land: { readonly parcels: readonly LandParcelState[] };
  readonly machinery: {
    readonly machines: readonly MachineState[];
    /** Persisted operator tiers cleared for purchase/lease; T1 needs no stamp. */
    readonly operatorQualifiedTiers?: readonly string[];
  };
  readonly structures: readonly StructureState[];
  readonly inventory: readonly InventoryLotState[];
  readonly fields: readonly FieldState[];
  readonly livestock: readonly HerdState[];
  readonly apiary: readonly ApiaryState[];
  readonly events: readonly EventState[];
  readonly obligations: readonly ObligationState[];
  readonly programs: ProgramState;
  readonly ledger: LedgerState;
  readonly notices: readonly NoticeState[];
  readonly scheduled: readonly ScheduledItemState[];
  readonly workOrders: readonly WorkOrderState[];
  /** Last allocated work-order ID sequence, retained when a rejected proposal is removed. */
  readonly workOrderIdSequence?: number;
  /** Last allocated beneficial-release ID sequence, retained after record pruning. */
  readonly beneficialReleaseSequence?: number;
  /** Last allocated wildlife-control ID sequence, retained after control pruning. */
  readonly wildlifeControlSequence?: number;
  /** Last allocated wildlife-observation ID sequence, retained after observation pruning. */
  readonly wildlifeObservationSequence?: number;
}

/** Optional extended farm-management systems.
 *
 * Purpose: documents every subsystem that may be absent. Absent keys are
 * omitted from canonical JSON, which is what keeps `standard` runs
 * bit-identical with or without the extension code present.
 * Owner: engine/state/types.ts (shapes) + each subsystem's engine module.
 */
/** Persisted elevator settlement receipt; one posting per deterministic ticket id. */
export interface ElevatorSettlementRecord {
  readonly ticketId: string;
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly netCents: number;
  readonly workOrderId?: string;
  /**
   * Itemized ticket lines as computed at posting time, so the receipt board can
   * reconcile row by row instead of only printing the posted net. Optional:
   * legacy receipts predate the itemized ticket and carry only `netCents`.
   */
  readonly lines?: readonly {
    readonly label: string;
    readonly amountCents: number;
  }[];
  /** Gross before deductions, as printed on the itemized ticket. */
  readonly grossCents?: number;
  /** Sum of the deduction lines (zero or negative), as printed on the ticket. */
  readonly deductionsCents?: number;
  /** Grade the elevator applied at settlement (after mixing/inspection). */
  readonly appliedGrade?: string;
  /** Grade the lot was harvested at, before any settlement downgrade. */
  readonly harvestGrade?: string;
}

/**
 * One completed receiving delivery: the bushels that actually arrived at a
 * receiving key on a crop-year day. Purpose: a haul consumes its delivery
 * booking row, so without this record the day's band would look empty again
 * and a second same-day booking could exceed the published capacity.
 * Owner: engine/state/types.ts; written by `applyHaulWorkOrder`.
 */
export interface ReceivingDeliveryRecord {
  readonly dest: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly bushels: number;
  /** Haul work-order whose receipt minted this row (replay key). */
  readonly workOrderId: string;
  /** Elevator queue wait quoted for the haul (hours), when any. */
  readonly queueWaitHours?: number;
  /** Idle cost already posted at haul completion, in integer cents. */
  readonly queueIdleCents?: number;
}

/**
 * One derived harvest summary per field/crop-year, retained across the year boundary:
 * a persisted, bounded record without price or cash authority. Idempotent on
 * `fieldId:cropId:yearIndex`, keeping the most recent four crop years.
 */
export interface HarvestSummaryRecord {
  readonly fieldId: string;
  readonly cropId: string;
  readonly yearIndex: number;
  /** Crop-year day of the latest completion aggregated into the row. */
  readonly day: number;
  readonly acres: number;
  /** Grain-equivalent bushels; zero for lots denominated in another unit. */
  readonly bushels: number;
  /** Lot quantity as minted, in `unit` (bu, lb, bunches, tons...). */
  readonly quantity: number;
  readonly unit: string;
  readonly moisturePct: number | null;
  readonly grade: string | null;
  readonly testWeightLbPerBu?: number;
  readonly revenueCents: number;
  readonly costCents: number;
  readonly netCents: number;
  /** Completions aggregated into this row (repeat cuts, zoned passes). */
  readonly completions: number;
  /** Cumulative crusting emergence-loss share (0..1), when the stand crusted. */
  readonly crustingLossShare?: number;
  /** Settled combine-starvation loss share (percent) from the cart assignment. */
  readonly starvationLossPct?: number;
  /** Harvest-exported nutrients (kg/ha) for the year-over-year balance (F14). */
  readonly nutrientExportKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
  /** Nutrients returned to the soil pool rather than exported at harvest. */
  readonly nutrientReturnedKgHa?: {
    readonly nitrogenKgHa: number;
    readonly phosphorusKgHa: number;
    readonly potassiumKgHa: number;
  };
  /** Last completion written, so an exact replay is a no-op. */
  readonly lastOrderId: string;
}

export interface ExtendedFarmSystems {
  readonly labour?: LabourState;
  readonly market?: MarketState;
  readonly insurance?: { readonly policies: readonly InsurancePolicy[] };
  readonly leases?: { readonly agreements: readonly LeaseAgreement[] };
  readonly programsState?: {
    readonly applications: readonly string[];
    readonly funds: Readonly<Record<string, number>>;
  };
  readonly credit?: { readonly products: readonly string[] };
  readonly elevator?: {
    readonly tickets: number;
    readonly settlements?: readonly ElevatorSettlementRecord[];
    /**
     * Bushels received per destination for the current crop-year day. Absent
     * until a haul completes; bounded to the day it was written so the record
     * cannot grow without limit.
     */
    readonly receivingDeliveries?: readonly ReceivingDeliveryRecord[];
  };
  readonly drying?: { readonly bins: number };
  /** Optional persisted dryer fixed asset; absent openers use the provisional profile. */
  readonly dryer?: DryerAssetState;
  /**
   * Bounded drying batch queue written by `dry_batch` and the Night dryer
   * controller. Absent on old saves and omitted from canonical JSON until a
   * batch exists, so legacy openings keep their hash.
   */
  readonly dryingBatches?: readonly import('../drying.ts').DryingBatchState[];
  readonly safety?: { readonly incidents: number };
  readonly contractorCapacityPct?: number;
  readonly forceMajeure?: {
    readonly zeroTicks: number;
    readonly windowTicks: number;
    readonly filed: boolean;
    /** Filing day/time window the relief applies to (optional on legacy saves). */
    readonly filedYearIndex?: number;
    readonly filedDay?: number;
    readonly expiresYearIndex?: number;
    readonly expiresDay?: number;
    /** Target contract when the filing was scoped to one contract. */
    readonly contractId?: string;
  };
  readonly wetHolding?: {
    readonly quantity: number;
    readonly hours: number;
    readonly spoilageRatePerHour: number;
  };
  readonly pausedOrderCarryover?: { readonly enabled: boolean };
  /** Phase 2 §G housing/paddock state (engine/housing.ts). Absent when unused. */
  readonly housings?: readonly import('../housing.ts').HousingState[];
  readonly paddocks?: readonly import('../housing.ts').PaddockState[];
  readonly apiaryContracts?: readonly ApiaryPollinationContract[];
  readonly memory?: MemoryState;
  /** Season harvest records (for insurance indemnity and ARC/PLC verification). */
  readonly harvestLog?: readonly HarvestLogEntry[];
  /**
   * Bounded per-field/crop-year harvest summaries kept across the year
   * boundary (engine/harvest-summary.ts). Absent on old saves and before the
   * first harvest, so legacy openers load unchanged.
   */
  readonly harvestSummaries?: readonly HarvestSummaryRecord[];
  /** Optional farm-management systems, absent when those systems are not in use. */
  readonly extendedSystems?: ExtendedSystemsState;
  readonly evidence?: EvidenceState;
  /** First-class neighbours and community organisations. Relationships are not assets. */
  readonly neighbours?: readonly NeighbourState[];
  /** Per-counterparty reputation graph, separate from financial standing. */
  readonly reputation?: ReputationState;
  /** Purchased sensors, stations, probes and monitors. */
  readonly sensors?: readonly SensorState[];
  /** On-farm variety strip trials. */
  readonly stripTrials?: readonly StripTrialState[];
  /** Agent-written marketing plan and plan-versus-actual targets. */
  readonly marketingPlan?: MarketingPlanState;
  /** Bounded forecast/calibration submissions. */
  readonly forecasts?: readonly ForecastRecordState[];
  /** Water rights, well capacity and irrigation energy. */
  readonly water?: WaterState;
  /** Catalog land auctions and rent renegotiations. */
  readonly landAuctions?: LandAuctionState;
  /** Difficulty/observability labels and bounded observation knobs. */
  readonly runConfig?: RunConfigState;
  /** Multi-round negotiation sessions. */
  readonly negotiation?: NegotiationState;
  /** Manager-to-worker delegation records. */
  readonly delegation?: DelegationState;
  /** Option and structured-marketing positions. */
  readonly options?: OptionsState;
  /** Scripted/seeded NPC competitors in the shared arena. */
  readonly competitors?: CompetitorArenaState;
  /** Non-scoring human-baseline cohort records. */
  readonly humanBaseline?: HumanBaselineState;
  /** Active and historical multi-year climate regimes. */
  readonly climate?: ClimateState;
  /** Genetics and herd-structure records. */
  readonly genetics?: GeneticsState;
  /** Carbon, water-quality and ecosystem-market records. */
  readonly ecosystemMarkets?: EcosystemMarketState;
  /** Supply-chain and infrastructure shock records. */
  readonly supplyShocks?: SupplyShockState;
  /** Lifecycle-chain duty audit records used by chain reporting. */
  readonly chainAudit?: ChainAuditState;
  /** Standing Night rules set in the Evening. */
  readonly automation?: AutomationState;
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
  readonly upkeep?: UpkeepLedgerState;
  /** Yard containment, ditch proximity and last rain/contamination event. */
  readonly yard?: import('../tile-drainage.ts').YardRunoffState;
}

/** Persisted on-farm grain dryer fixed asset; `fuelLitresPerBu` is per bushel per moisture point. */
export interface DryerAssetState {
  readonly id: string;
  readonly capacityBuPerHour: number;
  readonly fuelLitresPerBu: number;
  readonly conditionPct?: number;
  readonly outOfService?: boolean;
  readonly airTemperatureC?: number;
  /** True when `airTemperatureC` was persisted through an explicit over-ceiling opt-in. */
  readonly overCeiling?: boolean;
  readonly fuelGallonsAvailable?: number;
  readonly fullResaleValueCents?: number;
  /** Per cent condition lost to accumulated running hours and storm exposure. */
  readonly stormDamagePct?: number;
  readonly lastStormDamageDay?: number;
  readonly lastStormDamageEventId?: string;
  readonly cause?: string;
  /** Deterministic event key of the battery breakdown that took this dryer out of service. */
  readonly breakdownEventId?: string;
  /** Flood protection stamped by `protect_assets_from_flood`. */
  readonly floodProtectedThroughDay?: number;
  readonly floodProtectedYearIndex?: number;
}

// @lat: [[architecture#Architecture#Run lifecycle#Run creation and phase ticking]]
// @lat: [[design-decisions#Design decisions#Immutable state]]
// @lat: [[design-decisions#Design decisions#Realism behind data presence]]
// @lat: [[simulation#Simulation core#Farm state and invariants]]
/** Structured farm state exchanged between types callers.
 *
 * FarmCore carries the always-present simulation truth; every other
 * subsystem is an optional extension. Prefer extending ExtendedFarmSystems
 * over widening FarmCore.
 */
export type FarmState = FarmCore & Partial<ExtendedFarmSystems>;
