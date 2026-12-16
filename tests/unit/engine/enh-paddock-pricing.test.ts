/** NEW-01: paddock establishment is priced by engine state, never by caller marks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  creditGrazedIntake,
  establishPaddockResult,
  paddockForageValueCentsPerKg,
  paddockStandQuality,
} from '../../../src/farmbench/engine/housing.ts';
import { NOMINAL_FEED_VALUE_CENTS_PER_KG } from '../../../src/farmbench/engine/livestock-reserves.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-paddock-pricing]]
const catalog = await loadCatalogBundle();
const context = { catalog };
const hayCentsPerKg =
  catalog.products.products.find((product) => product.id === 'hay')?.base_price
    .amount_cents ?? 18;

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

/** Drops a crop stand so the field reads as pure pasture with no stand quality. */
function asPasture(
  field: FarmState['fields'][number],
  forageKgHa: number,
): FarmState['fields'][number] {
  const { cropStand, ...rest } = field;
  void cropStand;
  return { ...rest, pastureAcres: field.acres, forageKgHa };
}

/** Starting farm whose first field carries `forageKgHa` of standing pasture. */
function pastureState(forageKgHa: number): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting state needs a field');
  return {
    ...base,
    fields: base.fields.map((candidate, index) =>
      index === 0 ? asPasture(candidate, forageKgHa) : candidate,
    ),
  };
}

function herdIn(paddockId: string): HerdState {
  return {
    id: 'H-PADDOCK',
    speciesId: 'sheep',
    head: 20,
    valueCents: 200_000,
    healthPct: 100,
    housing: 'range',
    paddockId,
  };
}

describe('NEW-01 paddock forage pricing', () => {
  test('establishing from pasture transfers engine forage and derives its value', () => {
    const state = pastureState(2_000);
    const sourceBefore = state.fields[0]?.forageKgHa ?? 0;
    const result = invoke('establish_paddock', state, { acres: 1 });
    expect(result.code).toBe('OK');
    const data = result.data as { paddockId: string };
    const paddock = result.state.paddocks?.find(
      (entry) => entry.id === data.paddockId,
    );
    expect(paddock).toBeDefined();
    const standQuality = 2_000 / 4_000;
    const expectedValue = paddockForageValueCentsPerKg({
      catalogForageCentsPerKg: hayCentsPerKg,
      standQuality,
    });
    expect(paddock?.forageKgHa).toBeCloseTo(2_000, 6);
    expect(paddock?.forageValueCentsPerKg).toBe(expectedValue);
    expect(paddock?.forageValueCentsPerKg ?? 0).toBeLessThanOrEqual(
      NOMINAL_FEED_VALUE_CENTS_PER_KG,
    );
    // The standing forage moved out of the pasture field instead of minting.
    expect(result.state.fields[0]?.forageKgHa ?? 0).toBeLessThan(sourceBefore);
  });

  test('grazing converts paddock intake at the engine-derived value', () => {
    const established = invoke('establish_paddock', pastureState(2_000), {
      acres: 1,
    });
    expect(established.code).toBe('OK');
    const paddockId = (established.data as { paddockId: string }).paddockId;
    const paddock = established.state.paddocks?.find(
      (entry) => entry.id === paddockId,
    );
    if (paddock === undefined) throw new Error('established paddock missing');
    const herd = herdIn(paddockId);
    const grazable: FarmState = {
      ...established.state,
      livestock: [herd],
      paddocks: (established.state.paddocks ?? []).map((entry) =>
        entry.id === paddockId ? { ...entry, waterHeated: true } : entry,
      ),
    };
    const expectedValue = Math.min(
      paddock.forageValueCentsPerKg ?? Number.POSITIVE_INFINITY,
      paddockForageValueCentsPerKg({
        catalogForageCentsPerKg: hayCentsPerKg,
        standQuality: paddockStandQuality(paddock),
      }),
    );
    const navBefore = computeNav(grazable).total;
    const result = invoke('graze_paddock', grazable, {
      paddockId,
      herdId: herd.id,
      days: 1,
    });
    expect(result.code).toBe('OK');
    const intakeKg = (result.data as { intakeKg: number }).intakeKg;
    expect(intakeKg).toBeGreaterThan(0);
    const after = result.state.livestock.find((entry) => entry.id === herd.id);
    expect(after?.feedReserveValueCents ?? 0).toBe(
      Math.round(intakeKg * expectedValue),
    );
    expect(computeNav(result.state).total - navBefore).toBe(
      Math.round(intakeKg * expectedValue),
    );
    expect(
      result.state.paddocks?.find((entry) => entry.id === paddockId)
        ?.forageKgHa,
    ).toBeLessThan(paddock.forageKgHa);
  });

  test('caller forage and price marks cannot mint paddock value or NAV', () => {
    const state = buildStartingState(catalog);
    const result = invoke('establish_paddock', state, {
      acres: 1,
      forageKgHa: 4_000,
      valueCentsPerKg: 9_999,
      forageValueCentsPerKg: 9_999,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      paddockId: string;
      forageKgHa: number;
      forageValueCentsPerKg: number;
      ignoredArgs?: readonly string[];
    };
    const paddock = result.state.paddocks?.find(
      (entry) => entry.id === data.paddockId,
    );
    expect(data.forageKgHa).toBe(0);
    expect(data.forageValueCentsPerKg).toBe(0);
    expect(paddock?.forageKgHa).toBe(0);
    expect(paddock?.forageValueCentsPerKg).toBe(0);
    expect(data.ignoredArgs).toContain('forageKgHa');
    expect(data.ignoredArgs).toContain('valueCentsPerKg');
    expect(data.ignoredArgs).toContain('forageValueCentsPerKg');

    const herd = herdIn(data.paddockId);
    const grazable: FarmState = {
      ...result.state,
      livestock: [herd],
      paddocks: (result.state.paddocks ?? []).map((entry) =>
        entry.id === data.paddockId ? { ...entry, waterHeated: true } : entry,
      ),
    };
    const navBefore = computeNav(grazable).total;
    const grazed = invoke('graze_paddock', grazable, {
      paddockId: data.paddockId,
      herdId: herd.id,
      days: 1,
    });
    expect(grazed.code).toBe('OK');
    expect((grazed.data as { intakeKg: number }).intakeKg).toBe(0);
    expect(computeNav(grazed.state).total).toBe(navBefore);
  });

  test('a persisted paddock mark above the nominal value is rejected', () => {
    const result = establishPaddockResult(buildStartingState(catalog), {
      id: 'PAD-INFLATED',
      acres: 1,
      forageKgHa: 1_000,
      restDays: 21,
      forageValueCentsPerKg: NOMINAL_FEED_VALUE_CENTS_PER_KG + 1,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('grazed intake value is capped at the nominal feed value', () => {
    const state = buildStartingState(catalog);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starting state needs a herd');
    const credited = creditGrazedIntake(state, herd.id, 10, 10_000);
    const after = credited.livestock.find((entry) => entry.id === herd.id);
    expect(
      (after?.feedReserveValueCents ?? 0) -
        (herd.feedReserveValueCents ?? 0),
    ).toBe(10 * NOMINAL_FEED_VALUE_CENTS_PER_KG);
  });
});
