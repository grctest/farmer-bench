/**
 * Stage 2 profile probe (seed 1): does `produceHoldingProfileForCrop` select
 * the right decay curve from the catalog (not a caller label), and what does
 * the catalog actually publish for produce?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/probes/probe-profile.seed1.ts
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  produceHoldingDays,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import { SEED, makeProduceLot, sessionWithLot, invoke } from './produce-probe-helpers.ts';

const catalog = await loadCatalogBundle();
const cropIds = (catalog.crops.crops as Array<{ id: string }>).map((crop) => crop.id);

const profileTable = cropIds.map((cropId) => {
  const profile = produceHoldingProfileForCrop(cropId);
  return {
    cropId,
    resolves: profile !== undefined,
    storage_window_hours: profile?.short_term_holding_hours ?? null,
    safe_temperature_c: profile?.safe_storage_temperature_c ?? null,
    safe_relative_humidity_pct: profile?.safe_storage_relative_humidity_pct ?? null,
    produceHoldingDays: produceHoldingDays(cropId) ?? null,
  };
});

const rawCatalog = JSON.parse(
  readFileSync(
    join(process.cwd(), 'src/farmbench/catalog/data/grain-handling.json'),
    'utf8',
  ),
) as { profiles: Array<Record<string, unknown>> };
const rawProduce = rawCatalog.profiles
  .filter((profile) => profile['handling_class'] === 'produce')
  .map((profile) => ({
    crop_id: profile['crop_id'],
    short_term_holding_hours: profile['short_term_holding_hours'],
    safe_storage_temperature_c: profile['safe_storage_temperature_c'],
    safe_storage_relative_humidity_pct: profile['safe_storage_relative_humidity_pct'],
    ideal_harvest_moisture_pct: profile['ideal_harvest_moisture_pct'] ?? null,
  }));

const pumpkin = produceHoldingProfileForCrop('pumpkin');
if (pumpkin === undefined) throw new Error('pumpkin produce profile missing');

const lossCurve = (temperatureC: number, relativeHumidityPct: number) =>
  [0, 24, 48, 72, 120, 168, 240, 336, 504].map((hours) => {
    const outcome = produceHoldingLoss({
      profile: pumpkin,
      holdingHours: hours,
      temperatureC,
      relativeHumidityPct,
    });
    return {
      hours,
      lossPct: Math.round(outcome.lossPct * 10000) / 10000,
      grade: outcome.grade,
      chilled: outcome.chilled,
      chillingPct: outcome.chillingPct,
    };
  });

const inBand = lossCurve(11.5, 72.5);
const warm = lossCurve(20, 80);
const cold = lossCurve(4, 72.5);

// A caller label must not select a different profile or raise the grade.
const cornProfile = produceHoldingProfileForCrop('corn');
const unknownProfile = produceHoldingProfileForCrop('not_a_crop');

const session = await sessionWithLot(catalog, makeProduceLot({ storedDay: 280 }), 281, 'morning');
const spoofHold = await invoke(session, 'hold_produce', {
  lotId: 'L-PROBE-PUMPKIN',
  temperatureC: 11.5,
  relativeHumidityPct: 72.5,
  grade: 'A',
  priceCentsPerLb: 99,
});
const cornSession = await sessionWithLot(
  catalog,
  {
    id: 'L-PROBE-CORN',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500000,
    grade: 'grade_2',
  },
  281,
  'morning',
);
const cornHold = await invoke(cornSession, 'hold_produce', {
  lotId: 'L-PROBE-CORN',
  temperatureC: 11.5,
  relativeHumidityPct: 72.5,
});

const out = {
  seed: SEED,
  catalogProduceProfiles: rawProduce,
  profileResolution: profileTable.filter((row) => row.resolves),
  nonProduceResolution: {
    corn: cornProfile ?? null,
    not_a_crop: unknownProfile ?? null,
  },
  lossCurve: {
    inBandCoolHumid11_5C72_5RH: inBand,
    warm20C80RH: warm,
    chilled4C72_5RH: cold,
  },
  callerLabelCannotSelect: {
    spoofHoldCode: spoofHold.code,
    spoofHoldGrade: (spoofHold.data as Record<string, unknown>)['projectedGrade'],
    spoofHoldTempC: (spoofHold.data as Record<string, unknown>)['holdingTempC'],
    ignoredGrade: true,
    cornHoldCode: cornHold.code,
    cornHoldData: cornHold.data,
  },
};

console.log(JSON.stringify(out, null, 2));
