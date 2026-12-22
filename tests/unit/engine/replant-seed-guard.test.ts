/**
 * F16-12: a replant squeeze cannot reset a failed stand without consuming
 * matching replacement seed.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyPlaybookAssetEffect,
  REPLANT_SEED_UNITS,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#pest and disease epidemiology]]
const catalog = await loadCatalogBundle();

function failedState(): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    }),
    stage: 'failed' as const,
  };
  return {
    ...base,
    fields: base.fields.map((candidate) =>
      candidate.id === field.id ? { ...candidate, cropStand: stand } : candidate,
    ),
  };
}

describe('F16-12 replant requires replacement seed', () => {
  test('a replant without seed is refused with an actionable notice', () => {
    const state = failedState();
    const after = applyPlaybookAssetEffect(
      state,
      'replant_squeeze',
      'replant_field',
    );
    expect(after.fields[0]?.cropStand?.stage).toBe('failed');
    const notice = after.notices.find(
      (candidate) => candidate.code === 'REPLANT_SEED_REQUIRED',
    );
    expect(notice?.enablingTool).toBe('order_input');
  });

  test('a replant consumes the matching replacement seed', () => {
    const state = failedState();
    const lotId = 'seed-replant-0-1-corn';
    const seeded: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'seed-corn',
          quantity: REPLANT_SEED_UNITS,
          unit: 'kg',
          valueCents: 1_000,
          seedLot: { lotKey: lotId },
        },
      ],
    };
    const after = applyPlaybookAssetEffect(
      seeded,
      'replant_squeeze',
      'replant_field',
    );
    expect(after.fields[0]?.cropStand?.stage).toBe('planted');
    expect(after.inventory.find((lot) => lot.id === lotId)?.quantity).toBe(0);
  });
});
