/** Soil amendments: paid records, neutral defaults and bounded effects. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyFinishedCompost } from '../../../src/farmbench/engine/manure-storage.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  createCropStand,
  dailyQualityProduct,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  AMENDMENT_PROFILES,
  amendmentAlerts,
  amendmentNitrogenCredit,
  amendmentUptakeFactor,
  amendmentWaterFactor,
  amendmentWindowView,
  applySoilAmendment,
  isAmendmentId,
  MAX_ACTIVE_AMENDMENTS_PER_ID,
  MAX_AMENDMENT_UPTAKE_FACTOR,
  MAX_AMENDMENTS_PER_FIELD,
  recordPrepaidAmendment,
} from '../../../src/farmbench/engine/soil-amendments.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/field-state.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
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

function floweringStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1200,
    plantingDay: 1,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 180,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 450,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

describe('biochar entity-readiness regressions', () => {
  test('B-1 an out-of-window application is a rejected domain code, not a harness error', async () => {
    const run = await createRun({ seed: 'biochar-out-of-window' });
    const stand = floweringStand();
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: { ...stand, stage: 'flowering' as const },
            }
          : candidate,
      ),
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'biochar',
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('OUT_OF_WINDOW');
    expect(result.status).toBe('rejected');
    expect(session.harnessErrors).toHaveLength(0);
    const field = session.run.state.fields.find((item) => item.id === FIELD);
    expect(field?.amendments ?? []).toHaveLength(0);
  });

  test('B-2 partial inventory tops up cash instead of re-charging the whole field', () => {
    const baseState = base();
    const field = baseState.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-BIO-30',
          productId: 'biochar',
          quantity: 30,
          unit: 'acre',
          valueCents: 30 * 9800,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    const applied = applySoilAmendment(state, FIELD, 'biochar', state.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.state.finance.cashCents).toBe(cashBefore - 10 * 9800);
    expect(applied.state.inventory.some((lot) => lot.id === 'L-BIO-30')).toBe(
      false,
    );
    expect(
      applied.state.fields.find((item) => item.id === FIELD)?.amendments,
    ).toHaveLength(1);
  });

  test('B-2 an exact inventory lot removes the cash charge entirely', () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-BIO-40',
          productId: 'biochar',
          quantity: 40,
          unit: 'acre',
          valueCents: 40 * 9800,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    const applied = applySoilAmendment(state, FIELD, 'biochar', state.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.state.finance.cashCents).toBe(cashBefore);
    const ledgerEntry = applied.state.ledger.postings.at(-1);
    const debit = ledgerEntry?.entries.find(
      (entry) =>
        entry.accountId === 'fertilizer' && entry.direction === 'debit',
    );
    expect(debit?.amountCents).toBe(40 * 9800);
  });

  test('B-2 requireInventory refuses a short lot with MISSING_INVENTORY', () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-BIO-HALF',
          productId: 'biochar',
          quantity: 20,
          unit: 'acre',
          valueCents: 20 * 9800,
        },
      ],
    };
    const result = applySoilAmendment(state, FIELD, 'biochar', state.clock, {
      requireInventory: true,
    });
    expect(result).toEqual({ ok: false, code: 'MISSING_INVENTORY' });
  });

  test('B-3 the water effect is a crop-quality factor and never touches soil water', () => {
    const before = base().fields.find((item) => item.id === FIELD);
    const after = amended('biochar').fields.find((item) => item.id === FIELD);
    if (before === undefined || after === undefined) {
      throw new TypeError('no field');
    }
    expect(after.soil.waterMm).toBe(before.soil.waterMm);
    expect(after.soil.fieldCapacityMm).toBe(before.soil.fieldCapacityMm);
    const slice = fieldDecisionProjection(
      after,
      amended('biochar'),
    ).amendmentProfile;
    expect(slice.waterEffect).toBe('crop_quality');
    expect(
      slice.profiles.find((profile) => profile.id === 'biochar')?.waterEffect,
    ).toBe('crop_quality');
  });

  test('B-4 the persisted cost discloses the within-horizon and carry-over split', () => {
    const state = amended('biochar');
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const slice = fieldDecisionProjection(field, state).amendmentProfile;
    const row = slice.records[0];
    expect(row?.costCents).toBe(40 * 9800);
    expect(row?.costRecognition?.withinHorizon).toBe(false);
    expect(row?.costRecognition?.withinScoredHorizonCents).toBe(
      (40 * 9800) / 2,
    );
    expect(row?.costRecognition?.beyondScoredHorizonCents).toBeGreaterThan(0);
  });

  test('B-5 expired records are pruned so the lifetime cap unlocks the field', () => {
    const baseState = base();
    const field = baseState.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const clock = { ...baseState.clock, day: 100 };
    const expired = Array.from(
      { length: MAX_AMENDMENTS_PER_FIELD },
      (_, index) => ({
        id: `AM-OLD-${index}`,
        amendmentId: 'compost',
        appliedYearIndex: 0,
        appliedDay: 1,
        untilDay: 30,
        durationDays: 30,
        untilYearIndex: 0,
      }),
    );
    const state: FarmState = {
      ...baseState,
      clock,
      fields: baseState.fields.map((item) =>
        item.id === FIELD ? { ...item, amendments: expired } : item,
      ),
    };
    const applied = applySoilAmendment(state, FIELD, 'biochar', clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    const records =
      applied.state.fields.find((item) => item.id === FIELD)?.amendments ?? [];
    expect(records).toHaveLength(1);
    expect(records[0]?.amendmentId).toBe('biochar');
  });

  test('B-6 the catalog row prices the charge and the observation profile', () => {
    const alteredProducts = catalog.products.products.map((product) =>
      product.id === 'biochar'
        ? {
            ...product,
            base_price: { ...product.base_price, amount_cents: 12_345 },
          }
        : product,
    );
    const altered = { products: alteredProducts };
    const state = base();
    const applied = applySoilAmendment(state, FIELD, 'biochar', state.clock, {
      catalog: altered,
    });
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.data.costCents).toBe(40 * 12_345);
    const field = applied.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const slice = fieldDecisionProjection(field, applied.state, undefined, {
      crops: catalog.crops,
      products: altered,
    }).amendmentProfile;
    expect(
      slice.profiles.find((profile) => profile.id === 'biochar')
        ?.costCentsPerAcre,
    ).toBe(12_345);
  });

  test('B-8 observation and status disclose the window and the enabling tool', () => {
    const baseState = base();
    const field = baseState.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const emptySlice = fieldDecisionProjection(
      field,
      baseState,
    ).amendmentProfile;
    expect(emptySlice.window.currentlyOpen).toBe(true);
    expect(emptySlice.window.outOfWindowStages).toContain('flowering');
    expect(emptySlice.enablingTool).toBe('order_input');
    const stocked: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-BIO-40',
          productId: 'biochar',
          quantity: 40,
          unit: 'acre',
          valueCents: 40 * 9800,
        },
      ],
    };
    expect(
      fieldDecisionProjection(field, stocked).amendmentProfile.enablingTool,
    ).toBe('apply_soil_amendment');
    const stand = floweringStand();
    const flowering: FarmState = {
      ...baseState,
      fields: baseState.fields.map((item) =>
        item.id === FIELD
          ? { ...item, cropStand: { ...stand, stage: 'flowering' as const } }
          : item,
      ),
    };
    const floweringField = flowering.fields.find((item) => item.id === FIELD);
    if (floweringField === undefined) throw new TypeError('no field');
    expect(
      fieldDecisionProjection(floweringField, flowering).amendmentProfile.window
        .currentlyOpen,
    ).toBe(false);
  });

  test('B-8 get_amendment_status reports the window and the enabling tool', async () => {
    const run = await createRun({ seed: 'biochar-status-window' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_amendment_status', {
      fieldId: FIELD,
    });
    expect(status.code).toBe('OK');
    const data = status.data as {
      window?: { currentlyOpen: boolean; outOfWindowStages: string[] };
      enablingTool?: string;
    };
    expect(data.window?.currentlyOpen).toBe(true);
    expect(data.window?.outOfWindowStages).toContain('flowering');
    expect(data.enablingTool).toBe('order_input');
  });

  test('B-9 a same-day repeat reports the idempotent marker and record id', () => {
    const first = applySoilAmendment(base(), FIELD, 'biochar', base().clock);
    if (!first.ok) throw new TypeError('application failed');
    const second = applySoilAmendment(
      first.state,
      FIELD,
      'biochar',
      first.state.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('application failed');
    expect(second.data.costCents).toBe(0);
    expect(second.data.idempotent).toBe(true);
    expect(second.data.existingRecordId).toBeString();
    expect(
      second.state.fields.find((item) => item.id === FIELD)?.amendments,
    ).toHaveLength(1);
  });

  test('B-7 inventoryLotId selects the named lot through the tool', async () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-OTHER',
          productId: 'biochar',
          quantity: 40,
          unit: 'acre',
          valueCents: 40 * 9800,
        },
        {
          id: 'L-PICK',
          productId: 'biochar',
          quantity: 40,
          unit: 'acre',
          valueCents: 40 * 9000,
        },
      ],
    };
    const run = await createRun({ seed: 'biochar-lot-select' });
    const session = createSession({ ...run, state });
    const applied = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'biochar',
      inventoryLotId: 'L-PICK',
    });
    expect(applied.code).toBe('OK');
    const inventory = session.run.state.inventory;
    expect(inventory.some((lot) => lot.id === 'L-PICK')).toBe(false);
    expect(inventory.some((lot) => lot.id === 'L-OTHER')).toBe(true);
  });

  test('B-10 invariants reject bad duration and mismatched untilYearIndex', () => {
    const state = amended('biochar');
    expect(() => assertStateInvariants(state)).not.toThrow();
    const field = state.fields.find((item) => item.id === FIELD);
    const record = field?.amendments?.[0];
    if (field === undefined || record === undefined) {
      throw new TypeError('no record');
    }
    const withRecord = (patch: Record<string, unknown>): FarmState => ({
      ...state,
      fields: state.fields.map((item) =>
        item.id === FIELD
          ? {
              ...item,
              amendments: [{ ...record, ...patch } as typeof record],
            }
          : item,
      ),
    });
    expect(() =>
      assertStateInvariants(withRecord({ durationDays: Number.NaN })),
    ).toThrow();
    expect(() =>
      assertStateInvariants(withRecord({ untilYearIndex: 99 })),
    ).toThrow();
  });
});

describe('biologicals entity-readiness regressions', () => {
  test('BIO-2 the prepaid planting path shares the six-record cap', () => {
    const baseState = base();
    const field = baseState.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const clock = baseState.clock;
    const active = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        id: `AM-LIVE-${index}`,
        amendmentId: 'mycorrhizal_inoculant' as const,
        appliedYearIndex: clock.yearIndex,
        appliedDay: clock.day,
        untilDay: Math.min(730, clock.day + 120),
        durationDays: 120,
        untilYearIndex: clock.yearIndex,
      }));
    const withRecords = (count: number): FarmState => ({
      ...baseState,
      clock,
      fields: baseState.fields.map((item) =>
        item.id === FIELD ? { ...item, amendments: active(count) } : item,
      ),
    });
    const capped = recordPrepaidAmendment(
      withRecords(MAX_AMENDMENTS_PER_FIELD),
      FIELD,
      'seed_treatment',
      clock,
    );
    expect(
      capped.fields.find((item) => item.id === FIELD)?.amendments,
    ).toHaveLength(MAX_AMENDMENTS_PER_FIELD);
    const added = recordPrepaidAmendment(
      withRecords(MAX_AMENDMENTS_PER_FIELD - 1),
      FIELD,
      'seed_treatment',
      clock,
    );
    expect(
      added.fields.find((item) => item.id === FIELD)?.amendments,
    ).toHaveLength(MAX_AMENDMENTS_PER_FIELD);
    expect(() => assertStateInvariants(added)).not.toThrow();
  });

  test('BIO-2 the prepaid path frees expired slots before the cap check', () => {
    const baseState = base();
    const clock = { ...baseState.clock, day: 300 };
    const stale = Array.from({ length: MAX_AMENDMENTS_PER_FIELD }, (_, i) => ({
      id: `AM-DEAD-${i}`,
      amendmentId: 'seed_treatment' as const,
      appliedYearIndex: 0,
      appliedDay: 1,
      untilDay: 61,
      durationDays: 60,
      untilYearIndex: 0,
    }));
    const state: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 300 },
      fields: baseState.fields.map((item) =>
        item.id === FIELD ? { ...item, amendments: stale } : item,
      ),
    };
    const added = recordPrepaidAmendment(state, FIELD, 'seed_treatment', clock);
    const records =
      added.fields.find((item) => item.id === FIELD)?.amendments ?? [];
    expect(records).toHaveLength(1);
    expect(records[0]?.amendmentId).toBe('seed_treatment');
  });

  test('BIO-13 the window view publishes the current stand stage', () => {
    const baseState = base();
    const field = baseState.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const empty = amendmentWindowView(field);
    expect(empty.stage).toBeNull();
    expect(empty.currentlyOpen).toBe(true);
    const stand = floweringStand();
    const flowering = {
      ...field,
      cropStand: { ...stand, stage: 'flowering' as const },
    };
    const closed = amendmentWindowView(flowering as FieldState);
    expect(closed.stage).toBe('flowering');
    expect(closed.currentlyOpen).toBe(false);
    expect(closed.outOfWindowStages).toContain('flowering');
  });

  test('BIO-13 get_amendment_status reports the stage on a flowering stand', async () => {
    const run = await createRun({ seed: 'biologicals-window-stage' });
    const stand = floweringStand();
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: { ...stand, stage: 'flowering' as const },
            }
          : candidate,
      ),
    };
    const session = createSession({ ...run, state });
    const status = await invokeTool(session, 'get_amendment_status', {
      fieldId: FIELD,
    });
    const data = status.data as {
      window?: { stage: string | null; currentlyOpen: boolean };
    };
    expect(data.window?.stage).toBe('flowering');
    expect(data.window?.currentlyOpen).toBe(false);
  });

  test('BIO-15 the over-application alert points at the status read, not the apply', () => {
    const state = base();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const stack = Array.from({ length: 3 }, (_, index) => ({
      id: `AM-OVER-${index}`,
      amendmentId: 'mycorrhizal_inoculant' as const,
      appliedYearIndex: state.clock.yearIndex,
      appliedDay: state.clock.day,
      untilDay: Math.min(730, state.clock.day + 120),
      durationDays: 120,
      untilYearIndex: 0,
      ...(index === 2 ? { overApplicationPenaltyCents: 900 } : {}),
    }));
    stack.push({
      id: 'AM-EXPIRING',
      amendmentId: 'seed_treatment' as const,
      appliedYearIndex: state.clock.yearIndex,
      appliedDay: state.clock.day,
      untilDay: Math.min(730, state.clock.day + 10),
      durationDays: 10,
      untilYearIndex: state.clock.yearIndex,
    });
    const stacked: FarmState = {
      ...state,
      fields: state.fields.map((item) =>
        item.id === FIELD ? { ...item, amendments: stack } : item,
      ),
    };
    const alerts = amendmentAlerts(stacked);
    const over = alerts.find((alert) => alert.id.includes('over_applied'));
    expect(over?.enablingTool).toBe('get_amendment_status');
    expect(over?.severity).toBe('medium');
    const expiring = alerts.find((alert) => alert.id.includes('expiring'));
    expect(expiring?.enablingTool).toBe('apply_soil_amendment');
  });

  test('BIO-16 a missing amendmentId is a validation error, not a domain code', async () => {
    const run = await createRun({ seed: 'biologicals-required-args' });
    const session = createSession(run);
    const missing = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
    });
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(missing.status).toBe('rejected');
    const complete = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'mycorrhizal_inoculant',
    });
    expect(complete.code).toBe('OK');
  });

  test('BIO-10 order_input prices a treated seed lot once at purchase', async () => {
    const run = await createRun({ seed: 'biologicals-treated-seed-order' });
    const session = createSession(run);
    const field = session.run.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const corn = catalog.crops.crops.find((crop) => crop.id === 'corn');
    const rate = corn?.planting.seed_rates[0];
    if (rate === undefined) throw new TypeError('no corn seed rate');
    const seeds = rate.quantity * field.acres;
    const order = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: seeds,
      seedTreatment: true,
    });
    if (order.code !== 'OK') {
      // A seeded supplier strike/shortfall is a legitimate order outcome; the
      // treatment charge only exists on a filled order.
      expect(['STOCK_OUT', 'PARTIAL_FILL']).toContain(order.code);
      return;
    }
    const data = order.data as {
      costCents: number;
      seedTreatmentCents?: number;
    };
    expect(data.seedTreatmentCents).toBe(field.acres * 1500);
    const scheduled = session.run.state.scheduled.find(
      (item) => item.productId === 'seed-corn',
    );
    expect(scheduled?.seedLot?.seedTreatment).toBe(true);
    expect(scheduled?.amountCents).toBe(data.costCents);
  });

  test('BIO-10 an untreated seed order carries no seed-treatment charge', async () => {
    const run = await createRun({ seed: 'biologicals-untreated-seed-order' });
    const session = createSession(run);
    const order = await invokeTool(session, 'order_input', {
      product: 'seed-corn',
      quantity: 33_500,
    });
    if (order.code !== 'OK') {
      expect(['STOCK_OUT', 'PARTIAL_FILL']).toContain(order.code);
      return;
    }
    expect(
      (order.data as { seedTreatmentCents?: number }).seedTreatmentCents,
    ).toBeUndefined();
    const scheduled = session.run.state.scheduled.find(
      (item) => item.productId === 'seed-corn',
    );
    expect(scheduled?.seedLot?.seedTreatment).toBeUndefined();
  });

  test('BIO-4 the biological uplift reaches a bounded share of harvest yield', () => {
    const profile = AMENDMENT_PROFILES.mycorrhizal_inoculant;
    const cornWeights = [0.22, 0.2, 0.17, 0.15, 0.13, 0.13] as const;
    const baseQuality = {
      waterQuality: 1,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 0.9,
      managementQuality: 1,
      sensitivities: cornWeights,
    };
    const unstressed = dailyQualityProduct({
      ...baseQuality,
      physicalQuality: 1,
    });
    const lifted = dailyQualityProduct({
      ...baseQuality,
      physicalQuality: Math.min(1, 0.9 * profile.uptakeFactor),
    });
    // The amendment only bites when the physical-quality channel is stressed;
    // in a healthy stand the clamped channel returns exactly the baseline.
    expect(unstressed).toBe(1);
    expect(lifted).toBeGreaterThan(0.9 ** 0.13);
    expect(lifted).toBeLessThanOrEqual(1);
    // Published bound: 1.12^(0.13) - 1 = 1.48% of corn harvest yield.
    expect(profile.uptakeFactor ** 0.13 - 1).toBeCloseTo(0.0148, 3);
  });
});

describe('compost entity-readiness regressions', () => {
  test('C-1 an out-of-window compost application is a rejected domain code with a recovery tool', async () => {
    const run = await createRun({ seed: 'compost-out-of-window' });
    const stand = floweringStand();
    const state: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: { ...stand, stage: 'flowering' as const },
            }
          : candidate,
      ),
    };
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'compost',
    });
    expect(result.ok).toBe(false);
    expect(result.code).toBe('OUT_OF_WINDOW');
    expect(result.status).toBe('rejected');
    expect(session.harnessErrors).toHaveLength(0);
    const data = result.data as { enablingTool?: string };
    expect(data.enablingTool).toBe('get_amendment_status');
    const field = session.run.state.fields.find((item) => item.id === FIELD);
    expect(field?.amendments ?? []).toHaveLength(0);
  });

  test('C-5 partial compost inventory fuses with cash and reports the split', () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      inventory: [
        ...baseState.inventory,
        {
          id: 'L-COMPOST-2',
          productId: 'compost',
          quantity: 2,
          unit: 'acre',
          valueCents: 2 * 4_200,
        },
      ],
    };
    const cashBefore = state.finance.cashCents;
    const applied = applySoilAmendment(state, FIELD, 'compost', state.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.data.inventoryUnitsUsed).toBe(2);
    expect(applied.data.cashUnitsCharged).toBe(38);
    expect(applied.data.costCents).toBe(40 * 4_200);
    expect(applied.state.finance.cashCents).toBe(cashBefore - 38 * 4_200);
    expect(
      applied.state.inventory.some((lot) => lot.id === 'L-COMPOST-2'),
    ).toBe(false);
  });

  test('C-2 expired compost records are pruned so the cap clears', () => {
    const state = base();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const expired: FarmState = {
      ...state,
      // Clock is well past the expiry of every stored record.
      clock: { ...state.clock, day: 30 },
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              amendments: Array.from(
                { length: MAX_AMENDMENTS_PER_FIELD },
                (_, i) => ({
                  id: `AM-OLD-${i}`,
                  amendmentId: 'compost',
                  appliedYearIndex: 0,
                  appliedDay: 1,
                  untilDay: 10,
                  durationDays: 10,
                }),
              ),
            }
          : candidate,
      ),
    };
    // Clock is well past the expiry of every stored record.
    const applied = applySoilAmendment(
      expired,
      FIELD,
      'compost',
      expired.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    const amended = applied.state.fields.find((item) => item.id === FIELD);
    expect(amended?.amendments).toHaveLength(1);
  });

  test('H-1 zoned stands receive the compost uptake factor and zone-soil N credit', () => {
    const baseState = buildStartingState(catalog);
    const corn = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1200,
        plantingDay: 100,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 450,
          harvestCostCentsPerUnit: 100,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      // Vegetative GDD so the wind event below stresses the physical channel.
      gddAccrued: 300,
    };
    const zoned = (state: FarmState): FarmState => ({
      ...state,
      clock: { ...state.clock, day: 200 },
      events: [
        {
          eventId: 'wind',
          severity: 'high',
          startTick: 0,
          expiresAtTick: 100_000,
        } as never,
      ],
      fields: state.fields.map((candidate, index) =>
        index === 0
          ? ({
              ...candidate,
              cropStand: undefined,
              zones: [
                {
                  id: 'Z-01',
                  acres: candidate.acres / 2,
                  cropStand: { ...corn },
                },
                {
                  id: 'Z-02',
                  acres: candidate.acres / 2,
                  cropStand: { ...corn },
                },
              ],
              zoneSoils: {
                'Z-01': { ...candidate.soil },
                'Z-02': { ...candidate.soil },
              },
            } as never)
          : candidate,
      ),
    });
    const runAgronomy = (state: FarmState): FarmState => {
      let current = state;
      for (let tick = 0; tick < 8; tick += 1) {
        current = runTick(
          current,
          [createAgronomySystem(10)],
          { seed: 'compost-zone-h1' },
          undefined,
          { allowPartialSystems: true, validate: false },
        );
      }
      return current;
    };
    const plain = runAgronomy(zoned(baseState));
    const zonedBase = zoned(baseState);
    const applied = applySoilAmendment(
      zonedBase,
      FIELD,
      'compost',
      zonedBase.clock,
    );
    if (!applied.ok) throw new TypeError('application failed');
    const amended = runAgronomy(applied.state);
    const plainZone = (
      plain.fields[0] as never as {
        zones: {
          cropStand: {
            qualityHistory: { physicalQuality: number }[];
          };
        }[];
      }
    ).zones[0]?.cropStand.qualityHistory.at(-1)?.physicalQuality;
    const amendedZone = (
      amended.fields[0] as never as {
        zones: {
          cropStand: {
            qualityHistory: { physicalQuality: number }[];
          };
        }[];
      }
    ).zones[0]?.cropStand.qualityHistory.at(-1)?.physicalQuality;
    expect(plainZone).toBeDefined();
    expect(amendedZone).toBeDefined();
    expect(amendedZone! / plainZone!).toBeCloseTo(
      AMENDMENT_PROFILES.compost.uptakeFactor,
      5,
    );
    const plainN = (
      plain.fields[0] as never as {
        zoneSoils: Record<string, { nitrogenKgHa: number }>;
      }
    ).zoneSoils['Z-01']?.nitrogenKgHa;
    const amendedN = (
      amended.fields[0] as never as {
        zoneSoils: Record<string, { nitrogenKgHa: number }>;
      }
    ).zoneSoils['Z-01']?.nitrogenKgHa;
    expect(plainN).toBeDefined();
    expect(amendedN).toBeGreaterThan(plainN!);
  }, 60_000);

  test('L-1 requireInventory refuses a short compost lot with MISSING_INVENTORY', async () => {
    const run = await createRun({ seed: 'compost-require-inventory' });
    const session = createSession(run);
    const result = await invokeTool(session, 'apply_soil_amendment', {
      fieldId: FIELD,
      amendmentId: 'compost',
      requireInventory: true,
    });
    expect(result.code).toBe('MISSING_INVENTORY');
    expect(result.status).toBe('rejected');
    const data = result.data as { enablingTool?: string };
    expect(data.enablingTool).toBe('order_input');
  });

  test('L-3 an on-farm windrow compost is charged its home-grown cost, not the retail price', async () => {
    const baseState = buildStartingState(catalog);
    const field = baseState.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const state = {
      ...baseState,
      fields: baseState.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              distanceToWaterM: 100,
              distanceToWellM: 100,
              distanceToHouseM: 100,
            }
          : candidate,
      ),
      extendedSystems: {
        ...baseState.extendedSystems,
        manureStorage: {
          facilities: [],
          hauls: [],
          windrows: [
            {
              id: 'COMPOST-L3',
              facilityId: 'MF-ANY',
              builtYearIndex: baseState.clock.yearIndex,
              builtDay: baseState.clock.day - 70,
              feedstockKg: 10_000,
              turnCount: 3,
              temperatureC: 50,
              cured: true,
              lastTurnDay: baseState.clock.day - 10,
              feedstockSpeciesId: 'dairy_cow',
              finishedKg: 5_500,
              lostKg: 4_500,
            },
          ],
        },
      },
    } as never as FarmState;
    const applied = applyFinishedCompost(
      state,
      'COMPOST-L3',
      field.id,
      baseState.clock,
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('application failed');
    expect(applied.data.costCents).toBe(5_500 * 5);
    expect(applied.data.costCents).not.toBe(field.acres * 4_200);
    const amended = applied.state.fields.find(
      (candidate) => candidate.id === field.id,
    );
    const record = amended?.amendments?.[0];
    expect(record?.amendmentId).toBe('compost');
    // The windrow's own nutrient mass is applied directly, so the flat
    // per-acre N credit is suppressed rather than double-counted.
    expect(record?.nitrogenCreditKgHa).toBe(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applySoilAmendment).not.toBeAny();
expectTypeOf(amendmentUptakeFactor).not.toBeAny();
expectTypeOf(amendmentWaterFactor).not.toBeAny();
expectTypeOf(amendmentNitrogenCredit).not.toBeAny();
