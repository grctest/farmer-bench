/** Imagery: noisy readings, bounded advice and real prescription effects. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyImageryPrescription,
  imageryAdvice,
  imageryAlerts,
  imageryFresh,
  isImageryProductId,
  orderImagery,
} from '../../../src/farmbench/engine/imagery.ts';
import {
  adviceAlerts,
  infoDate,
} from '../../../src/farmbench/engine/info-state.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'imagery-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function ordered() {
  const state = base();
  const result = orderImagery(
    state,
    FIELD,
    'satellite_ndvi',
    state.clock,
    SEED,
  );
  if (!result.ok) throw new TypeError('order failed');
  return result.state;
}

function zoned(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            managementZones: [
              { id: 'Z-1', acres: field.acres / 2 },
              { id: 'Z-2', acres: field.acres / 2 },
            ],
          }
        : field,
    ),
  };
}

// @lat: [[unit-engine#Precision imagery and decision support]]
describe('precision imagery and decision support', () => {
  test('product ids are a closed vocabulary', () => {
    expect(isImageryProductId('satellite_ndvi')).toBe(true);
    expect(isImageryProductId('dragon')).toBe(false);
  });

  test('ordering charges cash and stores only bounded noisy readings', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const image = ordered();
    expect(image.finance.cashCents).toBeLessThan(cashBefore);
    const order = image.extendedSystems?.imagery?.orders[0];
    if (order === undefined) throw new TypeError('no order');
    for (const value of Object.values(order.values)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(order.confidence).toBeGreaterThan(0);
    expect(() => assertStateInvariants(image)).not.toThrow();
  });

  test('the same seed reproduces a reading and a different seed changes it', () => {
    const state = base();
    const first = orderImagery(state, FIELD, 'drone_rgb', state.clock, SEED);
    const replay = orderImagery(state, FIELD, 'drone_rgb', state.clock, SEED);
    const other = orderImagery(state, FIELD, 'drone_rgb', state.clock, 'other');
    if (!first.ok || !replay.ok || !other.ok) {
      throw new TypeError('order failed');
    }
    expect(first.data.orderId).toBe(replay.data.orderId);
    const a = first.state.extendedSystems?.imagery?.orders[0]?.values;
    const b = other.state.extendedSystems?.imagery?.orders[0]?.values;
    expect(a).not.toEqual(b);
  });

  test('advice is bounded and a prescription changes real VRI multipliers', () => {
    const image = ordered();
    const order = image.extendedSystems?.imagery?.orders[0];
    if (order === undefined) throw new TypeError('no order');
    const advice = imageryAdvice(order);
    expect(advice.irrigationFactor).toBeGreaterThan(0);
    expect(advice.irrigationFactor).toBeLessThanOrEqual(1.2);
    const ready = zoned(image);
    const applied = applyImageryPrescription(
      ready,
      ready.extendedSystems?.imagery?.orders[0]?.id ?? '',
      ready.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('prescription failed');
    const field = applied.state.fields.find((item) => item.id === FIELD);
    expect(field?.variableIrrigation).toHaveLength(2);
    expect(field?.variableIrrigation?.[0]?.factor).toBeCloseTo(
      advice.irrigationFactor,
      3,
    );
  });

  test('prescription refuses unzoned fields and stale readings', () => {
    const image = ordered();
    const orderId = image.extendedSystems?.imagery?.orders[0]?.id ?? '';
    const unzoned = applyImageryPrescription(image, orderId, image.clock);
    expect(unzoned.ok).toBe(false);
    if (unzoned.ok) throw new TypeError('expected rejection');
    expect(unzoned.code).toBe('NO_MANAGEMENT_ZONES');
    expect(unzoned.data?.enablingTool).toBe('soil_test');
    expect(unzoned.data?.args).toEqual({ samplingMode: 'precision_grid' });
    const later = { ...image, clock: { ...image.clock, day: 300 } };
    const expired = applyImageryPrescription(later, orderId, later.clock);
    expect(expired.ok).toBe(false);
    if (expired.ok) throw new TypeError('expected expiry rejection');
    expect(expired.code).toBe('PRECONDITION_FAILED');
    expect(expired.data?.enablingTool).toBe('order_imagery');
    expect(imageryAlerts(later)).toHaveLength(1);
    expect(imageryAlerts(later)[0]?.enablingTool).toBe('order_imagery');
    expect(
      buildObservation(later).alerts.some((a) => a.id.startsWith('imagery:')),
    ).toBe(true);
  });

  test('a refresh alert fires before expiry and names order_imagery', () => {
    const image = ordered();
    const order = image.extendedSystems?.imagery?.orders[0];
    if (order === undefined) throw new TypeError('no order');
    const current = infoDate(image.clock.yearIndex, image.clock.day);
    expect(imageryFresh(order, current)).toBe(true);
    const expiring = {
      ...image,
      clock: {
        ...image.clock,
        day: order.validUntilDay - 1,
      },
    };
    const alerts = imageryAlerts(expiring);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.daysToExpiry).toBe(1);
    expect(alerts[0]?.enablingTool).toBe('order_imagery');
    expect(
      imageryFresh(
        order,
        infoDate(expiring.clock.yearIndex, expiring.clock.day),
      ),
    ).toBe(true);
  });

  test('imagery tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'imagery-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_imagery_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(orderImagery).not.toBeAny();
expectTypeOf(imageryAdvice).not.toBeAny();
expectTypeOf(applyImageryPrescription).not.toBeAny();

describe('expiry semantics', () => {
  test('expired imagery outranks expiring imagery', () => {
    const image = ordered();
    const order = image.extendedSystems?.imagery?.orders[0];
    if (order === undefined) throw new TypeError('no order');
    const expiring = {
      ...image,
      clock: { ...image.clock, day: order.validUntilDay - 1 },
    };
    const expired = {
      ...image,
      clock: { ...image.clock, day: order.validUntilDay + 1 },
    };
    expect(imageryAlerts(expiring)[0]?.severity).toBe('low');
    expect(imageryAlerts(expired)[0]?.severity).toBe('medium');
    expect(imageryAlerts(expired)[0]?.daysToExpiry).toBeLessThan(0);
  });

  test('an expired retained advice read still alerts', () => {
    const read = {
      id: 'ADV-EXPIRED',
      sourceId: 'extension',
      topic: 'price',
      value: 500,
      errorBand: 20,
      observedAt: infoDate(0, 1),
      expiresAt: infoDate(0, 5),
    };
    const alerts = adviceAlerts([read], infoDate(0, 10));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.daysToExpiry).toBeLessThan(0);
    expect(alerts[0]?.message).toContain('expired');
  });
});
