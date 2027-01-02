/** Reconsidered land enterprises: easements, hunting leases and cash flows. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  enrollLandEnterprise,
  isLandEnterpriseId,
  landEnterpriseAlerts,
  landEnterpriseClawbackPreviewCents,
  landEnterpriseStatusView,
  sweepExpiredLandEnterprises,
  terminateLandEnterprise,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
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
      enrolled.state.fields.find((f) => f.id === FIELD)?.enrolledAcres,
    ).toBe(10);
    expect(
      enrolled.state.fields.find((f) => f.id === FIELD)?.enterpriseUse,
    ).toBeUndefined();
    expect(
      enrolled.state.notices.some((n) => n.code === 'Easement Stewardship'),
    ).toBe(true);
    expect(landEnterpriseAlerts(enrolled.state)).toHaveLength(2);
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
    ).toEqual({ ok: false, code: 'DUPLICATE_ENROLLMENT' });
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

  test('terminate then re-enroll in the same field-year cannot mint cash', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'hunting_lease',
      10,
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const id = enrolled.data.enrollment.id;
    const payment = enrolled.data.enrollment.annualPaymentCents;
    const clawback = landEnterpriseClawbackPreviewCents(enrolled.state, id);
    const ended = terminateLandEnterprise(
      enrolled.state,
      id,
      enrolled.state.clock,
    );
    if (!ended.ok) throw new TypeError('terminate failed');
    expect(ended.state.finance.cashCents).toBe(cashBefore + payment - clawback);
    expect(
      enrollLandEnterprise(
        ended.state,
        FIELD,
        'hunting_lease',
        10,
        ended.state.clock,
      ),
    ).toEqual({ ok: false, code: 'DUPLICATE_ENROLLMENT' });
    const view = landEnterpriseStatusView(ended.state);
    expect(view.cycles).toHaveLength(1);
    expect(view.cycles[0]).toMatchObject({
      fieldId: FIELD,
      yearIndex: state.clock.yearIndex,
      paidCents: payment,
      clawedBackCents: clawback,
    });
    expect(() => assertStateInvariants(ended.state)).not.toThrow();
  });

  test('a terminated field-year can be re-enrolled in a later year', () => {
    const enrolled = enrollLandEnterprise(
      base(),
      FIELD,
      'hunting_lease',
      10,
      base().clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const ended = terminateLandEnterprise(
      enrolled.state,
      enrolled.data.enrollment.id,
      enrolled.state.clock,
    );
    if (!ended.ok) throw new TypeError('terminate failed');
    const later = {
      ...ended.state,
      clock: {
        ...ended.state.clock,
        yearIndex: ended.state.clock.yearIndex + 1,
      },
    };
    expect(
      enrollLandEnterprise(later, FIELD, 'hunting_lease', 10, later.clock).ok,
    ).toBe(true);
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
    // The published kind vocabulary is in the tool schema, so an unpublished
    // kind is rejected at the boundary before any handler runs (CE-08).
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(bad.data)).toContain('conservation_easement');
  });

  test('honour duty tool resolves a duty and clears its enabling hint', async () => {
    const run = await createRun({ seed: 'land-duty-tool' });
    const session = createSession(run);
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      fieldId: FIELD,
      kind: 'conservation_easement',
      acres: 10,
    });
    expect(enrolled.code).toBe('OK');
    const enrollment = (
      enrolled.data as {
        enrollment: {
          id: string;
          duties: readonly { code: string; acknowledgedDay?: number }[];
        };
      }
    ).enrollment;
    const dutyCode = enrollment.duties[0]?.code ?? '';
    expect(dutyCode).toBe('Easement Stewardship');
    expect(
      landEnterpriseAlerts(session.run.state).find((alert) =>
        alert.id.startsWith('land-duty:'),
      )?.enablingTool,
    ).toBe('honour_land_enterprise_duty');
    const honoured = await invokeTool(session, 'honour_land_enterprise_duty', {
      enrollmentId: enrollment.id,
      dutyCode,
    });
    expect(honoured.code).toBe('OK');
    const acknowledged = (
      honoured.data as {
        enrollment: {
          duties: readonly { code: string; acknowledgedDay?: number }[];
        };
      }
    ).enrollment.duties.find((duty) => duty.code === dutyCode);
    expect(acknowledged?.acknowledgedDay).toBeDefined();
    expect(
      landEnterpriseAlerts(session.run.state).find((alert) =>
        alert.id.startsWith('land-duty:'),
      )?.enablingTool,
    ).toBeUndefined();
  });

  test('planting an enterprise-use field points at termination', async () => {
    const run = await createRun({ seed: 'land-plant-block' });
    const session = createSession(run);
    const fieldAcres =
      session.run.state.fields.find((field) => field.id === FIELD)?.acres ?? 10;
    const enrolled = await invokeTool(session, 'enroll_land_enterprise', {
      fieldId: FIELD,
      kind: 'conservation_easement',
      acres: fieldAcres,
    });
    expect(enrolled.code).toBe('OK');
    const blocked = await invokeTool(session, 'plant_field', {
      fieldId: FIELD,
      crop: 'corn',
      seed_units: 10,
    });
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    expect(blocked.data).toMatchObject({
      enablingTool: 'terminate_land_enterprise',
    });
  });

  test('enrollment payment is counted once in NAV', () => {
    const state = base();
    const before = computeNav(state);
    const enrolled = enrollLandEnterprise(
      state,
      FIELD,
      'conservation_easement',
      10,
      state.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const after = computeNav(enrolled.state);
    expect(after.receivables).toBe(before.receivables);
    expect(after.cash - before.cash).toBe(enrolled.data.amountCents);
    expect(after.total - before.total).toBe(enrolled.data.amountCents);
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
