/** Winter ration, starvation, smoke-taint, and honey-storage settlement for one colony. */

import {
  advanceHoneyStorage,
  apiaryStorageQuality,
  HONEY_STORAGE_DEFAULTS,
  smokeHoneyTaintRisk,
} from './apiary-quality.ts';
import type { ApiaryState, ColonyState } from './bees.ts';
import { beeFeedTicksRemaining } from './operational-rule-helpers.ts';
import type { weatherForRunDay } from './weather.ts';

// @lat: [[livestock#Livestock and apiary#Apiary#Winter ration and honey storage]]
/** Settles one colony's winter reserve, starvation, taint, and honey lot. */
export function settleApiaryWinterAndStorage(input: {
  readonly day: number;
  readonly night: boolean;
  readonly colony: ColonyState;
  readonly entry: ApiaryState;
  readonly syrupReserveKg: number;
  readonly winterFeedDeficitKg: number;
  readonly starvationTicks: number;
  readonly calibratedRationKg: number;
  readonly winterPhaseCount: number;
  readonly inNectarSeason: boolean;
  readonly smokeIndex: number;
  readonly wx: ReturnType<typeof weatherForRunDay>;
  readonly blooming: boolean;
  readonly nectarSeasonStartDay: number;
  readonly bloomActive: boolean;
  readonly starvationGraceTicks: number;
  readonly starvationHealthPerTick: number;
  readonly smokeTaintOnsetIndex: number;
  readonly smokeTaintMitigationPct?: number | undefined;
}) {
  const {
    day,
    night,
    entry,
    syrupReserveKg,
    calibratedRationKg,
    winterPhaseCount,
    inNectarSeason,
    smokeIndex,
    wx,
    blooming,
    nectarSeasonStartDay,
    bloomActive,
    starvationGraceTicks,
    starvationHealthPerTick,
    smokeTaintOnsetIndex,
    smokeTaintMitigationPct,
  } = input;
  let colony = input.colony;
  let winterFeedDeficitKg = input.winterFeedDeficitKg;
  let starvationTicks = input.starvationTicks;
  const assessAutumnDeficit = day === 365 && night;
  const assessSpringDeficit = day === nectarSeasonStartDay && night;
  if (assessAutumnDeficit || assessSpringDeficit) {
    const shortfallFraction = Math.min(
      1,
      winterFeedDeficitKg / calibratedRationKg,
    );
    colony = {
      ...colony,
      healthPct: Math.max(0, colony.healthPct - shortfallFraction * 100),
      population: Math.round(colony.population * (1 - shortfallFraction)),
    };
    winterFeedDeficitKg = 0;
    starvationTicks = 0;
  }

  const dailyRationKg = (calibratedRationKg / winterPhaseCount) * 4;
  const feedEtaTicks = beeFeedTicksRemaining(
    colony.honeyKg + syrupReserveKg,
    dailyRationKg,
  );
  if (
    !inNectarSeason &&
    feedEtaTicks <= 0 &&
    starvationTicks < starvationGraceTicks
  ) {
    starvationTicks += 1;
    colony = {
      ...colony,
      healthPct: Math.max(0, colony.healthPct - starvationHealthPerTick),
      population: Math.max(0, Math.round(colony.population * 0.998)),
    };
  }

  let smokeTaintPct = Math.max(
    0,
    (entry.smokeTaintPct ?? 0) - Math.max(0, smokeTaintMitigationPct ?? 0),
  );
  if (smokeIndex >= smokeTaintOnsetIndex) {
    smokeTaintPct = Math.min(
      100,
      smokeTaintPct + smokeHoneyTaintRisk(smokeIndex, 1 / 4),
    );
    colony = {
      ...colony,
      healthPct: Math.max(
        0,
        colony.healthPct - ((smokeIndex - smokeTaintOnsetIndex) * 0.01) / 4,
      ),
    };
  }
  const ambientHumidity = wx.relativeHumidityPct ?? 55;
  // The storage clock only runs while a colony holds honey: empty months must
  // not age the honey harvested later, so zero honey resets the counter.
  const honeyPresent = colony.honeyKg > 0;
  const storage = advanceHoneyStorage({
    storageTempC: entry.storageTempC ?? HONEY_STORAGE_DEFAULTS.tempC,
    storageHumidityPct:
      entry.storageHumidityPct ?? HONEY_STORAGE_DEFAULTS.humidityPct,
    storageDays: honeyPresent ? (entry.storageDays ?? 0) : 0,
    ambientHumidityPct: ambientHumidity,
    ambientTempC: wx.tMaxC,
    day,
    advanceDay: night && honeyPresent,
  });
  const { tempC: storageTempC, humidityPct: storageHumidityPct } = storage;
  const storageDays = storage.days;
  const honeyMoisturePct =
    entry.honeyMoisturePct ??
    Math.max(14, Math.min(24, 15 + (ambientHumidity - 50) * 0.08));
  const honeyFloralPurityPct =
    entry.honeyFloralPurityPct ?? (blooming ? 92 : bloomActive ? 88 : 80);
  const stored = apiaryStorageQuality({
    moisturePct: honeyMoisturePct,
    floralPurityPct: honeyFloralPurityPct,
    smokeTaintPct,
    tempC: storageTempC,
    humidityPct: storageHumidityPct,
    days: storageDays,
  });
  return {
    colony,
    winterFeedDeficitKg,
    starvationTicks,
    feedEtaTicks,
    smokeTaintPct,
    storageTempC,
    storageHumidityPct,
    storageDays,
    honeyMoisturePct,
    honeyFloralPurityPct,
    stored,
  };
}
