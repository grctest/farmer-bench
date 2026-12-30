/** Graze-rest parasite-load lens: refusals, stay-graze, rest, intake gain, FEC/drench, observability. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { PaddockState } from '../../src/farmbench/engine/grazing.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  ENVIRONMENTAL_LENSES,
  environmentalLensCounterfactual,
} from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import {
  canonicalToolCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#environmental-graze-rest-regressions]]
const catalog = await loadCatalogBundle();

function tool(
  name: string,
  state: FarmState,
  args: unknown,
  context?: unknown,
) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
}

function paddock(id: string, patch: Partial<PaddockState> = {}): PaddockState {
  return {
    id,
    acres: 10,
    forageKgHa: 2_000,
    forageCeilingKgHa: 2_000,
    forageCeilingMaxKgHa: 2_000,
    restDays: 0,
    residualCm: 12,
    parasiteLoad: 0,
    fenceOk: true,
    waterHeated: true,
    ...patch,
  };
}

function grazingState(load: number): FarmState {
  const base = buildStartingState(catalog);
  const herd = base.livestock[0];
  if (herd === undefined) throw new Error('starting state needs a herd');
  return {
    ...base,
    livestock: [{ ...herd, paddockId: 'P-1' }],
    paddocks: [
      paddock('P-1', { parasiteLoad: load }),
      paddock('P-2', { restDays: 30, parasiteLoad: 0.1 }),
    ],
  };
}

describe('grazing refusal codes are registered results', () => {
  test('PASTURE_REST_REQUIRED and WATER_FROZEN are known handler codes', () => {
    expect(isKnownToolCode('PASTURE_REST_REQUIRED')).toBe(true);
    expect(isKnownToolCode('WATER_FROZEN')).toBe(true);
    expect(canonicalToolCode('PASTURE_REST_REQUIRED')).toBe(
      'PASTURE_REST_REQUIRED',
    );
    expect(canonicalToolCode('WATER_FROZEN')).toBe('WATER_FROZEN');
  });
});

describe('rotate_pasture and stay-graze loop', () => {
  test('a herd standing in a paddock can keep grazing without the entry rest gate', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('starting state needs a herd');
    const state: FarmState = {
      ...base,
      livestock: [{ ...herd, paddockId: 'P-1' }],
      paddocks: [paddock('P-1', { restDays: 0 })],
    };
    const result = tool('graze_paddock', state, {
      paddockId: 'P-1',
      herdId: herd.id,
      days: 7,
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.paddocks?.find((entry) => entry.id === 'P-1')?.restDays,
    ).toBe(0);
  });

  test('rotate then next-day graze works and the vacated paddock gets no instant rest', () => {
    const state = grazingState(0.4);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starting state needs a herd');
    const rotated = tool('rotate_pasture', state, {
      herdId: herd.id,
      toPaddockId: 'P-2',
    });
    expect(rotated.code).toBe('OK');
    const vacated = rotated.state.paddocks?.find((entry) => entry.id === 'P-1');
    expect(vacated?.restDays).toBe(0);
    expect(vacated?.parasiteLoad).toBeCloseTo(0.4, 3);
    const nextDay: FarmState = {
      ...rotated.state,
      clock: { ...rotated.state.clock, day: state.clock.day + 1 },
    };
    const grazed = tool('graze_paddock', nextDay, {
      paddockId: 'P-2',
      herdId: herd.id,
      days: 7,
    });
    expect(grazed.code).toBe('OK');
  });
});

describe('parasite gain tracks realised intake', () => {
  test('full take adds the full band while a bare paddock adds none', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('starting state needs a herd');
    const fullState: FarmState = {
      ...base,
      livestock: [{ ...herd, paddockId: 'P-FULL' }],
      paddocks: [paddock('P-FULL', { forageKgHa: 2_000 })],
    };
    const full = tool('graze_paddock', fullState, {
      paddockId: 'P-FULL',
      herdId: herd.id,
      days: 7,
    });
    expect(full.code).toBe('OK');
    expect(
      full.state.paddocks?.find((entry) => entry.id === 'P-FULL')?.parasiteLoad,
    ).toBeCloseTo(0.35, 5);

    const bareState: FarmState = {
      ...base,
      livestock: [{ ...herd, paddockId: 'P-BARE' }],
      paddocks: [paddock('P-BARE', { forageKgHa: 0 })],
    };
    const bare = tool('graze_paddock', bareState, {
      paddockId: 'P-BARE',
      herdId: herd.id,
      days: 7,
    });
    expect(bare.code).toBe('OK');
    expect((bare.data as { intakeKg: number }).intakeKg).toBe(0);
    expect(
      bare.state.paddocks?.find((entry) => entry.id === 'P-BARE')?.parasiteLoad,
    ).toBe(0);
  });
});

describe('FEC reads the paddock and drench clears it', () => {
  test('fec tracks paddock load and a targeted drench lowers the pasture load', () => {
    const state = grazingState(0.35);
    const herd = state.livestock[0];
    if (herd === undefined) throw new Error('starting state needs a herd');
    const fec = manageLivestock(
      state,
      { action: 'fec_test', herdId: herd.id },
      { catalog, seed: 'graze-regress' },
    );
    expect(fec.code).toBe('OK');
    const fecEpg = (fec.data as { fecEpg: number }).fecEpg;
    expect(fecEpg).toBeGreaterThan(0);
    expect(fecEpg).toBeLessThanOrEqual(0.35 * 1500 * 1.15);

    const drenched = manageLivestock(
      {
        ...fec.state,
        livestock: fec.state.livestock.map((entry) =>
          entry.id === herd.id
            ? {
                ...entry,
                parasiteProgramme: {
                  ...(entry.parasiteProgramme ?? {}),
                  drenchPlanId: 'wormer-a',
                  fecEpg: 800,
                  lastFecYearIndex: fec.state.clock.yearIndex,
                  lastFecDay: fec.state.clock.day,
                },
              }
            : entry,
        ),
      },
      { action: 'drench', herdId: herd.id, product: 'wormer-b' },
      { catalog },
    );
    expect(drenched.code).toBe('OK');
    expect((drenched.data as { efficacy: number }).efficacy).toBe(0.95);
    const after = drenched.state.paddocks?.find((entry) => entry.id === 'P-1');
    expect(after?.parasiteLoad ?? 1).toBeLessThan(0.35);
    expect(after?.parasiteLoad).toBeCloseTo(0.018, 3);
  });
});

describe('days-grazed and parasite readout placement', () => {
  test('graze readout and herd views expose graze stamps and load', () => {
    const base = grazingState(0.35);
    const stamped: FarmState = {
      ...base,
      livestock: base.livestock.map((entry) => ({
        ...entry,
        lastGrazeYearIndex: base.clock.yearIndex,
        lastGrazeDay: base.clock.day,
      })),
    };
    const state = stamped;
    const observation = buildObservation(state, { navCents: 0 });
    const derived = (
      observation.infrastructure as unknown as {
        derived: {
          graze: { paddockId: string; lastGrazeDay?: number | null }[];
        };
      }
    ).derived;
    const row = derived.graze.find((entry) => entry.paddockId === 'P-1') as
      | { lastGrazeDay?: number | null; basis?: string }
      | undefined;
    expect(row?.lastGrazeDay).toBe(state.clock.day);
    expect(row?.basis).toContain('condition score accrues over multiple weeks');
    const herd = observation.herds.find((entry) => entry.id === 'H-001');
    expect(herd?.paddockId).toBe('P-1');
    expect(herd?.paddockParasiteLoad).toBeCloseTo(0.35, 3);

    const fieldStatus = tool('get_field_status', state, {});
    expect(JSON.stringify(fieldStatus.data)).toContain('parasiteLoad');
    const herdStatus = tool('get_herd_status', state, {});
    expect(JSON.stringify(herdStatus.data)).toContain('parasiteLoad');
  });
});

describe('parasite alert and environmental lens', () => {
  test('a rested-but-loaded paddock raises PADDOCK_PARASITE_LOAD, clean does not', () => {
    const system = createLivestockSystem(catalog.animals);
    const loaded = system.run(grazingState(0.12), {
      completedClock: { ...grazingState(0.12).clock, phase: 'night' as const },
      seed: 'graze-regress',
    }) as FarmState;
    const clean = system.run(grazingState(0.0), {
      completedClock: { ...grazingState(0.0).clock, phase: 'night' as const },
      seed: 'graze-regress',
    }) as FarmState;
    expect(
      loaded.notices?.some((notice) => notice.code === 'PADDOCK_PARASITE_LOAD'),
    ).toBe(true);
    expect(
      clean.notices?.some((notice) => notice.code === 'PADDOCK_PARASITE_LOAD'),
    ).toBe(false);
  });

  test('paddock_parasite lens is paired and prices careful above control', () => {
    expect(ENVIRONMENTAL_LENSES).toContain('paddock_parasite');
    const state = buildStartingState(catalog);
    const result = environmentalLensCounterfactual(state, 'paddock_parasite');
    expect(result.pass).toBe(true);
    expect(result.deltaCents).toBeGreaterThan(0);
  });
});
