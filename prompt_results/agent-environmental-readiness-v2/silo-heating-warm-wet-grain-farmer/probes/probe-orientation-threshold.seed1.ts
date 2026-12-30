/**
 * Fixed-seed probe for the silo-heating warm-wet-grain lens (prompt 66).
 * Stages 1-2: does the storage readout expose lot moisture, grain temperature,
 * wet-holding hours and the heating flag before the Night pass, and does the
 * predicate apply the shared grain gate plus the lower oilseed gate?
 *
 * Uses the public dispatcher (`get_storage_status`, `get_observation`) on seed 1.
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-orientation-threshold.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  siloHeatingRisk,
  siloHeatingRiskLots,
  SILO_HEATING_GRAIN_THRESHOLDS,
  SILO_HEATING_OILSEED_THRESHOLDS,
} from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });

function makeLot(
  id: string,
  productId: string,
  overrides: Record<string, unknown>,
): FarmState['inventory'][number] {
  return {
    id,
    productId,
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    storageStructureId: 'BIN-66',
    storageQuality: {
      cropId: productId,
      handlingClass: productId === 'canola' ? 'oilseed' : 'grain',
      moisturePct: 22,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

const lots = [
  // Grain at risk: 22% > 20, recorded 25 C > 20, 30 h > 24.
  makeLot('LOT-GRAIN-WET', 'corn', {
    moisturePct: 22,
    grainTemperatureC: 25,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  }),
  // Grain with no recorded grain temperature (provisional 25 C fallback).
  // 22% > 20, 30 h > 24 -> heating flag true only because of the fallback.
  makeLot('LOT-GRAIN-UNMEASURED', 'corn', {
    moisturePct: 22,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
  }),
  // Oilseed borderline: 18% / 18 C / 18 h fires the oilseed gate only.
  makeLot('LOT-OILSEED', 'canola', {
    moisturePct: 18,
    grainTemperatureC: 18,
    wetHoldingHours: 18,
    wetHoldingLimitHours: 48,
    storageQuality: {
      cropId: 'canola',
      handlingClass: 'oilseed',
      moisturePct: 18,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
  }),
  // Dry control: no wet clock, below every gate.
  makeLot('LOT-DRY', 'corn', {
    moisturePct: 14,
    grainTemperatureC: 20,
  }),
];

const state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
  structures: [
    ...run.state.structures,
    {
      id: 'BIN-66',
      name: 'Probe bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
  inventory: lots,
};
const session = createSession({ ...run, state });

const storageStatus = await invokeTool(session, 'get_storage_status', {});
const observation = await invokeTool(session, 'get_observation', {});

const obs = observation.data as any;
const storageLots = (obs.storage?.lots ?? obs.storageLots ?? []) as any[];
const observedByLot = new Map(storageLots.map((lot: any) => [lot.lotId, lot]));

const summary = {
  seed,
  clock: session.run.state.clock,
  thresholds: {
    grain: SILO_HEATING_GRAIN_THRESHOLDS,
    oilseed: SILO_HEATING_OILSEED_THRESHOLDS,
  },
  directRisk: {
    grainAt22_25C_30h: siloHeatingRisk(22, 25, 30, false),
    oilseedAt18_18C_18h_asOilseed: siloHeatingRisk(18, 18, 18, true),
    oilseedAt18_18C_18h_asGrain: siloHeatingRisk(18, 18, 18, false),
    grainAt20_20C_24h: siloHeatingRisk(20, 20, 24, false),
    grainAt20_1_20_1_24_1: siloHeatingRisk(20.1, 20.1, 24.1, false),
  },
  siloHeatingRiskLotsAt25C: siloHeatingRiskLots(
    session.run.state.inventory,
    25,
  ),
  storageStatusCode: storageStatus.code,
  storageStatusLots: (storageStatus.data as any).lots,
  storageStatusProvisional:
    (storageStatus.data as any).provisionalGrainTemperatureC,
  storageStatusBasis: (storageStatus.data as any).grainTemperatureBasis,
  observationCode: observation.code,
  observationStorageKeys: obs.storage === undefined ? null : Object.keys(obs.storage),
  observationLots: storageLots,
  observationHeatingRiskSummary: obs.storage?.grain?.heating ?? null,
  observationStructureRisk:
    obs.storage?.structures === undefined
      ? null
      : (obs.storage.structures as any[]).map((s) => ({
          id: s.id,
          status: s.status,
          riskSummary: s.riskSummary ?? null,
        })),
  observationLotByLot: Object.fromEntries(
    lots.map((lot) => [lot.id, observedByLot.get(lot.id) ?? null]),
  ),
};
console.log(JSON.stringify(summary, null, 2));
