import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  deriveMilkComponents,
  milkSettlementMultiplier,
} from '../src/farmbench/engine/dairy-operations.ts';
import { broilerPhaseReadout } from '../src/farmbench/engine/livestock-ration.ts';
import { buildObservation } from '../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#dairy-observation]]
const catalog = await loadCatalogBundle();
const SEED = 'dairy-observation';
const context = { catalog, seed: SEED };

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, context);
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function herd(overrides: Partial<HerdState>): HerdState {
  return {
    id: 'H-T',
    speciesId: 'beef_cow_calf',
    head: 10,
    valueCents: 100_000,
    feedReserveKg: 100,
    feedReserveValueCents: 1_000,
    waterReserveL: 100,
    healthPct: 90,
    productUnits: 0,
    manureKg: 0,
    housing: 'confined',
    ...overrides,
  };
}

function stateWith(herds: readonly HerdState[]): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, livestock: [...base.livestock, ...herds] };
}

describe('dairy observation and phase readout', () => {
  test('component derivation and settlement label ration as volume-only', () => {
    const components = deriveMilkComponents({
      daysInMilk: 150,
      scc: 150,
      mastitisCases: 0,
    });
    expect(components.rationBasis).toBe('volume-only');
    expect(components.fatPct).toBeGreaterThan(3.5);
    expect(components.proteinPct).toBeGreaterThan(3);
    const settlement = milkSettlementMultiplier({
      ...components,
      scc: 150,
    });
    expect(settlement.rationBasis).toBe('volume-only');
    expect(settlement.netMultiplier).toBeGreaterThan(0);
  });

  test('broiler phase readout pins the 21/42 engine boundaries', () => {
    expect(broilerPhaseReadout(0)).toEqual({
      currentPhase: 'starter',
      daysToNextPhase: 21,
    });
    expect(broilerPhaseReadout(21).currentPhase).toBe('starter');
    expect(broilerPhaseReadout(22).currentPhase).toBe('grower');
    expect(broilerPhaseReadout(42)).toEqual({
      currentPhase: 'grower',
      daysToNextPhase: 0,
    });
    expect(broilerPhaseReadout(43)).toEqual({
      currentPhase: 'finisher',
      daysToNextPhase: null,
    });
  });

  test('get_herd_status publishes the phase readout for a broiler herd', () => {
    const state = stateWith([
      herd({
        id: 'H-BROIL',
        speciesId: 'broiler',
        ageDays: 22,
        avgWeightKg: 0.5,
      }),
    ]);
    const result = invoke('get_herd_status', state, { detail: 'herd' });
    expect(result.code).toBe('OK');
    const rows = (dataOf(result)['herds'] as Record<string, unknown>[]).filter(
      (row) => row['herdId'] === 'H-BROIL',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.['currentPhase']).toBe('grower');
    expect(rows[0]?.['daysToNextPhase']).toBe(20);
  });
});

describe('pre-sale calf quote', () => {
  const thin = herd({
    id: 'H-CALF',
    avgWeightKg: 300,
    conditionScore: 1.8,
  });

  test('grade and quote follow persisted weight, condition and marbling EPD', () => {
    const state = stateWith([thin]);
    const plain = invoke('get_calf_quote', state, { herdId: 'H-CALF' });
    expect(plain.code).toBe('OK');
    const plainData = dataOf(plain);
    expect(plainData['calfGrade']).toBe('C');
    expect(plainData['enablingTool']).toBe('manage_livestock action=sell');

    const withEpds: FarmState = {
      ...state,
      genetics: {
        records: [
          {
            id: 'G-CALF',
            herdId: 'H-CALF',
            speciesId: 'beef_cow_calf',
            role: 'sire',
            status: 'active',
            epds: { marbling: 0.6 },
          },
        ],
      },
    };
    const improved = invoke('get_calf_quote', withEpds, { herdId: 'H-CALF' });
    const improvedData = dataOf(improved);
    expect(improvedData['calfGrade']).toBe('B');
    expect(improvedData['priceCentsPerHead']).toBeGreaterThan(
      plainData['priceCentsPerHead'] as number,
    );

    const status = invoke('get_herd_status', withEpds, { detail: 'herd' });
    const row = (dataOf(status)['herds'] as Record<string, unknown>[]).find(
      (candidate) => candidate['herdId'] === 'H-CALF',
    );
    expect(row?.['calfQuote']).toEqual({
      calfGrade: 'B',
      priceCentsPerHead: improvedData['priceCentsPerHead'],
      enablingTool: 'manage_livestock action=sell',
    });
  });

  test('caller price and grade marks are echoed as ignored without authority', () => {
    const state = stateWith([thin]);
    const honest = dataOf(
      invoke('get_calf_quote', state, { herdId: 'H-CALF' }),
    );
    const forged = invoke('get_calf_quote', state, {
      herdId: 'H-CALF',
      priceCentsPerHead: 1,
      calfGrade: 'A',
      marblingEpd: 4,
    });
    const forgedData = dataOf(forged);
    expect(forgedData['calfGrade']).toBe(honest['calfGrade']);
    expect(forgedData['priceCentsPerHead']).toBe(honest['priceCentsPerHead']);
    expect(forgedData['ignoredArgs']).toEqual([
      'priceCentsPerHead',
      'calfGrade',
      'marblingEpd',
    ]);
    expect(forged.state).toBe(state);
  });
});

describe('consolidated parlour-crew view', () => {
  test('observation combines milkings, tank temperature, SCC and withdrawal', () => {
    const state = stateWith([
      herd({
        id: 'H-DAIRY',
        speciesId: 'dairy_cow',
        milkingsPerDay: 2,
        milkingsToday: 1,
        tankTempC: 5,
        scc: 320,
        mastitis: 2,
        lactationDay: 150,
      }),
    ]);
    const observation = buildObservation(state, { seed: SEED });
    const crew = (
      observation as unknown as {
        parlourCrew?: readonly Record<string, unknown>[];
      }
    ).parlourCrew;
    expect(crew?.length).toBe(1);
    const row = crew?.[0];
    expect(row?.['herdId']).toBe('H-DAIRY');
    expect(row?.['milkingsDue']).toBe(2);
    expect(row?.['milkingsDone']).toBe(1);
    expect(row?.['milkingsMissed']).toBe(1);
    expect(row?.['tankTempC']).toBe(5);
    expect(row?.['scc']).toBe(320);
    expect(row?.['mastitisCases']).toBe(2);
    expect(row?.['withdrawalTicks']).toBe(0);
    expect(typeof row?.['enablingTool']).toBe('string');
  });

  test('herd observation carries milk components and the dated milk hold', () => {
    const state = stateWith([
      herd({
        id: 'H-MILK',
        speciesId: 'dairy_cow',
        milkFatPct: 4.1,
        milkProteinPct: 3.3,
        componentTestYearIndex: 0,
        componentTestDay: 20,
        milkHoldUntilTick: 8,
      }),
    ]);
    const observation = buildObservation(state, { seed: SEED });
    const herds = (
      observation as unknown as {
        herds?: readonly Record<string, unknown>[];
      }
    ).herds;
    const row = herds?.find((entry) => entry['id'] === 'H-MILK');
    expect(row?.['milk']).toEqual({
      fatPct: 4.1,
      proteinPct: 3.3,
      testedYearIndex: 0,
      testedDay: 20,
    });
    expect(row?.['milkHold']).toEqual({
      active: true,
      untilTick: 8,
      remainingTicks: 8,
      daysRemaining: 2,
    });
    const detail = row?.['detail'] as Record<string, unknown> | undefined;
    expect(detail?.['milk']).toEqual(row?.['milk']);
    expect(detail?.['milkHold']).toEqual(row?.['milkHold']);
  });
});
