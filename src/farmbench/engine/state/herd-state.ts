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

declare module './types.ts' {
  interface ExtendedSystemsState {
    /** Monotonic high-water mark for herd ids after herds leave. */
    readonly herdIdHighWater?: number;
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
  /** Persisted insemination choice so Night conception resolves with it. */
  readonly semenSku?: string;
  readonly sireId?: string;
  readonly nitrogenTankLevelPct?: number;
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

/** Persisted stamp for one species chore (year/day/phase). */
export interface SpeciesChoreStamp {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase?: string;
}

/** Optional species-specific husbandry record on a herd. */
export interface SpeciesDetailState {
  readonly kind: 'poultry' | 'small_ruminant' | 'working_dog';
  /** Per-chore stamps so interval and phase guards cannot be bypassed by interleaving. */
  readonly choreStamps?: Readonly<Record<string, SpeciesChoreStamp>>;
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
  /** Phase of the last chore, so one claim per phase tick is enforceable. */
  readonly lastChorePhase?: string;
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
  /** Optional vaccination target pathogen stored on a vaccine task. */
  readonly pathogen?: string;
}

/** Result of the most recent programme pregnancy check. */
export interface HerdPregnancyCheck {
  readonly yearIndex: number;
  readonly day: number;
  readonly result: number;
  readonly pregnant: boolean;
}

/** One bounded routine-procedure record on a herd. */
export interface HusbandryProcedureRecord {
  readonly id: string;
  readonly procedureId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly complication: boolean;
}

/** Persisted outcome of the most recent live-auction attempt for a herd. */
export interface HerdAuctionOutcome {
  readonly sold: boolean;
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: 'morning' | 'afternoon' | 'evening' | 'night' | 'reflection';
  readonly head: number;
  readonly winningBidCentsPerHead: number;
  readonly reserveCentsPerHead: number;
  readonly reserveBasis: 'book' | 'premium';
  readonly netCents: number;
  readonly failedSaleFeeCents: number;
  readonly buyerId: string | null;
}

export interface HerdState {
  id: string;
  speciesId: string;
  /**
   * Last live-auction outcome persisted on the herd. Purpose: lets a seller
   * read the reserve, winning bid and failed-sale fee from state instead of
   * only from the tool envelope. Owner: `manage_livestock action=auction`.
   * Sync: written by the auction handler on both sold and unsold outcomes.
   */
  readonly lastAuctionOutcome?: HerdAuctionOutcome;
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
  /** Persisted lameness score (0 sound .. 3 severe) from the last programme check. */
  readonly lamenessScore?: number;
  readonly lamenessScoreYearIndex?: number;
  readonly lamenessScoreDay?: number;
  /** Persisted pregnancy-check outcome from the preventive-health programme. */
  readonly pregnancyCheck?: HerdPregnancyCheck;
  /** Carry-over fraction of a fractional litter size between herd calvings. */
  litterAccumulator?: number;
  /** Persisted daily mechanical airflow hours from the microclimate seam. */
  ventilationAirflowHours?: number;
  /** Day/year of the last farrowing or calving, used by interval gates. */
  lastFarrowingYearIndex?: number;
  /** Day/year of the last farrowing or calving, used by interval gates. */
  lastFarrowingDay?: number;
  /** Scrapie identification tag written by the sheep-only `scrapie_tag` action. */
  animalTag?: string;
  /** Dairy lactation clock (days in milk); resets at calving. Provisional. */
  lactationDay?: number;
  /** Somatic cell count (cells/mL) for dairy; rises with mastitis, decays after treatment. Provisional. */
  scc?: number;
  cooler?: HerdCoolerState;
  /**
   * Machine id of the bulk tank bound to this dairy herd. Purpose: makes the
   * tank asset the owner of cooling capacity and the 2,000 L volume gate instead
   * of a cosmetic catalog entry. Owner: `manage_dairy action=bind_tank`; Sync:
   * ids reference `state.machinery.machines`, absence means a legacy herd with
   * the pre-binding nominal cooler and no capacity cap.
   */
  readonly tankMachineId?: string;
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
  /** Days open since the last calving, written by the Night tick from persisted dates: 0 while a female is bred, otherwise the days since her colostrum or farrowing birth stamp. The cull classifier reads this field, so an `open` status alone must not imply an immediate `open_cow` cull; never written for non-breeding species, and a herd with no birth stamp keeps whatever value it already carries. */
  daysOpen?: number;
  /** Last recorded calving interval in days. */
  calvingIntervalDays?: number;
  /** Active mastitis cases in a dairy herd. Provisional. */
  mastitis?: number;
  /**
   * Persisted antibiotic milk-screen result for a dairy herd. Purpose: a
   * positive screen must reject milk at both collect and sale even if a later
   * caller claims a negative result. Owner: livestock health; Sync: written by
   * the milk-screen action only, cleared only by a recorded negative/compliant
   * screen, never by a caller argument.
   */
  antibioticScreenPositive?: boolean;
  /**
   * Tick at which the calibrated dairy HPAI milk hold expires. Purpose: an
   * HPAI hold gates milk outlets separately from the standstill on cow sales.
   * Owner: livestock disease; Sync: the authority is
   * `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays`; absent means no hold.
   */
  milkHoldUntilTick?: number;
  /** Average live weight (kg/head) tracked for growth-species herds. Provisional. */
  avgWeightKg?: number;
  /**
   * Persisted feed consumed (kg) by the current broiler batch. Paired with
   * `batchGainKg` so the processing grade prices an observed feed-conversion
   * ratio instead of the curve-only estimate, which could never cross the
   * grade bands. Reset when a fresh batch is placed on an emptied herd.
   */
  batchFeedKg?: number;
  /** Persisted liveweight gain (kg) by the current broiler batch. */
  batchGainKg?: number;
  /** TMR top-dress window: milk bonus applies while clock is at or before this day. Provisional. */
  fedTMRUntilDay?: number;
  fedTMRUntilYear?: number;
  /** Housing system: confined (default) or free-range. Range risks predators; confinement risks disease. Provisional. */
  housing?: 'confined' | 'range';
  /** Phase 2 §G housing assignment: id of a `housings` entry. Absent means unassigned (legacy-identical). */
  housingId?: string;
  /**
   * Paddock the herd is currently grazing, written by `move_herd`/`rotate_pasture`.
   * Purpose: a herd can only graze the paddock it actually stands on, so one
   * herd cannot strip every paddock in a day and a vacated paddock is the one
   * that rests. Owner: housing tools; Sync: must reference `state.paddocks`.
   */
  paddockId?: string;
  /**
   * Last day this herd grazed a paddock. Purpose: one grazing bout per herd
   * per day, so a herd cannot strip several paddocks in one phase.
   * Owner: housing tools; Sync: written by graze_paddock/rotate_pasture.
   */
  lastGrazeYearIndex?: number;
  lastGrazeDay?: number;
  /**
   * Persisted working-animal classification set on guardian-dog purchase.
   * Purpose: lets the predation seam distinguish a bought working dog from an
   * ordinary herd without re-deriving identity from the catalog description.
   * Owner: livestock acquisition; Sync: written once at buy time, never from
   * an arbitrary caller flag.
   */
  readonly workingAnimal?: boolean;
  /**
   * Persisted yard siting for a working animal. Purpose: an unsecured or
   * unshaded yard cannot deter predators, so the guardian walk helper fails
   * closed until the siting is adequate. Owner: livestock acquisition; Sync:
   * all three flags must be true for full efficacy, absent means legacy herd.
   */
  readonly yardSiting?: {
    readonly secured: boolean;
    readonly sheltered: boolean;
    readonly water: boolean;
  };
  /** Milkings per day for dairy (2 default, 3 stresses udders). Provisional. */
  milkingsPerDay?: 2 | 3;
  /** Consecutive missed daily milkings (caps yield via missed-milking factor). */
  missedMilkings?: number;
  /** True when a milking was blocked by crew state and awaits a qualified hand. */
  milkingQueued?: boolean;
  /** Sessions already collected today; lets Night detect a missed evening. */
  milkingsToday?: number;
  /** Day ordinal of the most recent collect, used to reset `milkingsToday`. */
  lastMilkingOrdinal?: number;
  /**
   * Day ordinal of the milking session that settled this herd-day's crew wage
   * to a hired milker. Purpose: the day wage is paid once per herd-day
   * regardless of who works first, so an owner-first session cannot leave a
   * later hired session unpaid; a value from an earlier day never suppresses
   * today's wage. Owner: parlor collect; Sync: written only when a hired
   * milker is actually charged, compared against `dayOrdinal` from the clock,
   * and bounded to a positive safe integer.
   */
  milkingWagePaidOrdinal?: number;
  /** Bulk-tank milk temperature in C (dairy). Persisted cooler state for the
   * graded warm-tank gate: absent means a passing tank at the 3 C target, so
   * legacy states without the field behave exactly as before. */
  tankTempC?: number;
  /**
   * Parlor binding for this dairy herd. Purpose: the nightly milk accrual and
   * collect both price output from the same machine's persisted condition, so
   * a worn parlor yields less than a fresh one. Owner: the collect handler
   * stamps it; sync: the id must name a live delivered parlor machine.
   */
  milkingParlorMachineId?: string;
  /** Bulk-tank litres used since the last empty/shipping action. */
  bulkTankUsedL?: number;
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
  /**
   * Bounded `(lot id, year/day)` keys of copper doses already applied at Night.
   * Purpose: a persisted dose stamp is settled once even when a day is ticked
   * more than once; caller lists can never add a stamp. Owner: livestock tick;
   * Sync: a sheep herd on a copper-bearing mineral lot carries these keys.
   */
  readonly copperDoseStamps?: readonly string[];
  /**
   * Persisted sow count derived from the purchase/breeding role, never from a
   * caller `sows` argument. Purpose: the catalog's 0-8 sow band is enforced on
   * both the buy side and the invariant hub. Owner: livestock acquisition;
   * Sync: absent means a legacy herd with no explicit sow seam. Role resolution
   * for stage baselines, housing caps and sale gates reads this field through
   * `calibrated-livestock.ts#livestockRoleForHerd`.
   */
  readonly sowHead?: number;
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
  /**
   * Herd-level sire-EPD growth projection (days to market and NAV basis).
   * Purpose: resolves a recorded sire's growth EPDs for herd detail mode, where
   * per-head `epdGrowthMultiplier` is skipped. Owner: livestock tick; Sync:
   * written only when `breedingInputs.sireId` resolves to an active sire, so a
   * no-sire flock keeps its legacy state exactly.
   */
  readonly sireGrowthProjection?: {
    readonly multiplier: number;
    readonly daysToMarket: number;
    readonly valueCents: number;
  };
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
  /**
   * Working-dog herds assigned to protect this herd. Purpose: the only
   * cross-herd link that lets a guarded flock's risk reflect a live dog.
   * Owner: predation domain; Sync: ids must reference guardian_dog herds with
   * positive head, adequate health and a fresh walk, bounded at the dog cap.
   */
  readonly guardianHerdIds?: readonly string[];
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
