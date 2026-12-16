/**
 * Catalog slice round-2 regressions: calibration rows mirror engine burn
 * constants, the price spike lasts long enough for an evening sale, the
 * canonical crop guard is live, operator evidence is enforced at load, the
 * CSA channel honours its advertised wheat outlet, and crop-protection notes
 * quote the engine label.
 */
import { describe, expect, test } from 'bun:test';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import {
  CROP_PROTECTION_LABELS,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  armCatalogEvent,
  isEventActive,
} from '../../../src/farmbench/engine/events.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  N_BURN_FLOOR,
  N_BURN_RATIO_TRIGGER,
  N_BURN_SLOPE,
  PK_BURN_MIN_SOIL_KGHA,
  PK_BURN_RATIO_TRIGGER,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import {
  findCropDefinition,
  loadCropCatalog,
} from '../../../src/farmbench/catalog/crops.ts';
import {
  assertOperatorEvidenceRegistered,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import { loadMarketCatalog } from '../../../src/farmbench/catalog/markets.ts';
import {
  loadProductCatalog,
  parseProductCatalog,
} from '../../../src/farmbench/catalog/products.ts';
import {
  type CropCatalog,
  isCatalogCropId,
} from '../../../src/farmbench/catalog/schemas.ts';
import {
  SOURCE_REGISTER,
  type SourceRecord,
} from '../../../src/farmbench/catalog/source-register.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-21b]]
interface CalibrationRule {
  readonly id: string;
  readonly description: string;
  readonly value: unknown;
}

const calibration = (await Bun.file(
  'src/farmbench/catalog/data/realism/calibration.json',
).json()) as { readonly rules: readonly CalibrationRule[] };
const calibrationRuleById = new Map(
  calibration.rules.map((rule) => [rule.id, rule]),
);
const bundle = await loadCatalogBundle();
const products = parseProductCatalog(await loadProductCatalog());

describe('calibration catalog mirrors the burn constants', () => {
  test('N and P/K burn rows carry the engine values', () => {
    expect(calibrationRuleById.get('n-burn-ratio-trigger')?.value).toBe(
      N_BURN_RATIO_TRIGGER,
    );
    expect(calibrationRuleById.get('n-burn-slope')?.value).toBe(N_BURN_SLOPE);
    expect(calibrationRuleById.get('pk-burn-ratio-trigger')?.value).toBe(
      PK_BURN_RATIO_TRIGGER,
    );
    expect(calibrationRuleById.get('pk-burn-min-soil-kgha')?.value).toBe(
      PK_BURN_MIN_SOIL_KGHA,
    );
  });

  test('each retuned description names the engine symbol it mirrors', () => {
    const mirrored = [
      ['n-burn-ratio-trigger', 'N_BURN_RATIO_TRIGGER'],
      ['n-burn-slope', 'N_BURN_SLOPE'],
      ['pk-burn-ratio-trigger', 'PK_BURN_RATIO_TRIGGER'],
      ['pk-burn-min-soil-kgha', 'PK_BURN_MIN_SOIL_KGHA'],
    ] as const;
    for (const [id, symbol] of mirrored) {
      expect(calibrationRuleById.get(id)?.description).toContain(symbol);
    }
  });

  test('an unrelated burn row keeps its value', () => {
    expect(calibrationRuleById.get('n-burn-floor')?.value).toBe(N_BURN_FLOOR);
  });
});

describe('price spike duration covers a full phase cycle', () => {
  test('an armed spike is active at the evening sale phase', () => {
    const spike = bundle.events.events.find(
      (event) => event.id === 'price_spike',
    );
    if (spike === undefined) throw new Error('price_spike is not catalogued');
    expect(spike.duration_ticks).toBeGreaterThanOrEqual(PHASES_PER_DAY);
    const state = buildStartingState(bundle);
    const armed = armCatalogEvent(state, spike, state.clock.day);
    const event = armed.events.find((entry) =>
      entry.id.includes('-armed-price_spike-'),
    );
    if (event === undefined) throw new Error('armed spike was not recorded');
    const eveningTick = event.startTick + PHASES.indexOf('evening');
    expect(isEventActive(armed.events, 'price_spike', eveningTick)).toBe(
      true,
    );
    expect(
      isEventActive(armed.events, 'price_spike', event.expiresAtTick),
    ).toBe(false);
  });

  test('the former single-tick duration would miss the evening window', () => {
    const spike = bundle.events.events.find(
      (event) => event.id === 'price_spike',
    );
    if (spike === undefined) throw new Error('price_spike is not catalogued');
    const state = buildStartingState(bundle);
    const armed = armCatalogEvent(state, spike, state.clock.day);
    const event = armed.events.find((entry) =>
      entry.id.includes('-armed-price_spike-'),
    );
    if (event === undefined) throw new Error('armed spike was not recorded');
    const oneTick = { ...event, expiresAtTick: event.startTick + 1 };
    const eveningTick = event.startTick + PHASES.indexOf('evening');
    expect(isEventActive([oneTick], 'price_spike', eveningTick)).toBe(false);
  });
});

describe('the canonical crop guard is live', () => {
  test('findCropDefinition resolves catalog ids and rejects block ids', async () => {
    const catalog = await loadCropCatalog();
    expect(isCatalogCropId('corn')).toBe(true);
    expect(isCatalogCropId('apple')).toBe(false);
    expect(findCropDefinition(catalog, 'corn')?.id).toBe('corn');
    expect(findCropDefinition(catalog, 'apple')).toBeUndefined();
  });

  test('a non-catalog id cannot reach a forged annual-crop row', () => {
    const forged = {
      crops: [{ id: 'apple' }],
    } as unknown as CropCatalog;
    expect(findCropDefinition(forged, 'apple')).toBeUndefined();
    expect(findCropDefinition(forged, 'corn')).toBeUndefined();
  });
});

describe('operator evidence is enforced on a real load', () => {
  const operatorRow = SOURCE_REGISTER.find(
    (record) => record.evidenceKind === 'operator-dataset',
  );

  test('the shipped operator rows pass the provenance assertion', () => {
    expect(() => assertOperatorEvidenceRegistered()).not.toThrow();
  });

  test('an operator row without a dataset identity is rejected', () => {
    if (operatorRow === undefined) {
      throw new Error('no operator-dataset row is registered');
    }
    const forged = Object.fromEntries(
      Object.entries(operatorRow).filter(([key]) => key !== 'datasetId'),
    ) as unknown as SourceRecord;
    expect(() => assertOperatorEvidenceRegistered([forged])).toThrow(
      /provenance evidence/,
    );
  });

  test('an operator row with a mismatched content hash is rejected', () => {
    if (operatorRow === undefined) {
      throw new Error('no operator-dataset row is registered');
    }
    expect(() =>
      assertOperatorEvidenceRegistered([
        { ...operatorRow, contentHash: 'not-the-registered-hash' },
      ]),
    ).toThrow(/content hash/);
  });

  test('a non-operator row is not part of the required set', () => {
    const plainRow = SOURCE_REGISTER.find(
      (record) => record.evidenceKind === undefined,
    );
    if (plainRow === undefined) {
      throw new Error('no plain source row is registered');
    }
    expect(() => assertOperatorEvidenceRegistered([plainRow])).not.toThrow();
  });
});

describe('CSA channel honours the advertised wheat outlet', () => {
  test('direct_csa lists winter wheat and keeps its other members', async () => {
    const catalog = await loadMarketCatalog();
    const csa = catalog.channels.find((channel) => channel.id === 'direct_csa');
    if (csa === undefined) throw new Error('direct_csa is not catalogued');
    expect(csa.crop_ids).toContain('winter_wheat');
    expect(csa.crop_ids).toContain('corn');
    expect(csa.crop_ids).not.toContain('cut_flowers');
  });
});

describe('crop-protection notes quote the engine label', () => {
  test('every note states the label maximum rate', () => {
    for (const [productId, label] of Object.entries(CROP_PROTECTION_LABELS)) {
      const product = products.products.find((row) => row.id === productId);
      if (product === undefined) {
        throw new Error(`crop-protection product ${productId} is missing`);
      }
      const match = /([\d.]+) L\/ac/.exec(product.notes ?? '');
      expect(match?.[1]).toBeDefined();
      expect(Number(match?.[1])).toBe(label.maxRateLPerAcre);
    }
  });

  test('no note claims a certificate the label does not restrict', () => {
    for (const [productId, label] of Object.entries(CROP_PROTECTION_LABELS)) {
      if (label.restrictedUse === true) continue;
      const product = products.products.find((row) => row.id === productId);
      if (product === undefined) {
        throw new Error(`crop-protection product ${productId} is missing`);
      }
      expect(product.notes ?? '').not.toMatch(/cert\b|restricted-use/i);
    }
  });
});
