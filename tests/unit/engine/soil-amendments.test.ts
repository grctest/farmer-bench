/** Soil amendments: paid records, neutral defaults and bounded effects. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  amendmentNitrogenCredit,
  amendmentUptakeFactor,
  amendmentWaterFactor,
  applySoilAmendment,
  isAmendmentId,
  MAX_ACTIVE_AMENDMENTS_PER_ID,
  MAX_AMENDMENT_UPTAKE_FACTOR,
  MAX_AMENDMENTS_PER_FIELD,
} from '../../../src/farmbench/engine/soil-amendments.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/field-state.ts';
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

function amended(id: 'compost' | 'biochar' | 'mycorrhizal_inoculant') {
  const applied = applySoilAmendment(base(), FIELD, id, base().clock);
  if (!applied.ok) throw new TypeError(`failed to apply ${id}`);
  return applied.state;
}

// @lat: [[unit-engine#Soil amendments and biologicals]]
describe('soil amendments and biologicals', () => {
  test('amendment ids are a closed vocabulary', () => {
    expect(isAmendmentId('compost')).toBe(true);
    expect(isAmendmentId('biochar')).toBe(true);
    expect(isAmendmentId('dragon')).toBe(false);
  });

  test('unamended fields keep neutral factors', () => {
    const field = base().fields[0];
    if (field === undefined) throw new TypeError('no field');
    const clock = base().clock;
    expect(amendmentUptakeFactor(field, clock)).toBe(1);
    expect(amendmentWaterFactor(field, clock)).toBe(1);
    expect(amendmentNitrogenCredit(field, clock)).toBe(0);
  });

  test('application charges the ledger and stores a bounded record', () => {
    const state = base();
    const cashBefore = state.finance.cashCents;
    const applied = applySoilAmendment(state, FIELD, 'compost', state.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(
      applied.state.fields.find((field) => field.id === FIELD)?.amendments,
    ).toHaveLength(1);
    expect(() => assertStateInvariants(applied.state)).not.toThrow();
  });

  test('compost and biochar improve water holding and nitrogen credit', () => {
    const state = amended('compost');
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(amendmentWaterFactor(field, state.clock)).toBeGreaterThan(1);
    expect(amendmentNitrogenCredit(field, state.clock)).toBe(18);
    const biochar = amended('biochar');
    const bioField = biochar.fields.find((item) => item.id === FIELD);
    if (bioField === undefined) throw new TypeError('no field');
    expect(amendmentWaterFactor(bioField, biochar.clock)).toBeGreaterThan(
      amendmentWaterFactor(field, state.clock),
    );
  });

  test('inoculant raises uptake within a capped multiplier', () => {
    const state = amended('mycorrhizal_inoculant');
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(amendmentUptakeFactor(field, state.clock)).toBeGreaterThan(1);
    expect(amendmentUptakeFactor(field, state.clock)).toBeLessThanOrEqual(1.2);
  });

  test('records expire and invalid records fail invariants', () => {
    const state = amended('compost');
    const record = state.fields.find((item) => item.id === FIELD)
      ?.amendments?.[0];
    if (record === undefined) throw new TypeError('no record');
    const expired = { ...record, appliedYearIndex: 0, untilDay: 1 };
    const clock = { ...state.clock, yearIndex: 5, day: 100 };
    const field = {
      ...base().fields[0],
      amendments: [expired],
    } as unknown as FieldState;
    expect(amendmentUptakeFactor(field, clock)).toBe(1);
    const invalid = {
      ...state,
      fields: state.fields.map((item) =>
        item.id === FIELD
          ? { ...item, amendments: [{ ...record, amendmentId: 'dragon' }] }
          : item,
      ),
    };
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('field projection publishes the drawer slice with caps and duration', () => {
    const state = amended('compost');
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const slice = fieldDecisionProjection(field, state).amendmentProfile;
    expect(slice.slotsUsed).toBe(1);
    expect(slice.slotsCap).toBe(MAX_AMENDMENTS_PER_FIELD);
    expect(slice.uptakeFactor).toBeGreaterThan(1);
    expect(slice.uptakeCap).toBe(MAX_AMENDMENT_UPTAKE_FACTOR);
    expect(slice.nitrogenCreditKgHa).toBe(18);
    expect(slice.maxActivePerId).toBe(MAX_ACTIVE_AMENDMENTS_PER_ID);
    expect(slice.profiles.map((profile) => profile.id)).toContain('compost');
    const [row] = slice.records;
    expect(row).toMatchObject({
      amendmentId: 'compost',
      name: 'Finished compost',
      active: true,
      durationDays: 365,
      elapsedDays: 0,
      remainingDays: 365,
      nitrogenCreditKgHa: 18,
    });
  });

  test('records are capped and tools are reachable', async () => {
    const state = base();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const full = {
      ...state,
      fields: [
        {
          ...field,
          amendments: Array.from(
            { length: MAX_AMENDMENTS_PER_FIELD },
            (_, i) => ({
              id: `AM-${i}`,
              amendmentId: 'compost',
              appliedYearIndex: state.clock.yearIndex,
              appliedDay: state.clock.day,
              untilDay: 365,
            }),
          ),
        },
        ...state.fields.slice(1),
      ],
    };
    expect(applySoilAmendment(full, FIELD, 'compost', state.clock)).toEqual({
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
    });
    const run = await createRun({ seed: 'soil-amendment-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_amendment_status', {
      fieldId: FIELD,
    });
    expect(status.code).toBe('OK');
    const applied = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'compost',
    });
    expect(applied.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applySoilAmendment).not.toBeAny();
expectTypeOf(amendmentUptakeFactor).not.toBeAny();
expectTypeOf(amendmentWaterFactor).not.toBeAny();
expectTypeOf(amendmentNitrogenCredit).not.toBeAny();
