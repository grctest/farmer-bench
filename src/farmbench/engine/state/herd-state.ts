/** Herd shell state.
 *
 * Purpose: owns HerdState; care detail lives in herd-care-state.ts.
 * Owner: engine/state/. Sync: types.ts re-exports every symbol below; moving a symbol means updating the re-export list, not importers.
 */

import type { HerdCoolerState } from '../dairy-operations.ts';
import type { BreedingSpecies } from '../livestock-breeding.ts';
import type { TreatmentRecord } from '../livestock-health.ts';
import type {
  BreedingInputsState,
  FeedLotIdentityState,
  ParasiteProgrammeState,
  TreatmentPrecisionState,
} from './foundation-seams.ts';
import type {
  HerdCareState,
  HerdColostrumState,
  HerdDiseaseState,
  HerdFeedQualityState,
  HerdMineralState,
  HerdMovementRecordState,
  HerdVaccinationRecord,
  HerdWaterQualityState,
} from './herd-care-state.ts';
import type { AnimalState, CohortState } from './realism-contracts.ts';

declare module './foundation-seams.ts' {
  interface ParasiteProgrammeState {
    readonly lastFootbathYearIndex?: number;
    readonly lastFootbathDay?: number;
    readonly flyControlDay?: number;
  }
}

declare module '../housing.ts' {
  interface PaddockState {
    readonly waterHeated?: boolean;
  }
}

// @lat: [[livestock#Livestock and apiary#Herds]]
// REALISM contracts live in ./realism-contracts.ts (PRE frozen, RFC-only).
// `standard` leaves them absent, which is legacy-identical because canonical
// JSON omits absent keys.
/** Structured herd state exchanged between types callers. */
/** One scheduled synchronisation protocol with timed AI. */
export interface SyncProtocolRecord {
  readonly id: string;
  readonly protocolId: string;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly aiYearIndex: number;
  readonly aiDay: number;
  readonly completed: boolean;
  readonly succeeded: boolean;
}

/** One embryo transfer between a donor and recipient herd. */
export interface EmbryoTransferRecord {
  readonly id: string;
  readonly donorHerdId: string;
  readonly recipientHerdId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly succeeded: boolean;
}

/** Optional advanced reproduction state on a herd. */
export interface AdvancedReproductionState {
  readonly protocols: readonly SyncProtocolRecord[];
  readonly transfers: readonly EmbryoTransferRecord[];
}

/** Optional species-specific husbandry record on a herd. */
export interface SpeciesDetailState {
  readonly kind: 'poultry' | 'small_ruminant' | 'working_dog';
  readonly litterConditionPct?: number;
  readonly brooderTempC?: number;
  readonly eggsCollectedDozens?: number;
  readonly lastHoofCheckYearIndex?: number;
  readonly lastHoofCheckDay?: number;
  readonly lastParasiteCheckYearIndex?: number;
  readonly lastParasiteCheckDay?: number;
  readonly lastGuardianWalkYearIndex?: number;
  readonly lastGuardianWalkDay?: number;
  readonly lastBrooderCheckYearIndex?: number;
  readonly lastBrooderCheckDay?: number;
  readonly lastLitterYearIndex?: number;
  readonly lastLitterDay?: number;
  readonly lastChoreId?: string;
  readonly lastChoreYearIndex?: number;
  readonly lastChoreDay?: number;
  readonly lastEggCollectYearIndex?: number;
  readonly lastEggCollectDay?: number;
}

/** One bounded scheduled preventive-health task on a herd. */
export interface HealthTaskRecord {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly status: 'scheduled' | 'complete' | 'missed';
  readonly lastDoneYearIndex?: number;
  readonly lastDoneDay?: number;
  readonly result?: number;
}

/** One bounded routine-procedure record on a herd. */
export interface HusbandryProcedureRecord {
  readonly id: string;
  readonly procedureId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly complication: boolean;
}

export interface HerdState {
  id: string;
  speciesId: string;
  /** Bounded history of routine husbandry procedures. */
  readonly procedures?: readonly HusbandryProcedureRecord[];
  /** Last year a wool clip was taken, for once-per-year shearing. */
  readonly woolLastShearYearIndex?: number;
  head: number;
  valueCents: number;
  feedReserveKg?: number;
  feedReserveValueCents?: number;
  waterReserveL?: number;
  healthPct?: number;
  productUnits?: number;
  /** Per-product breakdown of the daily product store. When present, `collect`
   * draws only the requested product's units, so eggs or wool cannot be
   * relabelled as higher-value cull/meat products. */
  productUnitsByProductId?: Record<string, number>;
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
  cooler?: HerdCoolerState;
  newbornHead?: number | undefined;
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
  readonly cohorts?: readonly CohortState[];
  readonly individuals?: readonly AnimalState[];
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
  /** Bounded preventive-health schedule and diagnostic results. */
  readonly healthProgramme?: {
    readonly tasks: readonly HealthTaskRecord[];
  };
  /** Optional species-specific husbandry detail. */
  readonly speciesDetail?: SpeciesDetailState;
  /** Optional advanced reproduction protocols and embryo transfers. */
  readonly advancedReproduction?: AdvancedReproductionState;
  /** Optional poultry lifecycle: incubation, rearing, layer program and molt. */
  readonly poultryCycle?: PoultryCycleState;
  /** Optional predation pressure, controls, disposal choice and barn hygiene. */
  readonly predation?: HerdPredationState;
}

/** One bounded predation or injury event. */
export interface PredationEventState {
  readonly id: string;
  readonly predatorId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly kind: 'kill' | 'injury' | 'stress';
  readonly head: number;
}

/** One bounded predator control at a herd. */
export interface PredatorControlState {
  readonly id: string;
  readonly controlId: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly permit: boolean;
  readonly conditionPct: number;
}

/** Optional per-herd predation and hygiene state. */
export interface HerdPredationState {
  readonly events: readonly PredationEventState[];
  readonly controls: readonly PredatorControlState[];
  readonly disposalMethod?: 'render' | 'compost' | 'bury' | undefined;
  readonly beddingConditionPct?: number | undefined;
  readonly pestCount?: number | undefined;
  readonly lastHygieneDay?: number | undefined;
}

/** One bounded poultry batch through its production phases. */
export interface PoultryBatchState {
  readonly id: string;
  readonly kind: 'layers' | 'broilers';
  readonly phase: 'incubating' | 'rearing' | 'laying' | 'finish';
  readonly eggsSet: number;
  readonly hatched: number;
  readonly birdCount: number;
  readonly setYearIndex?: number | undefined;
  readonly setDay?: number | undefined;
  readonly hatchYearIndex?: number | undefined;
  readonly hatchDay?: number | undefined;
  readonly placementYearIndex?: number | undefined;
  readonly placementDay?: number | undefined;
  readonly photoperiodHours?: number | undefined;
  readonly moltYearIndex?: number | undefined;
  readonly moltDay?: number | undefined;
  readonly shellQualityPct?: number | undefined;
}

/** Optional per-herd poultry lifecycle state. */
export interface PoultryCycleState {
  readonly batches: readonly PoultryBatchState[];
  readonly incubatorCapacityEggs: number;
  readonly moltCount: number;
}
