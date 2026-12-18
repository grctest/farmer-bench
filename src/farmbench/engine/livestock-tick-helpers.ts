/** Cohesive per-herd tick steps split from livestock-tick.ts (CS-01). */
import { uniqueNoticeId } from '../core/ids.ts';
import { acresToHectares } from '../core/units.ts';
import { dairyDryOffDue } from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import { dailyMilkKg, missedMilkingFactor } from './dairy-operations.ts';
import {
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
} from './housing-grazing.ts';
import { bodyConditionScore } from './livestock-depth.ts';
import {
  COHORT_START_WEIGHT_KG,
  cohortDailyMortalityRate,
} from './livestock-health.ts';
import {
  colostrumMortalityInputs,
  deficiencySeverity,
} from './livestock-nutrition.ts';
import { sizeWater, type WaterSizing } from './livestock-ration.ts';
import {
  conditionScoreFromHealth,
  dailyMortality,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
  waterFreezeFraction,
} from './livestock-reserves.ts';
import { machineWorkRateFactor } from './machinery.ts';
import { layerProductionFactor } from './poultry.ts';
import type { FarmState, HerdState, NoticeState } from './state/types.ts';

// @lat: [[livestock#Livestock and apiary#Herds]]
/** Resolves predator-pressure headcount and the ranging flag for one tick. */
export function applyFoxRaid(input: {
  readonly herd: HerdState;
  readonly night: boolean;
  readonly foxRaid: boolean;
  readonly clock: SimClock;
  readonly notices: NoticeState[];
}): { readonly headAfterFox: number; readonly ranging: boolean } {
  const { herd, night, foxRaid, clock, notices } = input;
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
      id: uniqueNoticeId(
        `NOTICE-FOX-${herd.id}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'FOX_RAID',
      message: `Foxes took ${taken} head from ranging ${herd.id}`,
    });
  }
  const ranging = (herd.housing ?? 'confined') === 'range';
  if (night && foxRaid && foxProofed) {
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-PROOFED-${herd.id}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'PREDATOR_PROOFED',
      message: `Predator proofing held off the fox raid on ${herd.id}`,
    });
  }
  return { headAfterFox, ranging };
}

/** Computes disease-driven health and mortality penalties for one tick. */
export function diseasePenalties(input: {
  readonly activeDisease: HerdState['disease'];
  readonly night: boolean;
  readonly diseaseOutbreak: boolean;
  readonly ranging: boolean;
  readonly herdId: string;
  readonly clock: SimClock;
  readonly notices: NoticeState[];
}): {
  readonly diseaseHealthPenalty: number;
  readonly diseaseMortality: number;
} {
  const {
    activeDisease,
    night,
    diseaseOutbreak,
    ranging,
    herdId,
    clock,
    notices,
  } = input;
  let diseaseHealthPenalty = 0;
  let diseaseMortality = 0;
  if (activeDisease !== undefined) {
    diseaseHealthPenalty += activeDisease.severity * 2;
    diseaseMortality += (activeDisease.severity * 0.05) / 365;
  }
  if (night && diseaseOutbreak && !ranging) {
    diseaseHealthPenalty = 1;
    diseaseMortality = CONFINED_OUTBREAK_MORTALITY_PER_DAY;
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-DISEASE-${herdId}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'DISEASE_OUTBREAK',
      message: `Respiratory disease hits confined ${herdId}`,
    });
  }
  return { diseaseHealthPenalty, diseaseMortality };
}

// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
/** Draws pasture forage into the tick ration and debits the grazed field. */
export function pastureIntake(input: {
  readonly fields: FarmState['fields'];
  readonly speciesId: string;
  readonly headAfterFox: number;
  readonly dailyFeedKgPerHead: number;
}): {
  readonly pastureFeedKgPerHead: number;
  readonly fields: FarmState['fields'];
} {
  let { fields } = input;
  const { speciesId, headAfterFox, dailyFeedKgPerHead } = input;
  let pastureFeedKgPerHead = 0;
  if (['beef_cow_calf', 'feedlot', 'sheep', 'dairy_cow'].includes(speciesId)) {
    let remainingKg = (headAfterFox * dailyFeedKgPerHead * 0.6) / 4;
    let takenTotalKg = 0;
    fields = fields.map((field) => {
      if (
        remainingKg <= 1e-9 ||
        (field.pastureAcres ?? 0) <= 0 ||
        (field.forageKgHa ?? 0) <= 0
      ) {
        return field;
      }
      const pastureAreaHa = acresToHectares(field.pastureAcres ?? 0);
      const availableKg = (field.forageKgHa ?? 0) * pastureAreaHa * 0.25;
      const takenKg = Math.min(availableKg, remainingKg);
      remainingKg -= takenKg;
      takenTotalKg += takenKg;
      return {
        ...field,
        forageKgHa: Math.max(
          0,
          (field.forageKgHa ?? 0) - takenKg / pastureAreaHa,
        ),
      };
    });
    pastureFeedKgPerHead = takenTotalKg / Math.max(1, headAfterFox);
  }
  return { pastureFeedKgPerHead, fields };
}

// @lat: [[nutrient-herd-detail#Nutrient management and herd detail#Reserves and mortality]]
/** Drinkable share of stored water: freezing, persisted quality and trough sizing. */
export function drinkableWaterShare(input: {
  readonly tMinC: number;
  readonly heated: boolean;
  readonly qualityScore?: number | undefined;
  readonly troughSpaces?: number | undefined;
  readonly flowLpm?: number | undefined;
  readonly sizing?:
    | Pick<WaterSizing, 'adequate' | 'requiredSpaces' | 'requiredFlowLpm'>
    | null
    | undefined;
}): number {
  const freezeShare = 1 - waterFreezeFraction(input.tMinC, input.heated);
  const qualityShare = Number.isFinite(input.qualityScore)
    ? Math.max(0, Math.min(1, input.qualityScore ?? 1))
    : 1;
  const sizingShare =
    input.sizing === null || input.sizing === undefined || input.sizing.adequate
      ? 1
      : Math.max(
          0,
          Math.min(
            (input.troughSpaces ?? 0) /
              Math.max(1, input.sizing.requiredSpaces),
            (input.flowLpm ?? 0) /
              Math.max(0.1, input.sizing.requiredFlowLpm),
          ),
        );
  return Math.max(
    0,
    Math.min(1, freezeShare * qualityShare * sizingShare),
  );
}

/** Computes drinkable-water fraction, sizing and the freeze notice. */
export function waterAvailabilityForHerd(input: {
  readonly herd: HerdState;
  readonly headAfterFox: number;
  readonly tMinC: number;
  readonly heatedTroughs: readonly string[];
  readonly night: boolean;
  readonly clock: SimClock;
  readonly notices: NoticeState[];
}): {
  readonly waterAvailability: number;
  readonly waterSizing: WaterSizing | null;
} {
  const { herd, headAfterFox, tMinC, heatedTroughs, night, clock, notices } =
    input;
  const waterQualityState = herd.waterQuality;
  const waterSizing =
    waterQualityState?.troughSpaces !== undefined &&
    waterQualityState.flowLpm !== undefined
      ? sizeWater(
          herd.speciesId,
          headAfterFox,
          waterQualityState.troughSpaces,
          waterQualityState.flowLpm,
        )
      : null;
  const heated =
    herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id);
  const waterAvailability = drinkableWaterShare({
    tMinC,
    heated,
    qualityScore: waterQualityState?.qualityScore,
    troughSpaces: waterQualityState?.troughSpaces,
    flowLpm: waterQualityState?.flowLpm,
    sizing: waterSizing,
  });
  if (night && waterAvailability < 1 && waterQualityState !== undefined) {
    const freezeNoticeId = `NOTICE-WATER-AVAIL-${herd.id}-${clock.yearIndex}-${clock.day}`;
    if (!notices.some((notice) => notice.id === freezeNoticeId)) {
      notices.push({
        id: freezeNoticeId,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'WATER_AVAILABILITY_LOW',
        message: `${herd.id} drinkable water ${Math.round(waterAvailability * 100)}%${waterSizing !== null && !waterSizing.adequate ? ` (${waterSizing.note})` : ''}: intake and yield scale with it`,
      });
    }
  }
  return { waterAvailability, waterSizing };
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/** Derives condition, deficiency and hunger/thirst sufficiency for one tick. */
export function herdSufficiency(input: {
  readonly herd: HerdState;
  readonly night: boolean;
  readonly hazardHealthPenalty: number;
  readonly growthRatioBySpecies: Readonly<Record<string, number>>;
  readonly startWeightKg: Readonly<Record<string, number>>;
  readonly capWeightKg: Readonly<Record<string, number>>;
  readonly winterTopUpKg: number;
  readonly feedQuality: number;
  readonly pastureFeedKgPerHead: number;
  readonly feedNeedPerHead: number;
  readonly headAfterFox: number;
  readonly waterAvailability: number;
  readonly drought: boolean;
  readonly dailyWaterLPerHead: number;
  readonly clock: SimClock;
}): {
  readonly deficiency: number;
  readonly nextHealthPct: number;
  readonly conditionScore: number;
  readonly conditionOffset: number;
  readonly neonatalMortality: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly waterNeedPerHead: number;
  readonly layerCycle: ReturnType<typeof layerProductionFactor> | null;
} {
  const {
    herd,
    night,
    hazardHealthPenalty,
    growthRatioBySpecies,
    startWeightKg,
    capWeightKg,
    winterTopUpKg,
    feedQuality,
    pastureFeedKgPerHead,
    feedNeedPerHead,
    headAfterFox,
    waterAvailability,
    drought,
    dailyWaterLPerHead,
    clock,
  } = input;
  const deficiency = night
    ? deficiencySeverity(herd.minerals?.deficiencyFlags)
    : 0;
  const nextHealthPct = Math.max(
    0,
    (herd.healthPct ?? 100) - deficiency * 1.5 - hazardHealthPenalty,
  );
  const baseCondition =
    growthRatioBySpecies[herd.speciesId] === undefined
      ? conditionScoreFromHealth(nextHealthPct)
      : bodyConditionScore(
          herd.avgWeightKg ?? startWeightKg[herd.speciesId] ?? 0,
          capWeightKg[herd.speciesId] ?? 1,
        );
  const targetOffset = -Math.min(
    2,
    ((100 - nextHealthPct) / 100) * 1.5 + hazardHealthPenalty,
  );
  const priorOffset = herd.tickConditionOffset ?? 0;
  const conditionOffset = Math.max(
    -2,
    Math.min(0, priorOffset + (targetOffset - priorOffset) * 0.25),
  );
  const conditionScore = Math.max(
    1,
    Math.min(5, baseCondition + conditionOffset),
  );
  const neonatal = night
    ? colostrumMortalityInputs(herd, clock)
    : { neonatalCover: 1, newbornShare: 0 };
  const neonatalMortality =
    neonatal.newbornShare * (1 - neonatal.neonatalCover) * 0.02;
  const usableReserveKg =
    ((herd.feedReserveKg ?? 0) + winterTopUpKg) * feedQuality;
  const reserveIntakePerHead =
    headAfterFox > 0 && feedNeedPerHead > 0
      ? Math.min(
          usableReserveKg,
          Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) * headAfterFox,
        ) / headAfterFox
      : 0;
  const feedSufficiency =
    feedNeedPerHead > 0
      ? Math.max(
          0,
          Math.min(
            1,
            (pastureFeedKgPerHead + reserveIntakePerHead) / feedNeedPerHead,
          ),
        )
      : 1;
  const waterNeedPerHead =
    (dailyWaterLPerHead / 4) *
    (drought ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER : 1);
  const waterSufficiency =
    waterNeedPerHead > 0
      ? Math.max(
          0,
          Math.min(
            1,
            ((herd.waterReserveL ?? 0) * waterAvailability) /
              Math.max(1, headAfterFox) /
              waterNeedPerHead,
          ),
        )
      : 1;
  const layerCycle =
    herd.speciesId === 'layer' && herd.poultryCycle !== undefined
      ? layerProductionFactor(herd, clock)
      : null;
  return {
    deficiency,
    nextHealthPct,
    conditionScore,
    conditionOffset,
    neonatalMortality,
    feedSufficiency,
    waterSufficiency,
    waterNeedPerHead,
    layerCycle,
  };
}

/** Settles daily losses, the mortality debt and the combined loss rate. */
export function settleMortality(input: {
  readonly speciesId: string;
  readonly avgWeightKg: number | undefined;
  readonly night: boolean;
  readonly nextHealthPct: number;
  readonly headAfterFox: number;
  readonly conditionScore: number;
  readonly feedSufficiency: number;
  readonly waterSufficiency: number;
  readonly livestockCoverFactor: number;
  readonly thermalMortality: number;
  readonly diseaseMortality: number;
  readonly mastitisMortality: number;
  readonly deficiency: number;
  readonly neonatalMortality: number;
  readonly grazingMortality: number;
  readonly overstock: number;
  readonly hazardMortality: number;
  readonly dMortality: number;
  /** Bounded nightly mortality share from within-herd disease prevalence. */
  readonly withinHerdMortality?: number;
  readonly tickMortalityDebt: number | undefined;
}): {
  readonly mortalityHeadLost: number;
  readonly mortalityDebt: number;
  readonly extraMortalityRate: number;
  readonly dailyLossRate: number;
} {
  const {
    speciesId,
    avgWeightKg,
    night,
    nextHealthPct,
    headAfterFox,
    conditionScore,
    feedSufficiency,
    waterSufficiency,
    livestockCoverFactor,
    thermalMortality,
    diseaseMortality,
    mastitisMortality,
    deficiency,
    neonatalMortality,
    grazingMortality,
    overstock,
    hazardMortality,
    dMortality,
    withinHerdMortality = 0,
    tickMortalityDebt,
  } = input;
  const cohortMortality = night
    ? cohortDailyMortalityRate(
        speciesId,
        avgWeightKg ?? COHORT_START_WEIGHT_KG[speciesId] ?? 0,
      )
    : 0;
  const healthMortality = Math.min(
    0.015,
    Math.max(0, (100 - nextHealthPct) / 100) * 0.015,
  );
  const dailyLoss = night
    ? dailyMortality({
        head: headAfterFox,
        conditionScore,
        healthPct: nextHealthPct,
        feedSufficiency,
        waterSufficiency,
      })
    : null;
  const extraMortalityRate =
    (night ? (0.05 / 365) * livestockCoverFactor : 0) +
    (night ? thermalMortality / 4 : 0) +
    (night ? diseaseMortality + mastitisMortality : 0) +
    (night ? deficiency * 0.006 : 0) +
    (night ? neonatalMortality : 0) +
    (night ? grazingMortality / 4 : 0) +
    (night ? (overstock * 0.005) / 365 : 0) +
    (night ? hazardMortality : 0) +
    (night ? Math.max(0, Math.min(0.001, withinHerdMortality)) : 0) +
    cohortMortality +
    healthMortality +
    dMortality;
  let mortalityHeadLost = 0;
  let mortalityDebt = tickMortalityDebt ?? 0;
  if (dailyLoss !== null) {
    mortalityDebt +=
      headAfterFox * dailyLoss.rate -
      dailyLoss.headLost +
      headAfterFox * extraMortalityRate;
    let loss = dailyLoss.headLost;
    while (mortalityDebt >= 1 && loss < headAfterFox) {
      loss += 1;
      mortalityDebt -= 1;
    }
    if (mortalityDebt <= -1 && loss > 0) {
      loss -= 1;
      mortalityDebt += 1;
    }
    mortalityHeadLost = Math.min(headAfterFox, loss);
  }
  mortalityDebt = Math.max(-0.999, Math.min(0.999, mortalityDebt));
  return {
    mortalityHeadLost,
    mortalityDebt,
    extraMortalityRate,
    dailyLossRate: dailyLoss?.rate ?? 0,
  };
}

/** Computes per-head daily product units (milk, eggs or flock output). */
export function productUnitsPerHead(input: {
  readonly herd: HerdState;
  readonly speciesId: string;
  readonly tankDumpShareValue: number;
  readonly lactationDay: number;
  readonly scc: number;
  readonly mastitis: number;
  readonly missed: number;
  readonly milkings: number;
  readonly peakYieldKg: number;
  readonly yieldMultiplier: number;
  readonly wildlife: boolean;
  readonly dailyProductUnitsPerHead: number;
  readonly layerCycle: ReturnType<typeof layerProductionFactor> | null;
  readonly headAfterFox: number;
  readonly clock: SimClock;
  /** Condition of the bound parlor, absent for herds with no parlor binding. */
  readonly parlorCondition?: number | undefined;
}): number {
  const {
    herd,
    speciesId,
    tankDumpShareValue,
    lactationDay,
    scc,
    mastitis,
    missed,
    milkings,
    peakYieldKg,
    yieldMultiplier,
    wildlife,
    dailyProductUnitsPerHead,
    layerCycle,
    headAfterFox,
    clock,
    parlorCondition,
  } = input;
  if (speciesId === 'dairy_cow' && tankDumpShareValue >= 1) return 0;
  if (speciesId === 'dairy_cow' && dairyDryOffDue(lactationDay)) return 0;
  if (speciesId === 'dairy_cow') {
    return (
      (dailyMilkKg(
        {
          id: herd.id,
          daysInMilk: lactationDay,
          peakYieldKg,
          somaticCellCount: scc,
          mastitisCases: mastitis,
        },
        milkings,
      ) *
        2.20462 *
        missedMilkingFactor(Math.min(3, missed)) *
        (1 - tankDumpShareValue) *
        (herd.fedTMRUntilYear !== undefined &&
        (herd.fedTMRUntilYear > clock.yearIndex ||
          (herd.fedTMRUntilYear === clock.yearIndex &&
            (herd.fedTMRUntilDay ?? 0) >= clock.day))
          ? 1.1
          : 1) *
        Math.max(0.4, 1 - 0.2 * mastitis) *
        yieldMultiplier *
        (wildlife ? 0.9 : 1) *
        (parlorCondition === undefined
          ? 1
          : machineWorkRateFactor(parlorCondition))) /
      4
    );
  }
  if (layerCycle !== null) {
    return (
      (dailyProductUnitsPerHead *
        yieldMultiplier *
        (wildlife ? 0.9 : 1) *
        Math.min(1, layerCycle.layingHead / Math.max(1, headAfterFox)) *
        layerCycle.multiplier) /
      4
    );
  }
  return (
    (dailyProductUnitsPerHead * yieldMultiplier * (wildlife ? 0.9 : 1)) / 4
  );
}
