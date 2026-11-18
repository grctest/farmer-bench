/** Reconsidered land enterprises: easements, hunting leases and cash flows. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  enrollLandEnterprise,
  isLandEnterpriseId,
  landEnterpriseAlerts,
  sweepExpiredLandEnterprises,
  terminateLandEnterprise,
} from '../../../src/farmbench/engine/land-enterprises.ts';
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

function base(): FarmState {
  return buildStartingState(catalog);
}

// @lat: [[unit-engine#Reconsidered land enterprises]]
describe('reconsidered land enterprises', () => {
  test('enterprise ids are a closed vocabulary', () => {
    expect(isLandEnterpriseId('conservation_easement')).toBe(true);
    expect(isLandEnterpriseId('forestry')).toBe(false);
  });

  test('enrollment pays cash, records an obligation and restricts cropping', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    expect(enrolled.data.amountCents).toBe(65_000);
    expect(enrolled.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(
      enrolled.state.fields.find((f) => f.id === FIELD)?.enterpriseUse,
    ).toBe('conservation_easement');
    expect(
      enrolled.state.notices.some((n) => n.code === 'Easement Stewardship'),
    ).toBe(true);
    expect(landEnterpriseAlerts(enrolled.state)).toHaveLength(1);
    expect(
      buildObservation(enrolled.state).alerts.some((a) =>
        a.id.startsWith('land:'),
      ),
    ).toBe(true);
    expect(() => assertStateInvariants(enrolled.state)).not.toThrow();
  });

  test('hunting lease pays without removing cropping', () => {
    const state = base();
    const lease = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      20,
      state.clock,
    );
    expect(lease.ok).toBe(true);
    if (!lease.ok) throw new TypeError('lease failed');
    expect(lease.data.amountCents).toBe(50_000);
    expect(
      lease.state.fields.find((f) => f.id === FIELD)?.enterpriseUse,
    ).toBeUndefined();
    expect(
      lease.state.notices.some((n) => n.code === 'Hunting Lease Safety'),
    ).toBe(true);
  });

  test('one active enrollment per field and valid acreage', () => {
    const state = base();
    expect(
      enrollLandEnterprise(state, FIELD, 'hunting_lease', 0, state.clock),
    ).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
    expect(
      enrollLandEnterprise(state, FIELD, 'hunting_lease', 999, state.clock),
    ).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
    const first = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      10,
      state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('enroll failed');
    expect(
      enrollLandEnterprise(
        first.state,
        FIELD,
        'hunting_lease',
        10,
        first.state.clock,
      ),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
  });

  test('early exit claws back part of the payment and frees the field', () => {
    const enrolled = enrollLandEnterprise(
      base(),
      FIELD,
      'conservation_easement',
      10,
      base().clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const id = enrolled.data.enrollment.id;
    const before = enrolled.state.finance.cashCents;
    const ended = terminateLandEnterprise(
      enrolled.state,
      id,
      enrolled.state.clock,
    );
    expect(ended.ok).toBe(true);
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(ended.state.finance.cashCents).toBeLessThan(before);
    expect(
      ended.state.fields.find((f) => f.id === FIELD)?.enterpriseUse,
    ).toBeUndefined();
    expect(landEnterpriseAlerts(ended.state)).toHaveLength(0);
  });

  test('invariants reject malformed enrollments', () => {
    const enrolled = enrollLandEnterprise(
      base(),
      FIELD,
      'hunting_lease',
      10,
      base().clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const invalid = {
      ...enrolled.state,
      extendedSystems: {
        ...enrolled.state.extendedSystems,
        landEnterprises: {
          enrollments: [{ ...enrolled.data.enrollment, kind: 'forestry' }],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('land tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'land-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_land_enterprise_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'enroll_land_enterprise', {
      fieldId: FIELD,
      kind: 'forestry',
      acres: 10,
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });
});

test('an expired enrollment frees the field for re-enrollment', () => {
  const enrolled = enrollLandEnterprise(
    base(),
    FIELD,
    'conservation_easement',
    10,
    base().clock,
  );
  expect(enrolled.ok).toBe(true);
  if (!enrolled.ok) throw new TypeError('enroll failed');
  const later = {
    ...enrolled.state,
    clock: { ...enrolled.state.clock, yearIndex: 5, day: 1 },
  };
  const swept = sweepExpiredLandEnterprises(later, later.clock);
  expect(swept.extendedSystems?.landEnterprises?.enrollments).toHaveLength(0);
  expect(
    swept.fields.find((f) => f.id === FIELD)?.enterpriseUse,
  ).toBeUndefined();
  const renewed = enrollLandEnterprise(
    later,
    FIELD,
    'hunting_lease',
    10,
    later.clock,
  );
  expect(renewed.ok).toBe(true);
  if (!renewed.ok) throw new TypeError('renew failed');
  expect(
    renewed.state.fields.find((f) => f.id === FIELD)?.enterpriseUse,
  ).toBeUndefined();
  expect(
    renewed.state.extendedSystems?.landEnterprises?.enrollments,
  ).toHaveLength(1);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(enrollLandEnterprise).not.toBeAny();
expectTypeOf(terminateLandEnterprise).not.toBeAny();
expectTypeOf(landEnterpriseAlerts).not.toBeAny();
