/**
 * Fixed-seed probe for stages 1 and 3 of the postharvest DON mycotoxin
 * sample-grade farmer lens (prompt 63): what the pre-sale readouts expose and
 * whether the storage index composes moisture, temperature, hours and field
 * DON from state.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/probes/probe-orientation-composition.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
  mycotoxinRiskContextForLot,
} from '../../../../src/farmbench/engine/drying.ts';
import {
  donAdjustedMycotoxinRisk,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

type LotOverrides = Record<string, unknown>;

function makeLot(overrides: LotOverrides = {}): FarmState['inventory'][number] {
  return {
    id: 'LOT-X',
    productId: 'winter_wheat',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 0,
    moisturePct: 14,
    grade: 'US No. 1',
    storageStructureId: 'BIN-X',
    storageQuality: {
      cropId: 'winter_wheat',
      handlingClass: 'grain',
      moisturePct: 14,
      storedYearIndex: 0,
      storedDay: 250,
      storageLossPct: 0,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(overrides: LotOverrides = {}): FarmState {
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day: 300,
      yearIndex: 0,
      phase: 'evening',
      ticks: (300 - 1) * 4 + 2,
    },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-X',
        name: 'Probe bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [makeLot(overrides)],
  } as FarmState;
}

const cases: Record<string, LotOverrides> = {
  hotWetDon: {
    moisturePct: 22,
    grainTemperatureC: 30,
    wetHoldingHours: 24,
    wetHoldingLimitHours: 72,
    donRiskPct: 60,
  },
  unrecordedTempBorderline: {
    moisturePct: 19,
    wetHoldingHours: 48,
    wetHoldingLimitHours: 72,
  },
  hotUnrecordedReadoutLag: {
    moisturePct: 18,
    grainTemperatureC: 40,
    wetHoldingHours: 24,
    wetHoldingLimitHours: 72,
  },
  coolDry: {
    moisturePct: 12,
    grainTemperatureC: 15,
    wetHoldingHours: 0,
    wetHoldingLimitHours: 0,
  },
};

const readouts: Record<string, unknown> = {};
for (const [label, overrides] of Object.entries(cases)) {
  const state = stateWith(overrides);
  const lot = state.inventory[0]!;
  const session = createSession({ ...run, state });
  const obs = await invokeTool(session, 'get_observation', {});
  const saleLot = (obs.data as { sales?: { saleableLots?: Record<string, unknown>[] } })
    ?.sales?.saleableLots?.[0] ?? null;
  const storage = await invokeTool(session, 'get_storage_status', {});
  const storageLot = (storage.data as { lots?: Record<string, unknown>[] })
    ?.lots?.[0] ?? null;
  const inventory = await invokeTool(session, 'get_inventory', {});
  const invRows = Array.isArray(inventory.data)
    ? (inventory.data as Record<string, unknown>[])
    : ((inventory.data as { lots?: Record<string, unknown>[] }).lots ?? []);
  const rawLot = invRows[0] ?? null;
  readouts[label] = {
    salesReadout: saleLot === null
      ? null
      : {
          moisturePct: saleLot['moisturePct'],
          grainTemperatureC: saleLot['grainTemperatureC'] ?? null,
          wetHoldingHours: saleLot['wetHoldingHours'],
          wetHoldingLimitHours: saleLot['wetHoldingLimitHours'],
          donRiskPct: saleLot['donRiskPct'],
          mycotoxinRiskIndex: saleLot['mycotoxinRiskIndex'],
          sampleGradeSuspected: saleLot['sampleGradeSuspected'],
          grade: saleLot['grade'],
        },
    storageReadout: storageLot === null
      ? null
      : {
          moisturePct: storageLot['moisturePct'],
          grainTemperatureC: storageLot['grainTemperatureC'] ?? null,
          grainTemperatureSource: storageLot['grainTemperatureSource'] ?? null,
          wetHoldingHours: storageLot['wetHoldingHours'],
          donRiskPct: storageLot['donRiskPct'] ?? null,
          mycotoxinRiskIndex: storageLot['mycotoxinRiskIndex'],
          sampleGradeSuspected: storageLot['sampleGradeSuspected'],
          status: storageLot['status'],
        },
    gateEffectiveGrade: effectiveGradeForLot(lot),
    rawLotDonRiskPct: rawLot?.['donRiskPct'] ?? null,
  };
}

// Stage 3: mycotoxinRiskIndex state composition and bounds.
const composition = {
  coolingZeroRisk: mycotoxinRiskIndex(12, 8, 0),
  moistureMonotonic: [14, 16, 18, 22].map((m) =>
    Number(mycotoxinRiskIndex(m, 25, 48).toFixed(2)),
  ),
  temperatureMonotonic: [5, 10, 20, 30, 40].map((t) =>
    Number(mycotoxinRiskIndex(20, t, 48).toFixed(2)),
  ),
  hoursMonotonic: [0, 12, 24, 48, 72].map((h) =>
    Number(mycotoxinRiskIndex(20, 20, h).toFixed(2)),
  ),
  boundedAtExtreme: mycotoxinRiskIndex(100, 70, 1_000),
  zeroBelowSafeMoisture: mycotoxinRiskIndex(14, 60, 1_000),
  donFloorOnCoolDry: mycotoxinRiskIndex(12, 15, 0, { donRiskPct: 75 }),
  donComposition: {
    floor: donAdjustedMycotoxinRisk(20, 80),
    neverInflatesClean: donAdjustedMycotoxinRisk(20, undefined),
    clampsHigh: donAdjustedMycotoxinRisk(10, 200),
  },
  profileContext: {
    wheatNoContext: mycotoxinRiskIndex(16, 30, 60),
    wheatWithCatalogProfile: mycotoxinRiskIndex(
      16,
      30,
      60,
      mycotoxinRiskContextForLot(
        makeLot({ moisturePct: 16, grainTemperatureC: 30, wetHoldingHours: 60 }),
      ),
    ),
    aerationEquilibriumCap: mycotoxinRiskIndex(22, 30, 48, {
      equilibriumMoisturePct: 13,
    }),
  },
};

console.log(JSON.stringify({ seed, readouts, composition }, null, 2));
