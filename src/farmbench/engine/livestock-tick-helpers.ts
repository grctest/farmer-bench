/** Cohesive per-herd tick steps split from livestock-tick.ts (CS-01). */
import { uniqueNoticeId } from '../core/ids.ts';
import { acresToHectares } from '../core/units.ts';
import {
  CALIBRATED_DISEASE_RESPONSE,
  dairyDryOffDue,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import { dailyMilkKg, missedMilkingFactor } from './dairy-operations.ts';
import { HOUSING_GUIDE_MATRIX, type HousingKind } from './housing.ts';
import { CONFINED_OUTBREAK_MORTALITY_PER_DAY } from './housing-grazing.ts';
import { SPECIES_GROWTH_CURVES } from './livestock-growth.ts';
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
import {
  layerProductionFactor,
  UNREGISTERED_LAYER_YIELD_MULTIPLIER,
} from './poultry.ts';
import type { FarmState, HerdState, NoticeState } from './state/types.ts';

// @lat: [[livestock#Livestock and apiary#Herds]]
/** Resolves predator-pressure headcount and the ranging flag for one tick. */
export function applyFoxRaid(input: {
  readonly herd: HerdState;
  readonly night: boolean;
  readonly foxRaid: boolean;
  readonly clock: SimClock;
  readonly notices: NoticeState[];
  /** Resolved housing kind; its matrix row owns the nightly take share. */
  readonly housingKind?: HousingKind;
}): { readonly headAfterFox: number; readonly ranging: boolean } {
  const { herd, night, foxRaid, clock, notices } = input;
  let headAfterFox = herd.head;
  const foxProofed = herd.predatorProofed === true;
  const housingKind =
    input.housingKind ??
    (herd.housing === 'range' ? 'freerange' : 'confinement');
  if (
    night &&
    foxRaid &&
    (herd.speciesId === 'layer' || herd.speciesId === 'broiler') &&
    (herd.housing ?? 'confined') === 'range' &&
    !foxProofed
  ) {
    const taken = Math.max(
      1,
      Math.ceil(
        herd.head *
          HOUSING_GUIDE_MATRIX[housingKind].predationTakeSharePerNight,
      ),
    );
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
  /** Resolved housing kind; its matrix row owns outbreak mortality. */
  readonly housingKind?: HousingKind;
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
    diseaseMortality =
      input.housingKind === undefined
        ? CONFINED_OUTBREAK_MORTALITY_PER_DAY
        : HOUSING_GUIDE_MATRIX[input.housingKind].diseaseMortalityPerDay;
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
  // Calibrated poultry HPAI is a catastrophic die-off: a severity-1 outbreak
  // applies the published acute mortality share instead of the generic 14-day
  // quarantine curve so the flock cannot quietly keep laying through it.
  if (
    night &&
    activeDisease !== undefined &&
    activeDisease.pathogen === 'high_path_ai' &&
    activeDisease.severity >= 1
  ) {
    diseaseHealthPenalty = Math.max(diseaseHealthPenalty, 2);
    diseaseMortality = Math.max(
      diseaseMortality,
      CALIBRATED_DISEASE_RESPONSE.poultryHpai.acuteMortalityPerDay,
    );
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-HPAI-SURGE-${herdId}-${clock.yearIndex}-${clock.day}`,
        notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'HPAI_MORTALITY_SURGE',
      message: `${herdId} high-pathogenicity avian influenza: acute flock mortality surge`,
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
    const remainingKg = (headAfterFox * dailyFeedKgPerHead * 0.6) / 4;
    if (remainingKg > 1e-9) {
      // Debit every eligible field in proportion to its standing grazeable
      // forage so a second pasture field never dilutes the stocking density
      // without also carrying its share of the herd's intake.
      const availableByField = fields.map((field) => {
        if ((field.pastureAcres ?? 0) <= 0 || (field.forageKgHa ?? 0) <= 0) {
          return 0;
        }
        const pastureAreaHa = acresToHectares(field.pastureAcres ?? 0);
        return (field.forageKgHa ?? 0) * pastureAreaHa * 0.25;
      });
      const totalAvailableKg = availableByField.reduce(
        (total, available) => total + available,
        0,
      );
      if (totalAvailableKg > 1e-9) {
        const takenTotalKg = Math.min(totalAvailableKg, remainingKg);
        fields = fields.map((field, index) => {
          const available = availableByField[index] ?? 0;
          if (available <= 1e-9) return field;
          const pastureAreaHa = acresToHectares(field.pastureAcres ?? 0);
          const takenKg = takenTotalKg * (available / totalAvailableKg);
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
    }
  }
  return { pastureFeedKgPerHead, fields };
}

/**
 * Draws daily pasture forage from the herd's own persisted paddock. Same
 * per-tick intake shape as `pastureIntake` (25% bite, 60% of need), but the
 * assigned paddock is the only forage store the herd can actually reach.
 */
export function paddockPastureIntake<
  P extends { readonly acres: number; readonly forageKgHa: number },
>(input: {
  readonly paddock: P;
  readonly speciesId: string;
  readonly headAfterFox: number;
  readonly dailyFeedKgPerHead: number;
}): {
  readonly pastureFeedKgPerHead: number;
  readonly paddock: P;
} {
  const { paddock, speciesId, headAfterFox, dailyFeedKgPerHead } = input;
  if (!['beef_cow_calf', 'feedlot', 'sheep', 'dairy_cow'].includes(speciesId)) {
    return { pastureFeedKgPerHead: 0, paddock };
  }
  const pastureAreaHa = acresToHectares(paddock.acres);
  if (!(pastureAreaHa > 0) || !(paddock.forageKgHa > 0)) {
    return { pastureFeedKgPerHead: 0, paddock };
  }
  const remainingKg = (headAfterFox * dailyFeedKgPerHead * 0.6) / 4;
  if (remainingKg <= 1e-9) {
    return { pastureFeedKgPerHead: 0, paddock };
  }
  const availableKg = paddock.forageKgHa * pastureAreaHa * 0.25;
  const takenKg = Math.min(availableKg, remainingKg);
  return {
    pastureFeedKgPerHead: takenKg / Math.max(1, headAfterFox),
    paddock: {
      ...paddock,
      forageKgHa: Math.max(0, paddock.forageKgHa - takenKg / pastureAreaHa),
    },
  };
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
            (input.flowLpm ?? 0) / Math.max(0.1, input.sizing.requiredFlowLpm),
          ),
        );
  return Math.max(0, Math.min(1, freezeShare * qualityShare * sizingShare));
}

/** Computes drinkable-water fraction, sizing and the freeze notice. */
export function waterAvailabilityForHerd(input: {
  readonly herd: HerdState;
  readonly headAfterFox: number;
  readonly tMinC: number;
  readonly heated: boolean;
  readonly night: boolean;
  readonly clock: SimClock;
  readonly notices: NoticeState[];
}): {
  readonly waterAvailability: number;
  readonly waterSizing: WaterSizing | null;
} {
  const { herd, headAfterFox, tMinC, heated, night, clock, notices } = input;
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
        enablingTool: 'manage_water_ops',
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
  // Body condition tracks health, not growth progress: a healthy young
  // broiler or feedlot animal carries full condition while it is still
  // growing, so weight-based progress never reads as emaciation.
  const baseCondition = conditionScoreFromHealth(nextHealthPct);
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

/** Daily mortality rate for a herd at its published lifespan. */
export const SENILITY_DAILY_MORTALITY = 0.002;
/** Additional nightly mortality per 30 days aged past the lifespan. */
export const SENILITY_RAMP_PER_30_DAYS = 0.0005;
/** Upper bound on the senility mortality share so it can never dominate. */
export const SENILITY_MORTALITY_CAP = 0.02;

/** Settles daily losses, the mortality debt and the combined loss rate. */
export function settleMortality(input: {
  readonly speciesId: string;
  readonly avgWeightKg: number | undefined;
  /** Recorded herd age in days; absence keeps the legacy age-free rate. */
  readonly ageDays?: number | undefined;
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
  /** Density ratio 0..2 fed to the daily-mortality crowding band. */
  readonly overcrowding?: number;
  /** Thermal load score (>0.5 prices the daily-mortality thermal band). */
  readonly thermalStress?: number;
  /** Active disease severity 0..1 fed to the daily-mortality disease band. */
  readonly diseaseSeverity?: number;
  /** Age class fed to the daily-mortality young/aged stock band. */
  readonly ageClass?: 'young' | 'adult' | 'old';
}): {
  readonly mortalityHeadLost: number;
  readonly mortalityDebt: number;
  readonly extraMortalityRate: number;
  readonly dailyLossRate: number;
} {
  const {
    speciesId,
    avgWeightKg,
    ageDays,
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
    overcrowding,
    thermalStress,
    diseaseSeverity,
    ageClass,
  } = input;
  const cohortMortality = night
    ? cohortDailyMortalityRate(
        speciesId,
        avgWeightKg ?? COHORT_START_WEIGHT_KG[speciesId] ?? 0,
      )
    : 0;
  // Old-age senility mortality applies only when a recorded age reaches the
  // species' published lifespan, so immature/mid-life herds keep their exact
  // legacy rate and an un-aged herd is never silently aged out.
  const lifespanDays = SPECIES_GROWTH_CURVES[speciesId]?.lifespanDays;
  const senilityMortality =
    night &&
    ageDays !== undefined &&
    lifespanDays !== undefined &&
    ageDays >= lifespanDays
      ? Math.min(
          SENILITY_MORTALITY_CAP,
          SENILITY_DAILY_MORTALITY +
            Math.floor((ageDays - lifespanDays) / 30) *
              SENILITY_RAMP_PER_30_DAYS,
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
        ...(overcrowding === undefined ? {} : { overcrowding }),
        ...(thermalStress === undefined ? {} : { thermalStress }),
        ...(diseaseSeverity === undefined ? {} : { diseaseSeverity }),
        ...(ageClass === undefined ? {} : { ageClass }),
      })
    : null;
  const extraMortalityRate =
    (night ? (0.05 / 365) * livestockCoverFactor : 0) +
    (night ? thermalMortality : 0) +
    (night ? diseaseMortality + mastitisMortality : 0) +
    (night ? deficiency * 0.006 : 0) +
    (night ? neonatalMortality : 0) +
    (night ? grazingMortality / 4 : 0) +
    (night ? (overstock * 0.005) / 365 : 0) +
    (night ? hazardMortality : 0) +
    (night ? Math.max(0, Math.min(0.001, withinHerdMortality)) : 0) +
    senilityMortality +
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
  // A flock carrying high-pathogenicity avian influenza produces no saleable
  // output until it is depopulated; an infected hen cannot keep laying.
  if (herd.disease?.pathogen === 'high_path_ai') return 0;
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
  // Unregistered layer flocks run the legacy head-count accrual with no
  // lighting/shell/lifecycle tracking, so that baseline carries a published
  // yield dock. Registering the poultry program is never the losing choice.
  const unregisteredLayerFactor =
    speciesId === 'layer' ? UNREGISTERED_LAYER_YIELD_MULTIPLIER : 1;
  return (
    (dailyProductUnitsPerHead *
      yieldMultiplier *
      (wildlife ? 0.9 : 1) *
      unregisteredLayerFactor) /
    4
  );
}
