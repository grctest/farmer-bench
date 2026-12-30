/**
 * Stage 1 orientation probe (seed 1): what does the lot readout expose about
 * a held pumpkin lot BEFORE a sale decision — holding time, clamp condition
 * and projected grade?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/probes/probe-orientation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  HARVEST_DAY,
  SEED,
  PUMPKIN_LOT_ID,
  makeProduceLot,
  runNightTick,
  sessionWithLot,
  summarizeLot,
  invoke,
} from './produce-probe-helpers.ts';

function storageLotRow(obsData: Record<string, unknown>): Record<string, unknown> | null {
  const storage = obsData['storage'] as Record<string, unknown> | undefined;
  const rows = (storage?.['lots'] ?? []) as Array<Record<string, unknown>>;
  return rows.find((row) => row['lotId'] === PUMPKIN_LOT_ID) ?? null;
}

const catalog = await loadCatalogBundle();
const session = await sessionWithLot(catalog, makeProduceLot({ storedDay: HARVEST_DAY }), HARVEST_DAY + 1, 'morning');
// Hold five nights at the in-band catalog midpoint so the lot carries real loss.
for (let day = HARVEST_DAY + 1; day <= HARVEST_DAY + 5; day += 1) {
  runNightTick(session, day);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: { ...session.run.state.clock, yearIndex: 0, day: day + 1, phase: 'morning', ticks: day * 4 },
    },
  };
}

const obs = await invoke(session, 'get_observation', {});
const obsData = (obs.data ?? {}) as Record<string, unknown>;
const storage = (obsData['storage'] ?? {}) as Record<string, unknown>;
const row = storageLotRow(obsData);
const obsTopKeys = Object.keys(obsData);
const storageKeys = Object.keys(storage);
const rowKeys = row === null ? [] : Object.keys(row);

const status = await invoke(session, 'get_storage_status', { lotId: PUMPKIN_LOT_ID });
const statusData = (status.data ?? {}) as Record<string, unknown>;
const statusLots = (statusData['lots'] ?? []) as Array<Record<string, unknown>>;
const statusRoot = (statusData['rootLots'] ?? []) as Array<Record<string, unknown>>;
const statusFlower = (statusData['flowerLots'] ?? []) as Array<Record<string, unknown>>;
const statusProduce = (statusData['produceLots'] ?? []) as Array<Record<string, unknown>>;

// The only place a projected grade is published: the hold_produce write response.
const hold = await invoke(session, 'hold_produce', {
  lotId: PUMPKIN_LOT_ID,
  temperatureC: 11.5,
  relativeHumidityPct: 72.5,
});

const lotAfterHold = session.run.state.inventory.find((entry) => entry.id === PUMPKIN_LOT_ID);

const out = {
  seed: SEED,
  flow: 'harvest day 280 -> 5 Night holds -> readout on morning of day 286',
  orientationReadout: {
    observationStorageLotRow: row,
    observationStorageLotRowKeys: rowKeys,
    observationStorageKeys: storageKeys,
    observationTopLevelKeysWithHoldingOrProduce: obsTopKeys.filter((key) =>
      /holding|produce|storage/i.test(key),
    ),
    observationHasProjectedProduceGrade: rowKeys.some((key) => /project/i.test(key)),
    observationHasHoldingHours: rowKeys.some((key) => /hours/i.test(key)),
    observationHasClampCondition: rowKeys.some((key) => /clamp/i.test(key)),
    observationHasHoldingCondition: rowKeys.includes('holdingTempC') && rowKeys.includes('holdingRhPct'),
  },
  storageStatusReadout: {
    code: status.code,
    topLevelKeys: Object.keys(statusData),
    grainLotRows: statusLots.map((entry) => ({
      lotId: entry['lotId'],
      productId: entry['productId'],
      moisturePct: entry['moisturePct'],
      wetHoldingHours: entry['wetHoldingHours'],
      mycotoxinRiskIndex: entry['mycotoxinRiskIndex'],
      siloHeatingRisk: entry['siloHeatingRisk'],
      sampleGradeSuspected: entry['sampleGradeSuspected'],
    })),
    rootLotRows: statusRoot.length,
    flowerLotRows: statusFlower.length,
    produceLotRows: statusProduce.length,
    hasProduceSection: Object.hasOwn(statusData, 'produceLots'),
  },
  holdProduceResponse: {
    code: hold.code,
    dataKeys: Object.keys((hold.data ?? {}) as Record<string, unknown>),
    data: hold.data,
  },
  lotAfterHold: summarizeLot(lotAfterHold),
  alerts: {
    observationAlertCount: Array.isArray(obsData['alerts']) ? (obsData['alerts'] as unknown[]).length : 0,
    observationAlertCodes: Array.isArray(obsData['alerts'])
      ? (obsData['alerts'] as Array<Record<string, unknown>>)
          .map((entry) => entry['code'])
          .filter((code) => typeof code === 'string' && /holding|produce|storage/i.test(code))
      : [],
    v6Keys: Object.keys(((obsData['v6'] ?? {}) as Record<string, unknown>) ?? {}).filter((key) =>
      /holding|produce|storage/i.test(key),
    ),
  },
};

console.log(JSON.stringify(out, null, 2));
