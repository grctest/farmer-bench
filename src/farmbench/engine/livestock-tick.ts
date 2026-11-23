/** Per-herd livestock tick body (split from livestock.ts for CS-01). */
// NOTE (audit 2026-11-09): believed-unused dead code, kept intentionally.
// updateLivestockExtended/mortalityCheck are superseded stubs (the live tick
// uses updateLivestock); milkPriceCents, auctionPriceCents,
// contractQualityGrade, and processorDeliveryAccepted have no callers.
import type { AnimalDefinition } from '../catalog/schemas.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  type CalibratedSpeciesId,
  calibratedPeakYieldKg,
  dairyDryOffDue,
  SPECIES_LIFECYCLE_BASELINES,
} from './calibrated-livestock.ts';
import { careStatus } from './care.ts';
import type { SimClock } from './clock.ts';
import {
  coolerForHerd,
  dailyMilkKg,
  dairyTankTick,
  deriveMilkComponents,
  type HerdCoolerState,
  mastitisSccUplift,
  missedMilkingFactor,
  rebreedingStatus,
  tankDumpNotice,
} from './dairy-operations.ts';
import {
  isPastureGrowingSeason,
  MONOGASTRIC_COLD_UPLIFT,
  RUMINANT_COLD_UPLIFT,
  winterRationForHousing,
} from './grazing.ts';
import {
  auPerHeadForSpecies,
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
  overstockingConditionPenalty,
  overstockingMortalityUplift,
  RANGE_HEALTH_BONUS,
  stockingDensityAuHa,
} from './housing-grazing.ts';
import { postLedgerEntry } from './ledger.ts';
import type { LivestockGroup, LivestockUpdate } from './livestock.ts';
import {
  advanceHerdGestation,
  BREEDING_WINDOWS,
  feedConversionGainKg,
  herdBreedingSpecies,
  milkResponseToFeedKg,
} from './livestock-breeding.ts';
import type { LivestockDetail } from './livestock-cohorts.ts';
import { HERD_HOUSING_CAPS } from './livestock-constants.ts';
import {
  bodyConditionScore,
  coldStressIndex,
  feedHazard,
  feedHazardLotNotice,
  nextBcsHistory,
  stressIsDangerous,
} from './livestock-depth.ts';
import { advanceHerdDetail } from './livestock-detail-tick.ts';
import { advanceHerdDisease } from './livestock-disease.ts';
import {
  COHORT_START_WEIGHT_KG,
  cohortDailyMortalityRate,
  cohortGrowthPotentialKg,
  feedHazardHealthFactor,
} from './livestock-health.ts';
import {
  type CalvingDystocia,
  dystociaAtCalving,
  herdDiscipline,
} from './livestock-husbandry.ts';
import { appendHerdMovement } from './livestock-movements.ts';
import {
  applyMineralTick,
  COLOSTRUM_LITRES_PER_CALF,
  colostrumMortalityInputs,
  deficiencySeverity,
  recordHerdBirth,
  topUpWinterReserve,
} from './livestock-nutrition.ts';
import { mitigateThermalLoad, thermalBandsForDay } from './livestock-ration.ts';
import {
  conditionScoreFromHealth,
  feedQualityFromValue,
  waterFreezeFraction,
} from './livestock-reserves.ts';
import { layerProductionFactor } from './poultry.ts';
import { predationIntroductionMultiplier } from './predation.ts';
import type { FarmState, HerdState, NoticeState } from './state/types.ts';
import type { TickSystemContext } from './tick.ts';
import type { DailyWeather } from './weather.ts';

const CALIBRATED_SPECIES_BY_ID: Readonly<Record<string, CalibratedSpeciesId>> =
  {
    layer: 'layer',
    broiler: 'broiler',
    sheep: 'sheep',
    swine: 'swine_finish',
    feedlot: 'beef_feedlot',
    beef_cow_calf: 'beef_cow_calf',
  };

/** Sustainable stocking density (animal units per hectare) by species. */
const SUSTAINABLE_AU_PER_HA: Readonly<Record<string, number>> = {
  beef_cow_calf: 2,
  dairy_cow: 2,
  feedlot: 2,
  sheep: 3,
  layer: 4,
  broiler: 4,
  swine: 3,
};

const CALIBRATED_PEAK_YIELD_KG = calibratedPeakYieldKg();

/** Mutable context shared while advancing one herd through a tick. */
export interface LivestockHerdTickContext {
  readonly state: FarmState;
  readonly context: TickSystemContext;
  readonly animalById: ReadonlyMap<string, AnimalDefinition>;
  readonly beddingShort: boolean;
  readonly night: boolean;
  readonly runWx: DailyWeather;
  readonly foxRaid: boolean;
  readonly drought: boolean;
  readonly coolerFailure: boolean;
  readonly diseaseOutbreak: boolean;
  readonly wildlife: boolean;
  readonly livestockCoverFactor: number;
  readonly livestockDetail: LivestockDetail;
  readonly seed: string;
  /** Herd ids with a purchased/paid trough heater (water-operations seam). */
  readonly heatedTroughs: readonly string[];
  readonly growthRatio: Readonly<Record<string, number>>;
  readonly startWeightKg: Readonly<Record<string, number>>;
  readonly capWeightKg: Readonly<Record<string, number>>;
  fields: FarmState['fields'];
  inventory: FarmState['inventory'];
  notices: NoticeState[];
  ledger: FarmState['ledger'];
  detailGenetics: FarmState['genetics'];
  /** Supplied by the owner module so this tick module never imports it back. */
  readonly updateLivestock: (
    group: LivestockGroup,
    update: LivestockUpdate,
  ) => LivestockGroup;
}

/** Thermal, water-freeze and mineral reserve updates for one herd tick. */
function thermalReserveForHerd(
  herd: HerdState,
  runWx: DailyWeather,
  headAfterFox: number,
  night: boolean,
  notices: NoticeState[],
  completedClock: SimClock,
  troughHeated: boolean,
): {
  readonly tMinC: number;
  readonly thermalMortality: number;
  readonly thermalHealthPenalty: number;
  readonly retainedWaterQuality: Partial<Pick<HerdState, 'waterQuality'>>;
  readonly retainedMinerals: Partial<Pick<HerdState, 'minerals'>>;
} {
  const bands = thermalBandsForDay(() => runWx);
  const tMaxC = bands.tMaxC;
  const tMinC = bands.tMinC;
  let thermalMortality = bands.thermalMortality;
  let thermalHealthPenalty = bands.thermalHealthPenalty;
  // Wind chill is the live cold-danger signal: a calm -10 C day and a
  // 12 m/s -10 C day must no longer impose identical cold load. The
  // published windbreak relief cuts the added wind component below.
  const windChillC = coldStressIndex(tMinC, runWx.windMs ?? 0);
  const coldDanger = stressIsDangerous(windChillC, 'cold');
  if (coldDanger && windChillC < tMinC) {
    const shelter = herd.shelterKind;
    const windCut =
      shelter === 'barn'
        ? 0.1
        : shelter === 'shelter'
          ? 0.35
          : shelter === 'windbreak'
            ? 0.6
            : 1;
    const addedPenalty =
      Math.round((tMinC - windChillC) * 0.05 * windCut * 100) / 100;
    thermalHealthPenalty += addedPenalty;
    thermalMortality += Math.min(0.01, addedPenalty * 0.0005);
  }
  const relief = mitigateThermalLoad({
    thermalMortality,
    thermalHealthPenalty,
    tMaxC,
    shelterKind: herd.shelterKind,
  });
  thermalMortality = relief.thermalMortality;
  thermalHealthPenalty = relief.thermalHealthPenalty;
  if (night && relief.relieved && relief.note !== null) {
    notices.push({
      id: `NOTICE-SHELTER-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'THERMAL_SHELTERED',
      message: `${herd.id} ${relief.note}`,
    });
  }
  if (night && coldDanger) {
    notices.push({
      id: `NOTICE-COLD-STRESS-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'COLD_STRESS_DANGER',
      message: `${herd.id} wind chill ${windChillC} C (air ${tMinC} C): shelter or windbreak cuts the night's cold load`,
    });
  }
  const retainedWaterQuality =
    herd.waterQuality === undefined
      ? {}
      : {
          waterQuality: {
            ...herd.waterQuality,
            frozenFraction: waterFreezeFraction(tMinC, troughHeated),
          },
        };
  let retainedMinerals: Partial<Pick<HerdState, 'minerals'>> = {};
  // Mineral depletion plus the balancing loop: covered herds eat one
  // extra daily need overnight and clear the oldest real flag.
  if (herd.minerals !== undefined) {
    const outcome = applyMineralTick({
      minerals: herd.minerals,
      head: headAfterFox,
      night,
    });
    if (night && outcome.clearedFlag !== null) {
      notices.push({
        id: `NOTICE-MINERAL-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: 'MINERAL_BALANCED',
        message: `${herd.id} worked down ${outcome.clearedFlag} from the mineral reserve`,
      });
    }
    retainedMinerals = {
      minerals: {
        ...herd.minerals,
        inventoryKg: outcome.inventoryKg,
        deficiencyFlags: outcome.deficiencyFlags,
      },
    };
  }
  return {
    tMinC,
    thermalMortality,
    thermalHealthPenalty,
    retainedWaterQuality,
    retainedMinerals,
  };
}

interface DailyHealthPenalties {
  readonly speciesId: string;
  readonly thermal: number;
  readonly disease: number;
  readonly overstock: number;
  readonly grazing: number;
  readonly rangeBonus: number;
  readonly care: number;
  readonly dHealth: number;
  readonly dystociaPenalty: number;
  readonly beddingShort: boolean;
  readonly night: boolean;
}

function adjustedHealthPct(
  current: number,
  penalties: DailyHealthPenalties,
): number {
  const poultryBedding =
    penalties.beddingShort &&
    (penalties.speciesId === 'layer' || penalties.speciesId === 'broiler') &&
    penalties.night &&
    current < 100;
  const deduction =
    penalties.thermal +
    penalties.disease +
    penalties.overstock * 0.5 +
    penalties.grazing +
    penalties.care +
    penalties.dHealth +
    penalties.dystociaPenalty +
    (poultryBedding ? 0.25 : 0);
  if (deduction <= 0 && penalties.rangeBonus <= 0) return current;
  return Math.max(0, Math.min(100, current - deduction + penalties.rangeBonus));
}

function herdHasTickReserves(
  herd: HerdState,
  tick: LivestockHerdTickContext,
): boolean {
  const animal = tick.animalById.get(herd.speciesId);
  if (animal === undefined) return false;
  const feedNeedKg = (herd.head * animal.daily_feed_kg_per_head) / 4;
  const waterNeedL = (herd.head * animal.daily_water_l_per_head) / 4;
  return (
    (herd.feedReserveKg ?? 0) >= feedNeedKg &&
    (herd.waterReserveL ?? 0) >= waterNeedL
  );
}

function careOverdueNotice(herdId: string, clock: SimClock): NoticeState {
  return {
    id: `NOTICE-CARE-${herdId}-${clock.yearIndex}-${clock.day}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'CARE_OVERDUE',
    message: `Herd ${herdId} has overdue husbandry duties`,
  };
}

/** Finalizes gain, thermal health, nightly notices and the feed ledger. */
function finalizeHerdTick(input: {
  readonly herd: HerdState;
  readonly updated: LivestockGroup;
  readonly growthRatio: number | undefined;
  readonly discipline: { readonly gainMultiplier: number };
  readonly night: boolean;
  readonly context: TickSystemContext;
  readonly thermalHealthPenalty: number;
  readonly diseaseHealthPenalty: number;
  readonly overstock: number;
  readonly grazingPenalty: number;
  readonly rangeBonus: number;
  readonly dHealth: number;
  readonly dystocia: CalvingDystocia | null;
  readonly beddingShort: boolean;
  readonly tankDumpShareValue: number;
  readonly coolerFailure: boolean;
  readonly tankTempC: number;
  readonly nextDaysSinceBirth: number | undefined;
  readonly notices: NoticeState[];
  readonly ledger: FarmState['ledger'];
  readonly tick: LivestockHerdTickContext;
}): {
  readonly avgWeightKg: number | undefined;
  readonly thermallyStressed: LivestockGroup;
  readonly ledger: FarmState['ledger'];
} {
  const {
    herd,
    updated,
    growthRatio,
    discipline,
    night,
    context,
    thermalHealthPenalty,
    diseaseHealthPenalty,
    overstock,
    grazingPenalty,
    rangeBonus,
    dHealth,
    dystocia,
    beddingShort,
    tankDumpShareValue,
    coolerFailure,
    tankTempC,
    nextDaysSinceBirth,
    notices,
    tick,
  } = input;
  let { ledger } = input;
  const START_WEIGHT_KG = tick.startWeightKg;
  const CAP_WEIGHT_KG = tick.capWeightKg;
  // Growth-species gain from today's consumed feed (provisional FCR).
  const feedConsumedKg = (herd.feedReserveKg ?? 0) - updated.feedReserveKg;
  const ratio = growthRatio;
  const cap = CAP_WEIGHT_KG[herd.speciesId];
  const startingWeightKg =
    herd.avgWeightKg ?? START_WEIGHT_KG[herd.speciesId] ?? 0;
  const feedGainKg =
    ratio === undefined || herd.head <= 0
      ? 0
      : feedConversionGainKg(feedConsumedKg / herd.head, ratio);
  const gainKg =
    ratio === undefined
      ? 0
      : Math.min(
          feedGainKg,
          cohortGrowthPotentialKg(herd.speciesId, startingWeightKg),
        ) * discipline.gainMultiplier;
  const avgWeightKg =
    ratio === undefined
      ? herd.avgWeightKg
      : Math.min(cap ?? Number.POSITIVE_INFINITY, startingWeightKg + gainKg);
  const carePenalty =
    night && !herdHasTickReserves(herd, tick)
      ? careStatus(herd, context.completedClock).healthPenaltyPerDay
      : 0;
  const thermallyStressed = {
    ...updated,
    healthPct: adjustedHealthPct(updated.healthPct, {
      speciesId: herd.speciesId,
      thermal: thermalHealthPenalty,
      disease: diseaseHealthPenalty,
      overstock,
      grazing: grazingPenalty,
      rangeBonus,
      care: carePenalty,
      dHealth,
      dystociaPenalty: dystocia?.damHealthPenalty ?? 0,
      beddingShort,
      night,
    }),
  };
  if (carePenalty > 0) {
    notices.push(careOverdueNotice(herd.id, context.completedClock));
  }
  const dumpNotice = tankDumpNotice({
    herdId: herd.id,
    isDairy: herd.speciesId === 'dairy_cow',
    night,
    coolerFailure,
    dumpShare: tankDumpShareValue,
    productUnits: updated.productUnits ?? 0,
    tankTempC,
  });
  if (dumpNotice !== null) {
    notices.push({
      id: `NOTICE-${dumpNotice.idSuffix}-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
      phase: context.completedClock.phase,
      code: dumpNotice.code,
      message: dumpNotice.message,
    });
  }
  const breedingTag = herdBreedingSpecies(herd.speciesId);
  if (night && breedingTag !== null && herd.breeding?.status !== 'bred') {
    const window = BREEDING_WINDOWS[breedingTag];
    const status = rebreedingStatus({
      species: breedingTag,
      daysSinceBirth: nextDaysSinceBirth ?? 9_999,
      gestationDays: window?.gestationDays ?? 283,
    });
    if (status.overdueDays === 60) {
      notices.push({
        id: `NOTICE-REBREED-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'REBREEDING_OVERDUE',
        message: `${herd.id} is 60 days past the target rebreeding window`,
      });
    }
  }
  const feedConsumedCents =
    (herd.feedReserveValueCents ?? 0) - (updated.feedReserveValueCents ?? 0);
  if (feedConsumedCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      context.completedClock,
      `Livestock feed: ${herd.id}`,
      [
        {
          accountId: 'feed',
          direction: 'debit',
          amountCents: feedConsumedCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: feedConsumedCents,
        },
      ],
    );
  }
  return { avgWeightKg, thermallyStressed, ledger };
}

// @lat: [[livestock#Livestock and apiary#Herds]]
/** Advances one herd and writes shared tick state back to its context. */
export function advanceHerdForTick(
  herd: HerdState,
  tick: LivestockHerdTickContext,
): HerdState {
  const {
    state,
    context,
    animalById,
    beddingShort,
    night,
    runWx,
    foxRaid,
    drought,
    coolerFailure,
    diseaseOutbreak,
    wildlife,
    livestockCoverFactor,
    livestockDetail,
    seed,
    heatedTroughs,
    growthRatio: GROWTH_RATIO,
    startWeightKg: START_WEIGHT_KG,
    capWeightKg: CAP_WEIGHT_KG,
  } = tick;
  let fields = tick.fields;
  let inventory = tick.inventory;
  let ledger = tick.ledger;
  let detailGenetics = tick.detailGenetics;
  const notices = tick.notices;
  const result = (() => {
    const animal = animalById.get(herd.speciesId);
    if (animal === undefined) {
      throw new TypeError(`unknown livestock species: ${herd.speciesId}`);
    }
    // Ranging fox raids take FOX_RAID_TAKE_SHARE/Night (provisional); confined safe, proofing holds.
    let headAfterFox = herd.head;
    const foxProofed = herd.predatorProofed === true;
    if (
      night &&
      foxRaid &&
      (herd.speciesId === 'layer' || herd.speciesId === 'broiler') &&
      (herd.housing ?? 'confined') === 'range' &&
      !foxProofed
    ) {
      const taken = Math.max(1, Math.ceil(herd.head * FOX_RAID_TAKE_SHARE));
      headAfterFox = Math.max(0, herd.head - taken);
      notices.push({
        id: `NOTICE-FOX-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'FOX_RAID',
        message: `Foxes took ${taken} head from ranging ${herd.id}`,
      });
    }
    const ranging = (herd.housing ?? 'confined') === 'range';
    if (night && foxRaid && foxProofed) {
      notices.push({
        id: `NOTICE-PROOFED-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'PREDATOR_PROOFED',
        message: `Predator proofing held off the fox raid on ${herd.id}`,
      });
    }
    const gestation = advanceHerdGestation(herd, context.completedClock.phase);
    const calved = gestation.head !== undefined;
    // Birth gain stacks on same-tick losses (fox, smothering, chill)
    // instead of erasing them; without losses this equals the legacy
    // calving head exactly.
    const birthGain =
      calved && gestation.head !== undefined
        ? Math.max(0, gestation.head - herd.head)
        : 0;
    // Chunk-E husbandry discipline: rations, parasites, micro-climates.
    // Every penalty is gated on a management handle, so unmanaged herds
    // keep the legacy dynamics exactly.
    const discipline = herdDiscipline(herd, {
      seed,
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
      phase: context.completedClock.phase,
      night,
      clockOrdinal:
        context.completedClock.yearIndex * 365 + context.completedClock.day,
      calved,
      calvedSwine: calved && herd.speciesId === 'swine',
      climate: state.climate,
    });
    const dHealth = night ? discipline.healthPenalty : 0;
    const dMortality = night ? discipline.mortalityRate / 4 : 0;
    if (night && discipline.headLost > 0) {
      headAfterFox = Math.max(0, headAfterFox - discipline.headLost);
    }
    if (night) {
      discipline.notices.forEach((message, noticeIndex) => {
        notices.push({
          id: `NOTICE-DISC-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}-${noticeIndex}`,
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          code: 'HUSBANDRY_DISCIPLINE',
          message: `${herd.id}: ${message}`,
        });
      });
    }
    // Dystocia at natural calvings when a sire weight is on record.
    const dystocia =
      calved && herd.breedingInputs?.sireBirthWeightKg !== undefined
        ? dystociaAtCalving(herd, {
            seed,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
          })
        : null;
    if (night && dystocia?.notice !== null && dystocia?.notice !== undefined) {
      notices.push({
        id: `NOTICE-DYSTOCIA-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DYSTOCIA',
        message: dystocia.notice,
      });
    }
    const priorLactationDay = herd.lactationDay ?? 0;
    const nextDaysSinceBirth =
      night && herd.daysSinceBirth !== undefined
        ? Math.min(10_000, herd.daysSinceBirth + 1)
        : herd.daysSinceBirth;
    // Dairy lactation clock resets at calving; mastitis incidence and SCC
    // decay run at Night (provisional seeded rates). Third daily milking
    // lifts yield but doubles mastitis pressure; missed days cut yield
    // via the missed-milking factor; at day 305 the cow enters the dry
    // period, stops milking and needs less feed until the next calving.
    let lactationDay = herd.lactationDay ?? 0;
    let scc = herd.scc ?? 100;
    let mastitis = herd.mastitis ?? 0;
    let missed = herd.missedMilkings ?? 0;
    const milkings = herd.milkingsPerDay ?? 2;
    if (herd.speciesId === 'dairy_cow') {
      if (calved) {
        lactationDay = 0;
        mastitis = 0;
        scc = 80;
        missed = 0;
      } else if (night) {
        lactationDay += 1;
        scc = Math.max(80, Math.round(scc * (mastitis > 0 ? 1 : 0.75)));
        const lastMilked =
          (herd.lastMilkYear ?? -1) * 365 + (herd.lastMilkDay ?? 0);
        const todayOrd =
          context.completedClock.yearIndex * 365 + context.completedClock.day;
        missed = todayOrd - lastMilked > 1 ? Math.min(3, missed + 1) : 0;
        const draw = uniform(
          seed,
          'livestock',
          context.completedClock.day,
          rngPhaseCoordinate(
            context.completedClock.yearIndex,
            context.completedClock.phase,
            'health',
            herd.id,
          ),
          0,
        );
        if (draw < (milkings === 3 ? 0.008 : 0.004)) {
          mastitis += 1;
          scc = mastitisSccUplift(scc, 1);
        }
      }
    }
    // NOTE (follow-up): the dry-off feed/milk trade-off advisory
    // (dryOffEconomics) is already wired into the dry_off tool; the tick
    // keeps the hard 305-day cutoff above.
    const dryCow =
      herd.speciesId === 'dairy_cow' && dairyDryOffDue(lactationDay);
    const newlyDry =
      night && dryCow && !dairyDryOffDue(priorLactationDay) && !calved;
    if (newlyDry) {
      notices.push({
        id: `NOTICE-DRYOFF-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DRY_OFF',
        message: `${herd.id} dried off for the pre-calving rest period`,
      });
    }
    // Heat/cold stress (provisional bands) with the standing-shelter
    // mitigation loop applied after: shelter cuts its leg, open keeps legacy.
    const {
      tMinC,
      thermalMortality,
      thermalHealthPenalty,
      retainedWaterQuality,
      retainedMinerals,
    } = thermalReserveForHerd(
      herd,
      runWx,
      headAfterFox,
      night,
      notices,
      context.completedClock,
      herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id),
    );
    // Density pressure: above 85% of the housing cap, crowding costs
    // condition and lives (provisional; mirrors housing-grazing shapes).
    // Range flocks gain a small health bonus but face foxes (above).
    const housingCap = HERD_HOUSING_CAPS[herd.speciesId] ?? 100;
    const densityRatio = headAfterFox / Math.max(1, housingCap);
    const overstock =
      densityRatio > 0.85 ? Math.min(2, ((densityRatio - 0.85) / 0.15) * 2) : 0;
    const diseaseAdvance = night
      ? advanceHerdDisease(
          { ...herd, head: headAfterFox },
          {
            seed,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            densityRatio,
            ranging,
            introductionMultiplier: predationIntroductionMultiplier(herd),
          },
        )
      : { herd, newInfection: null };
    if (diseaseAdvance.newInfection !== null) {
      notices.push({
        id: `NOTICE-INFECTION-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'HERD_INFECTION',
        message: `${herd.id} tested positive for ${diseaseAdvance.newInfection}; herd quarantined`,
      });
    }
    const activeDisease = diseaseAdvance.herd.disease;
    let diseaseHealthPenalty = 0;
    let diseaseMortality = 0;
    if (activeDisease !== undefined) {
      diseaseHealthPenalty += activeDisease.severity * 2;
      diseaseMortality += (activeDisease.severity * 0.05) / 365;
    }
    if (night && diseaseOutbreak && !ranging) {
      // Confinement concentrates respiratory disease; range dilutes it.
      diseaseHealthPenalty = 1;
      diseaseMortality = CONFINED_OUTBREAK_MORTALITY_PER_DAY;
      notices.push({
        id: `NOTICE-DISEASE-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DISEASE_OUTBREAK',
        message: `Respiratory disease hits confined ${herd.id}`,
      });
    }
    let mastitisMortality = 0;
    if (night && herd.speciesId === 'dairy_cow' && mastitis >= 4) {
      // Untreated severe mastitis can kill (provisional).
      mastitisMortality = 0.02 / 365;
    }
    const rangeBonus =
      night && ranging && (herd.healthPct ?? 100) < 100
        ? RANGE_HEALTH_BONUS
        : 0;
    let pastureFeedKgPerHead = 0;
    if (
      ['beef_cow_calf', 'feedlot', 'sheep', 'dairy_cow'].includes(
        herd.speciesId,
      )
    ) {
      const pastureIndex = fields.findIndex(
        (field) => (field.pastureAcres ?? 0) > 0 && (field.forageKgHa ?? 0) > 0,
      );
      const pastureField = fields[pastureIndex];
      if (pastureField !== undefined) {
        const availableKg =
          (pastureField.forageKgHa ?? 0) *
          (pastureField.pastureAcres ?? 0) *
          0.25;
        const wantedKg =
          (headAfterFox * animal.daily_feed_kg_per_head * 0.6) / 4;
        const takenKg = Math.min(availableKg, wantedKg);
        pastureFeedKgPerHead = takenKg / Math.max(1, headAfterFox);
        fields = fields.map((field, fieldIndex) =>
          fieldIndex === pastureIndex
            ? {
                ...field,
                forageKgHa: Math.max(
                  0,
                  (field.forageKgHa ?? 0) -
                    takenKg / Math.max(1, field.pastureAcres ?? 1),
                ),
              }
            : field,
        );
      }
    }
    const pastureAcres = fields.reduce(
      (total, field) => total + (field.pastureAcres ?? 0),
      0,
    );
    // Per-head animal units by species (poultry refined from the legacy
    // per-100-bird flock unit to a per-bird share; ruminants unchanged).
    const grazingDensity =
      pastureAcres > 0
        ? stockingDensityAuHa(
            {
              head: headAfterFox,
              animalUnitPerHead: auPerHeadForSpecies(herd.speciesId),
              dailyForageKgPerAu: animal.daily_feed_kg_per_head,
            },
            pastureAcres,
          )
        : 0;
    const sustainableAuHa = SUSTAINABLE_AU_PER_HA[herd.speciesId] ?? 2;
    const grazingPenalty =
      grazingDensity > 0
        ? overstockingConditionPenalty(grazingDensity, sustainableAuHa)
        : 0;
    const grazingMortality =
      grazingDensity > 0
        ? overstockingMortalityUplift(grazingDensity, sustainableAuHa)
        : 0;
    const baselineNeedPerHead =
      (animal.daily_feed_kg_per_head / 4) * (dryCow ? 0.65 : 1);
    // Winter switchover: outside the pasture growing season, ruminant
    // herds move to stored hay/silage rations (debited from inventory
    // into the reserve below) instead of the baseline ration; the stored
    // amounts already embed the cold uplift. Other species keep the
    // baseline ration with a cold uplift below 0 C.
    const cropYearDay = context.completedClock.day;
    const winterActive =
      Number.isSafeInteger(cropYearDay) &&
      cropYearDay >= 1 &&
      cropYearDay <= 365 &&
      !isPastureGrowingSeason(cropYearDay);
    let feedNeedPerHead = baselineNeedPerHead;
    let winterTopUpKg = 0;
    let winterTopUpCents = 0;
    if (winterActive && headAfterFox > 0) {
      const winterRation = winterRationForHousing({
        speciesId: herd.speciesId,
        housing: ranging ? 'range' : 'confined',
        cropYearDay,
        tMinC,
      });
      const storedPerHeadDay =
        winterRation.hayKgPerHeadDay + winterRation.silageKgPerHeadDay;
      if (storedPerHeadDay > 0) {
        feedNeedPerHead = storedPerHeadDay / 4;
        const shortfallKg = Math.max(
          0,
          feedNeedPerHead * headAfterFox - (herd.feedReserveKg ?? 0),
        );
        if (shortfallKg > 1e-9) {
          const topped = topUpWinterReserve(
            inventory,
            shortfallKg,
            winterRation.hayKgPerHeadDay / 4,
            winterRation.silageKgPerHeadDay / 4,
          );
          inventory = topped.inventory;
          winterTopUpKg = topped.topUpKg;
          winterTopUpCents = topped.topUpCents;
        }
      } else if (tMinC < 0) {
        const ruminant = [
          'beef_cow_calf',
          'dairy_cow',
          'sheep',
          'feedlot',
        ].includes(herd.speciesId);
        feedNeedPerHead =
          baselineNeedPerHead *
          (1 + (ruminant ? RUMINANT_COLD_UPLIFT : MONOGASTRIC_COLD_UPLIFT));
      }
    }
    let feedQuality =
      (herd.feedReserveKg ?? 0) + winterTopUpKg > 0
        ? feedQualityFromValue(
            ((herd.feedReserveValueCents ?? 0) + winterTopUpCents) /
              ((herd.feedReserveKg ?? 0) + winterTopUpKg || 1),
          )
        : 1;
    // Hazard-lot downgrade: when the active feed lot is one the
    // ingredient lookup flags hazardous, the ration quality is scaled by
    // the hazard factor (high-risk lots assay at 4x tolerance, medium at
    // 2x — provisional, mirroring the lookup without touching it).
    const hazardLot = state.inventory.find(
      (lot) =>
        lot.id === (herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId),
    );
    let hazardHealthPenalty = 0;
    let hazardMortality = 0;
    if (
      hazardLot !== undefined &&
      hazardLot.unit === 'kg' &&
      feedNeedPerHead > 0
    ) {
      const probe = feedHazard(
        hazardLot.productId,
        Math.max(0, feedNeedPerHead),
      );
      const wetHolding =
        hazardLot.wetHoldingLimitHours !== undefined &&
        hazardLot.wetHoldingHours !== undefined &&
        hazardLot.wetHoldingHours > hazardLot.wetHoldingLimitHours;
      const damp = (hazardLot.moisturePct ?? 0) > 18;
      const spoilage = (hazardLot.storageQuality?.storageLossPct ?? 0) > 0.1;
      const copperMismatch =
        herd.speciesId === 'sheep' && hazardLot.productId === 'mineral-mix';
      const lotHazard =
        probe.hazardous || wetHolding || damp || spoilage || copperMismatch;
      if (lotHazard) {
        const factor = feedHazardHealthFactor(
          probe.risk === 'high' || copperMismatch ? 4 : 2,
          1,
        );
        feedQuality *= factor;
        hazardHealthPenalty = (1 - factor) * 2;
        hazardMortality = (1 - factor) * 0.02;
        // Lot trigger: the downgrade above is never silent — the first
        // night on a hazardous active lot raises a named notice.
        const hazardId = `NOTICE-FEEDHAZARD-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
        const hazardNotice = feedHazardLotNotice({
          herdId: herd.id,
          ingredient: hazardLot.productId,
          amountKgPerHead: Math.max(0, feedNeedPerHead),
          clock: context.completedClock,
          night,
          alreadyPosted: notices.some((notice) => notice.id === hazardId),
        });
        if (hazardNotice !== null) notices.push(hazardNotice);
      }
    }
    const waterAvailability =
      (1 -
        waterFreezeFraction(
          tMinC,
          herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id),
        )) *
      (herd.waterQuality?.qualityScore ?? 1);
    const conditionScore =
      GROWTH_RATIO[herd.speciesId] === undefined
        ? conditionScoreFromHealth(herd.healthPct ?? 100)
        : bodyConditionScore(
            herd.avgWeightKg ?? START_WEIGHT_KG[herd.speciesId] ?? 0,
            CAP_WEIGHT_KG[herd.speciesId] ?? 1,
          );
    const conditionMortality =
      conditionScore < 3 ? (3 - conditionScore) * 0.004 : 0;
    const deficiency = night
      ? deficiencySeverity(herd.minerals?.deficiencyFlags)
      : 0;
    const neonatal = night
      ? colostrumMortalityInputs(herd, context.completedClock)
      : { neonatalCover: 1, newbornShare: 0 };
    const neonatalMortality =
      neonatal.newbornShare * (1 - neonatal.neonatalCover) * 0.02;
    // Feed-sufficiency term for the dairy yield: less feed never raises
    // milk. The factor is exactly 1 whenever pasture plus the usable
    // reserve covers the tick need, so fully-fed baselines are unchanged;
    // short rations scale milk down toward zero (monotone in ration).
    const usableReserveKg =
      ((herd.feedReserveKg ?? 0) + winterTopUpKg) * feedQuality;
    const reserveIntakePerHead =
      headAfterFox > 0 && feedNeedPerHead > 0
        ? Math.min(
            usableReserveKg,
            Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) * headAfterFox,
          ) / headAfterFox
        : 0;
    const milkFeedFactor =
      herd.speciesId === 'dairy_cow' && feedNeedPerHead > 0
        ? milkResponseToFeedKg(
            pastureFeedKgPerHead + reserveIntakePerHead,
            feedNeedPerHead,
            1,
          )
        : 1;
    const layerCycle =
      herd.speciesId === 'layer' && herd.poultryCycle !== undefined
        ? layerProductionFactor(herd)
        : null;
    const calibratedSpecies = CALIBRATED_SPECIES_BY_ID[herd.speciesId];
    const growthRatio =
      calibratedSpecies !== undefined &&
      GROWTH_RATIO[herd.speciesId] !== undefined
        ? SPECIES_LIFECYCLE_BASELINES[calibratedSpecies].feedConversionRatio
        : GROWTH_RATIO[herd.speciesId];
    // Graded warm-tank gate: the failure event warms the persisted tank
    // and milk scales with the graded dump share (non-dairy holds 3 C).
    const cooler = coolerForHerd(
      herd as HerdState & { cooler?: HerdCoolerState },
    );
    const tank = dairyTankTick({
      isDairy: herd.speciesId === 'dairy_cow',
      ...(herd.tankTempC === undefined
        ? {}
        : { priorTankTempC: herd.tankTempC }),
      coolerFailure,
      ambientC: runWx.tMaxC,
      coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0,
    });
    const tankTempC = tank.tankTempC;
    const tankDumpShareValue = tank.dumpShare;
    const updated = tick.updateLivestock(
      {
        ...herd,
        ...(diseaseAdvance.herd.disease === undefined
          ? {}
          : { disease: diseaseAdvance.herd.disease }),
        ...(diseaseAdvance.herd.vaccinations === undefined
          ? {}
          : { vaccinations: diseaseAdvance.herd.vaccinations }),
        head: headAfterFox,
        feedReserveKg: (herd.feedReserveKg ?? 0) + winterTopUpKg,
        feedReserveValueCents:
          (herd.feedReserveValueCents ?? 0) + winterTopUpCents,
        waterReserveL: herd.waterReserveL ?? 0,
        healthPct: Math.max(
          0,
          (herd.healthPct ?? 100) - deficiency * 1.5 - hazardHealthPenalty,
        ),
        productUnits: herd.productUnits ?? 0,
        manureKg: herd.manureKg ?? 0,
        conditionScore,
      },
      {
        feedKgPerHead:
          pastureFeedKgPerHead > 0
            ? Math.max(0, feedNeedPerHead - pastureFeedKgPerHead)
            : feedNeedPerHead,
        waterLPerHead:
          (animal.daily_water_l_per_head / 4) * (drought ? 1.5 : 1),
        mortalityRate:
          (night ? (0.05 / 365) * livestockCoverFactor : 0) +
          (night ? thermalMortality / 4 : 0) +
          (night ? diseaseMortality + mastitisMortality : 0) +
          (night ? conditionMortality / 4 : 0) +
          (night ? grazingMortality / 4 : 0) +
          (night ? (overstock * 0.005) / 365 : 0) +
          (night ? deficiency * 0.006 : 0) +
          (night ? neonatalMortality : 0) +
          (night ? hazardMortality : 0) +
          (night
            ? cohortDailyMortalityRate(
                herd.speciesId,
                herd.avgWeightKg ?? COHORT_START_WEIGHT_KG[herd.speciesId] ?? 0,
              )
            : 0) +
          dMortality,
        feedQuality,
        waterAvailability,
        healthPenalty: dHealth,
        stressLoad: Math.min(
          1,
          thermalHealthPenalty / 4 +
            (activeDisease?.severity ?? 0) +
            overstock * 0.25,
        ),
        productUnitsPerHead:
          herd.speciesId === 'dairy_cow' && tankDumpShareValue >= 1
            ? 0
            : herd.speciesId === 'dairy_cow' && dairyDryOffDue(lactationDay)
              ? 0
              : herd.speciesId === 'dairy_cow'
                ? (dailyMilkKg(
                    {
                      id: herd.id,
                      daysInMilk: lactationDay,
                      peakYieldKg: CALIBRATED_PEAK_YIELD_KG,
                      somaticCellCount: scc,
                      mastitisCases: mastitis,
                    },
                    milkings,
                  ) *
                    2.20462 *
                    missedMilkingFactor(Math.min(3, missed)) *
                    milkFeedFactor *
                    (1 - tankDumpShareValue) *
                    (herd.fedTMRUntilYear !== undefined &&
                    (herd.fedTMRUntilYear > context.completedClock.yearIndex ||
                      (herd.fedTMRUntilYear ===
                        context.completedClock.yearIndex &&
                        (herd.fedTMRUntilDay ?? 0) >=
                          context.completedClock.day))
                      ? 1.1
                      : 1) *
                    Math.max(0.4, 1 - 0.2 * mastitis) *
                    discipline.yieldMultiplier *
                    (wildlife ? 0.9 : 1)) /
                  4
                : layerCycle !== null
                  ? (animal.daily_product_units_per_head *
                      discipline.yieldMultiplier *
                      (wildlife ? 0.9 : 1) *
                      Math.min(
                        1,
                        layerCycle.layingHead / Math.max(1, headAfterFox),
                      ) *
                      layerCycle.multiplier) /
                    4
                  : (animal.daily_product_units_per_head *
                      discipline.yieldMultiplier *
                      (wildlife ? 0.9 : 1)) /
                    4,
        manureKgPerHead: animal.daily_manure_kg_per_head / 4,
        // NOTE (follow-up): manure handling labor cost is explicitly
        // not_modeled — the tick books manure kilograms only.
      },
    );
    const finalized = finalizeHerdTick({
      herd,
      updated,
      growthRatio,
      discipline,
      night,
      context,
      thermalHealthPenalty,
      diseaseHealthPenalty,
      overstock,
      grazingPenalty,
      rangeBonus,
      dHealth,
      dystocia,
      beddingShort,
      tankDumpShareValue,
      coolerFailure,
      tankTempC,
      nextDaysSinceBirth,
      notices,
      ledger,
      tick,
    });
    ledger = finalized.ledger;
    const { avgWeightKg, thermallyStressed } = finalized;
    // BCS trend buffer: appended at night only once seeded, so
    // untracked herds keep legacy state.
    const bcsHistory = nextBcsHistory({
      history: herd.conditionScoreHistory,
      conditionScore,
      head: headAfterFox,
      night,
    });
    const bcsHistorySpread =
      bcsHistory === undefined ? {} : { conditionScoreHistory: bcsHistory };
    const milkComponents = deriveMilkComponents({
      daysInMilk: lactationDay,
      scc: Math.round(scc),
      mastitisCases: mastitis,
    });
    const finalHerd = {
      ...herd,
      ...thermallyStressed,
      ...retainedWaterQuality,
      ...retainedMinerals,
      ...(nextDaysSinceBirth === undefined
        ? {}
        : { daysSinceBirth: nextDaysSinceBirth }),
      ...(avgWeightKg === undefined ? {} : { avgWeightKg }),
      ...bcsHistorySpread,
      ...(herd.speciesId === 'dairy_cow'
        ? {
            lactationDay,
            scc: Math.round(scc),
            mastitis,
            missedMilkings: missed,
            tankTempC,
            milkFatPct: milkComponents.fatPct,
            milkProteinPct: milkComponents.proteinPct,
            ...(night && tankDumpShareValue >= 1 ? { productUnits: 0 } : {}),
          }
        : {}),
      ...gestation,
      // Birth gain stacks on post-loss, post-mortality head; without
      // same-tick losses this equals the legacy calving head exactly.
      ...(calved ? { head: updated.head + birthGain } : {}),
      ...(dystocia?.calfLost === true ? { head: updated.head } : {}),
      ...(calved && dystocia?.calfLost !== true
        ? { newbornHead: Math.max(1, birthGain) }
        : {}),
    };
    const expireNewborn =
      !(calved && dystocia?.calfLost !== true) &&
      nextDaysSinceBirth !== undefined &&
      nextDaysSinceBirth > 3 &&
      herd.newbornHead !== undefined;
    const base = { ...finalHerd } as typeof finalHerd & {
      newbornHead?: number;
    };
    if (expireNewborn) delete base.newbornHead;
    // T7: care-less death writes run only under realism_v1 (index §1.6).
    const deaths = Math.max(0, headAfterFox - updated.head);
    const realismLedger = state.runConfig?.rulesetId === 'realism_v1';
    const withDeaths =
      night && deaths > 0 && (herd.care !== undefined || realismLedger)
        ? appendHerdMovement(base, {
            kind: 'death',
            head: deaths,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: base.premisesId ?? `PREM-${herd.id}`,
            note: 'overnight losses',
          })
        : base;
    if (!calved) return applyDetail(withDeaths, 0, 0);
    const withBirth = recordHerdBirth(
      withDeaths,
      context.completedClock,
      dystocia?.calfLost === true
        ? 0
        : Math.max(1, birthGain) * COLOSTRUM_LITRES_PER_CALF,
    );
    const calvedBase =
      dystocia?.calfLost === true
        ? appendHerdMovement(withBirth, {
            kind: 'death',
            head: 1,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
            note: 'calf lost to dystocia',
          })
        : appendHerdMovement(withBirth, {
            kind: 'birth',
            head: gestation.head ?? 1,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
            note: `calving recorded for ${herd.id}`,
          });
    return applyDetail(
      calvedBase,
      calved ? birthGain : 0,
      dystocia?.calfLost === true && calved ? birthGain : 0,
    );

    /** Applies livestock detail state; legacy `herd` returns untouched. */
    function applyDetail(
      base: HerdState,
      gain: number,
      stillborn: number,
    ): HerdState {
      if (livestockDetail === 'herd') return base;
      // Per-head gain scaling mirrors the herd feed-sufficiency math.
      const need =
        Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) *
        Math.max(1, headAfterFox);
      const advanced = advanceHerdDetail(base, detailGenetics, {
        seed,
        yearIndex: context.completedClock.yearIndex,
        day: context.completedClock.day,
        phase: context.completedClock.phase,
        night,
        detail: livestockDetail,
        diseaseActive: activeDisease !== undefined,
        newInfection: diseaseAdvance.newInfection !== null,
        birthGain: gain,
        stillborn,
        deaths,
        milkingsPerDay: milkings,
        ...(herd.breedingInputs?.sireId === undefined
          ? {}
          : { sireId: herd.breedingInputs.sireId }),
        feedShare:
          need <= 0
            ? 1
            : Math.min(
                1,
                (((herd.feedReserveKg ?? 0) + winterTopUpKg) * feedQuality) /
                  need,
              ),
      });
      detailGenetics = advanced.genetics;
      return advanced.herd;
    }
  })();
  tick.fields = fields;
  tick.inventory = inventory;
  tick.ledger = ledger;
  tick.detailGenetics = detailGenetics;
  return result;
}
