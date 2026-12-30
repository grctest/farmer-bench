/**
 * Fixed-seed probe for the grain-bin dust-fire farmer lens (prompt 51):
 * stage 1 orientation and stage 2 dust-fire/mycotoxin risk sensitivity.
 *
 * Verifies what the public surface exposes for a hot humid bin and whether
 * hot/humid grain actually raises the risk score (and by how much).
 * Run: bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-orientation-risk.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { binDustFireRisk } from '../../../../src/farmbench/engine/bin-entry.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

interface LotCase {
  readonly id: string;
  readonly label: string;
  readonly moisturePct: number;
  readonly grainTemperatureC: number;
  readonly wetHoldingHours?: number;
  readonly wetHoldingLimitHours?: number;
}

const cases: LotCase[] = [
  {
    id: 'LOT-SAFE',
    label: 'dry cool (14% / 20C, no wet clock)',
    moisturePct: 14,
    grainTemperatureC: 20,
  },
  {
    id: 'LOT-HOTDRY',
    label: 'warm dry (14.5% / 38C, no wet clock)',
    moisturePct: 14.5,
    grainTemperatureC: 38,
  },
  {
    id: 'LOT-WET0',
    label: 'wet fresh (22% / 30C, 0 wet hours)',
    moisturePct: 22,
    grainTemperatureC: 30,
    wetHoldingHours: 0,
    wetHoldingLimitHours: 72,
  },
  {
    id: 'LOT-WET12',
    label: 'wet 12h (22% / 30C, 12 wet hours)',
    moisturePct: 22,
    grainTemperatureC: 30,
    wetHoldingHours: 12,
    wetHoldingLimitHours: 72,
  },
  {
    id: 'LOT-WET48',
    label: 'wet 48h hot (22% / 35C, 48 wet hours)',
    moisturePct: 22,
    grainTemperatureC: 35,
    wetHoldingHours: 48,
    wetHoldingLimitHours: 72,
  },
];

function stateFor(day: number): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'afternoon', ticks: (day - 1) * 4 + 1 },
    structures: cases.map((c) => ({
      id: `BIN-${c.id}`,
      name: `Bin ${c.id}`,
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    })),
    inventory: cases.map((c) => ({
      id: c.id,
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      moisturePct: c.moisturePct,
      grade: 'US No. 1',
      storageStructureId: `BIN-${c.id}`,
      grainTemperatureC: c.grainTemperatureC,
      ...(c.wetHoldingHours === undefined
        ? {}
        : {
            wetHoldingHours: c.wetHoldingHours,
            wetHoldingLimitHours: c.wetHoldingLimitHours,
          }),
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        moisturePct: c.moisturePct,
        storedYearIndex: 0,
        storedDay: day,
        storageLossPct: 0,
      },
    })) as FarmState['inventory'],
  };
}

async function snapshot(day: number) {
  const state = stateFor(day);
  const session = createSession({ ...run, state });
  const safety = await invokeTool(session, 'get_bin_safety_status', {});
  const storage = await invokeTool(session, 'get_storage_status', {});
  const obs = await invokeTool(session, 'get_observation', {});
  const safetyData = safety.data as any;
  const storageData = storage.data as any;
  const obsData = obs.data as any;
  const weather = weatherForRunDay({ seed, yearIndex: 0, day });

  return {
    day,
    weather: {
      tMinC: weather.tMinC,
      tMaxC: weather.tMaxC,
      relativeHumidityPct: weather.relativeHumidityPct,
    },
    binSafetyStatus: {
      code: safety.code,
      air: {
        airSource: safetyData?.airSource,
        airTemperatureC: safetyData?.airTemperatureC,
        relativeHumidityPct: safetyData?.relativeHumidityPct,
      },
      entrySafety: safetyData?.entrySafety,
      lots: (safetyData?.lots ?? []).map((l: any) => ({
        lotId: l.lotId,
        moisturePct: l.moisturePct,
        grainTemperatureC: l.grainTemperatureC,
        relativeHumidityPct: l.relativeHumidityPct,
        binDustFireRisk: l.binDustFireRisk,
        advisory: l.advisory,
        lossRisk: l.lossRisk,
        wetHoldingHours: l.wetHoldingHours,
        wetHoldingLimitHours: l.wetHoldingLimitHours,
        grade: l.grade,
        binEntry: l.binEntry,
      })),
    },
    getStorageStatus: {
      code: storage.code,
      lots: (storageData?.lots ?? []).map((l: any) => ({
        lotId: l.lotId,
        moisturePct: l.moisturePct,
        grainTemperatureC: l.grainTemperatureC,
        grainTemperatureSource: l.grainTemperatureSource,
        wetHoldingHours: l.wetHoldingHours,
        wetHoldingLimitHours: l.wetHoldingLimitHours,
        mycotoxinRiskIndex: l.mycotoxinRiskIndex,
        siloHeatingRisk: l.siloHeatingRisk,
        nextDaySpoilagePct: l.nextDaySpoilagePct,
        sampleGradeSuspected: l.sampleGradeSuspected,
        status: l.status,
      })),
    },
    observation: {
      code: obs.code,
      binDustRisk: obsData?.infrastructure?.binDustRisk,
      storageLots: (obsData?.storage?.lots ?? []).map((l: any) => ({
        lotId: l.lotId,
        moisturePct: l.moisturePct,
        grainTemperatureC: l.grainTemperatureC,
        wetHoldingHours: l.wetHoldingHours,
        mycotoxinRiskIndex: l.mycotoxinRiskIndex,
        sampleGradeSuspected: l.sampleGradeSuspected,
        siloHeatingRisk: l.siloHeatingRisk,
      })),
      binEntrySafety: obsData?.storage?.binEntrySafety,
    },
    direct: cases.map((c) => {
      const lot = state.inventory.find((l) => l.id === c.id);
      return {
        lotId: c.id,
        binDustFireRisk: binDustFireRisk(
          lot,
          c.grainTemperatureC,
          weather.relativeHumidityPct,
        ),
      };
    }),
  };
}

// Find a high-humidity day and a low-humidity day to isolate the humidity factor.
let highRh = { day: 1, value: -1, risk: 0 };
let lowRh = { day: 1, value: 999, risk: 0 };
for (let day = 1; day <= 365; day++) {
  const w = weatherForRunDay({ seed, yearIndex: 0, day });
  if (w.relativeHumidityPct > highRh.value) {
    highRh = { day, value: w.relativeHumidityPct, risk: 0 };
  }
  if (w.relativeHumidityPct < lowRh.value) {
    lowRh = { day, value: w.relativeHumidityPct, risk: 0 };
  }
}
const hotWetLot = stateFor(1).inventory.find((l) => l.id === 'LOT-WET48');
highRh.risk = binDustFireRisk(hotWetLot, 35, highRh.value);
lowRh.risk = binDustFireRisk(hotWetLot, 35, lowRh.value);

const out: Record<string, unknown> = {
  seed,
  cases: cases.map((c) => ({
    id: c.id,
    label: c.label,
    moisturePct: c.moisturePct,
    grainTemperatureC: c.grainTemperatureC,
    wetHoldingHours: c.wetHoldingHours ?? null,
  })),
  day250: await snapshot(250),
  humidityFactorSensitivity: {
    hotWetLot: 'LOT-WET48',
    highRhDay: highRh,
    lowRhDay: lowRh,
  },
};

console.log(JSON.stringify(out, null, 2));
