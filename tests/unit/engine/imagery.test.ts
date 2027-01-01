/** Imagery: noisy readings, bounded advice and real prescription effects. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyImageryPrescription,
  imageryAdvice,
  imageryAlerts,
  imageryExpiry,
  imageryFresh,
  isImageryProductId,
  orderImagery,
} from '../../../src/farmbench/engine/imagery.ts';
import {
  adviceAlerts,
  infoDate,
} from '../../../src/farmbench/engine/info-state.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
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

function withZeroCash(state: FarmState): FarmState {
  const amount = state.finance.cashCents;
  const ledger = postLedgerEntry(state.ledger, state.clock, 'Test cash draw', [
    { accountId: 'losses', direction: 'debit', amountCents: amount },
    { accountId: 'cash', direction: 'credit', amountCents: amount },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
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

function unzoned(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, managementZones: [], zones: [] } : field,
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
    const bare = unzoned(image);
    const noZones = applyImageryPrescription(bare, orderId, bare.clock);
    expect(noZones.ok).toBe(false);
    if (noZones.ok) throw new TypeError('expected rejection');
    expect(noZones.code).toBe('NO_MANAGEMENT_ZONES');
    expect(noZones.data?.enablingTool).toBe('soil_test');
    expect(noZones.data?.args).toEqual({ samplingMode: 'precision_grid' });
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

  test('refreshing a field retires its stale imagery alert', () => {
    const first = ordered();
    const stale = { ...first, clock: { ...first.clock, day: 16 } };
    const before = imageryAlerts(stale);
    expect(before).toHaveLength(1);
    expect(before[0]?.daysToExpiry).toBeLessThan(0);
    const refreshed = orderImagery(
      stale,
      FIELD,
      'drone_thermal',
      stale.clock,
      SEED,
    );
    if (!refreshed.ok) throw new TypeError('refresh failed');
    expect(imageryAlerts(refreshed.state)).toHaveLength(0);
    expect(
      buildObservation(refreshed.state).alerts.some((alert) =>
        alert.id.startsWith('imagery:'),
      ),
    ).toBe(false);
    expect(refreshed.state.extendedSystems?.imagery?.orders).toHaveLength(2);
  });

  test('a season of refreshes stays inside the retained-order cap', () => {
    const initial = base();
    let state: FarmState = {
      ...initial,
      finance: { ...initial.finance, cashCents: 100_000_000 },
    };
    let lastOrderId = '';
    for (let index = 0; index < 27; index += 1) {
      const clocked = { ...state, clock: clockAtTick(index * 14 * 4) };
      const result = orderImagery(
        clocked,
        FIELD,
        'satellite_ndvi',
        clocked.clock,
        SEED,
      );
      if (!result.ok) {
        throw new TypeError(`refresh ${index + 1} failed: ${result.code}`);
      }
      state = result.state;
      lastOrderId = result.data.orderId;
      expect(
        state.extendedSystems?.imagery?.orders.length ?? 0,
      ).toBeLessThanOrEqual(12);
    }
    expect(lastOrderId.length).toBeGreaterThan(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('a stale prescription refusal forwards the enabling tool', async () => {
    const run = await createRun({ seed: 'imagery-stale' });
    const session = createSession(run);
    const placed = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(placed.code).toBe('OK');
    const orderId =
      session.run.state.extendedSystems?.imagery?.orders[0]?.id ?? '';
    session.run.state = {
      ...session.run.state,
      clock: clockAtTick(15 * 4),
    };
    const refused = await invokeTool(session, 'apply_imagery_prescription', {
      orderId,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(refused.data).toMatchObject({
      orderId,
      enablingTool: 'order_imagery',
      reason: 'imagery reading has expired; re-order before prescribing',
    });
  });

  test('sequential same-phase orders draw independent readings', () => {
    const first = ordered();
    const second = orderImagery(
      first,
      FIELD,
      'satellite_ndvi',
      first.clock,
      SEED,
    );
    if (!second.ok) throw new TypeError('second order failed');
    const firstOrder = first.extendedSystems?.imagery?.orders[0];
    const secondOrder = second.state.extendedSystems?.imagery?.orders[1];
    expect(firstOrder?.id).not.toBe(secondOrder?.id);
    expect(secondOrder?.values).not.toEqual(firstOrder?.values);
  });

  test('a legacy wrapped expiry resolves into the next crop year', () => {
    const legacy = {
      id: 'IMG-LEGACY-WRAP',
      fieldId: FIELD,
      productId: 'satellite_ndvi' as const,
      orderedYearIndex: 0,
      orderedDay: 360,
      validUntilDay: 10,
      values: { vigour: 0.5, moisture: 0.5, nitrogen: 0.5 },
      confidence: 0.9,
    };
    expect(imageryExpiry(legacy)).toEqual({ yearIndex: 1, day: 10 });
    expect(imageryFresh(legacy, infoDate(0, 361))).toBe(true);
    expect(imageryFresh(legacy, infoDate(1, 10))).toBe(true);
    expect(imageryFresh(legacy, infoDate(1, 11))).toBe(false);
  });

  test('the dispatcher reaches NO_MANAGEMENT_ZONES on a zoneless field', async () => {
    const run = await createRun({ seed: 'imagery-unzoned' });
    const session = createSession(run);
    const placed = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(placed.code).toBe('OK');
    const orderId =
      session.run.state.extendedSystems?.imagery?.orders[0]?.id ?? '';
    session.run.state = {
      ...session.run.state,
      fields: session.run.state.fields.map((field) => {
        if (field.id !== FIELD) return field;
        const {
          zones: _zones,
          managementZones: _managementZones,
          ...bare
        } = field;
        return bare;
      }),
    };
    const refused = await invokeTool(session, 'apply_imagery_prescription', {
      orderId,
    });
    expect(refused.code).toBe('NO_MANAGEMENT_ZONES');
    expect(refused.data).toMatchObject({
      fieldId: FIELD,
      enablingTool: 'soil_test',
      args: { samplingMode: 'precision_grid' },
    });
  });

  test('insufficient funds returns the enabling borrowing tool on both paths', async () => {
    const run = await createRun({ seed: 'imagery-broke' });
    const session = createSession(run);
    session.run.state = withZeroCash(session.run.state);
    const purchase = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(purchase.code).toBe('INSUFFICIENT_CASH');
    expect(purchase.data).toMatchObject({
      enablingTool: 'borrow_operating_line',
      requiredCents: 90_000,
      cashCents: 0,
    });
    // Restore cash, buy one order, then break cash before prescribing.
    const funded = await createRun({ seed: 'imagery-broke' });
    const fundedSession = createSession(funded);
    const orderedNow = await invokeTool(fundedSession, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(orderedNow.code).toBe('OK');
    const orderId =
      fundedSession.run.state.extendedSystems?.imagery?.orders[0]?.id ?? '';
    fundedSession.run.state = withZeroCash(zoned(fundedSession.run.state));
    const prescribe = await invokeTool(
      fundedSession,
      'apply_imagery_prescription',
      { orderId },
    );
    expect(prescribe.code).toBe('INSUFFICIENT_CASH');
    expect(prescribe.data).toMatchObject({
      enablingTool: 'borrow_operating_line',
      requiredCents: 45_000,
      cashCents: 0,
    });
  });

  test('get_field_status publishes the field imagery block', async () => {
    const run = await createRun({ seed: 'imagery-field-status' });
    const session = createSession(run);
    const placed = await invokeTool(session, 'order_imagery', {
      fieldId: FIELD,
      productId: 'satellite_ndvi',
    });
    expect(placed.code).toBe('OK');
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: FIELD,
    });
    expect(status.code).toBe('OK');
    const rows = (
      status.data as {
        readonly fields: readonly {
          readonly fieldId: string;
          readonly imagery?: {
            readonly fresh: boolean;
            readonly enablingTool: string;
          };
        }[];
      }
    ).fields;
    const row = rows.find((entry) => entry.fieldId === FIELD);
    expect(row?.imagery?.fresh).toBe(true);
    expect(row?.imagery?.enablingTool).toBe('apply_imagery_prescription');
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
