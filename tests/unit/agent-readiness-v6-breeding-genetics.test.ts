/** Regressions for the agent-readiness v6 breeding-genetics findings (F-BG). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { calveAnimals } from '../../src/farmbench/engine/livestock-cohorts.ts';
import { advanceHerdDetail } from '../../src/farmbench/engine/livestock-detail-tick.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { GeneticsRecordState } from '../../src/farmbench/engine/state/advanced-systems-state.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-breeding-genetics]]
const catalog = await loadCatalogBundle();
const SEED = 'v6-breeding-genetics';

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
  context: { readonly catalog?: typeof catalog; readonly seed?: string } = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, {
    catalog,
    seed: SEED,
    ...context,
  });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function dairyHerd(): HerdState {
  const starter = baseState().livestock[0];
  if (starter === undefined) throw new Error('starting state has no herd');
  const copy = { ...starter, id: 'H-001' } as Record<string, unknown>;
  delete copy['breeding'];
  delete copy['individuals'];
  delete copy['cohorts'];
  delete copy['breedingInputs'];
  delete copy['advancedReproduction'];
  delete copy['embryoDonorGenetics'];
  delete copy['colostrum'];
  return {
    ...(copy as unknown as HerdState),
    speciesId: 'dairy_cow',
    head: 20,
    daysSinceBirth: 900,
    conditionScore: 3.5,
    avgWeightKg: 600,
  };
}

function stateWithDairy(
  patch: Partial<HerdState> = {},
  records?: readonly GeneticsRecordState[],
): FarmState {
  const state = baseState();
  return {
    ...state,
    livestock: [{ ...dairyHerd(), ...patch }],
    ...(records === undefined ? {} : { genetics: { records } }),
  } as FarmState;
}

describe('F-BG-01 get_genetics provider schema admits paging and candidate arrays', () => {
  const tool = findTool('get_genetics');
  if (tool === undefined) throw new Error('get_genetics is missing');

  test('schema publishes paging, rate inputs and object candidate arrays', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_genetics',
    );
    if (schema === undefined) throw new Error('get_genetics schema missing');
    const properties = (schema.inputSchema as Record<string, unknown>)[
      'properties'
    ] as Record<string, unknown>;
    for (const key of [
      'cursor',
      'limit',
      'cullRate',
      'mortalityRate',
      'growthRate',
    ]) {
      expect(properties[key]).toBeDefined();
    }
    expect(properties['sires']).toMatchObject({ type: 'array' });
    expect(properties['dams']).toMatchObject({ type: 'array' });
  });

  test('valid paging and candidate calls validate; invalid calls refuse', () => {
    expect(
      validateToolArgs(tool, {
        herdId: 'H-001',
        cursor: 1,
        limit: 2,
        cullRate: 0.2,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        sires: [{ id: 'catalog-sire' }],
        dams: [{ id: 'catalog-dam' }],
      }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { sires: 5 }).ok).toBe(false);
    expect(validateToolArgs(tool, { cursor: -1 }).ok).toBe(false);
    expect(validateToolArgs(tool, { unknownKey: true }).ok).toBe(false);
  });
});

describe('F-BG-02 night detail births carry parental EPDs and inbreeding', () => {
  test('advanceHerdDetail resolves the sire record from the ledger', () => {
    const sire: GeneticsRecordState = {
      id: 'S-01',
      herdId: 'H-001',
      speciesId: 'dairy_cow',
      role: 'sire',
      epds: { birth_weight: 8, weaning_weight: 40 },
      status: 'active',
    };
    const herd = {
      ...dairyHerd(),
      head: 2,
      individuals: [
        {
          id: 'H-001-A1',
          herdId: 'H-001',
          sex: 'female' as const,
          ageDays: 900,
          weightKg: 600,
          healthStatus: 'healthy' as const,
          status: 'active' as const,
        },
      ],
    };
    const advanced = advanceHerdDetail(
      herd,
      { records: [sire] },
      {
        seed: SEED,
        yearIndex: 0,
        day: 20,
        phase: 'night',
        night: true,
        detail: 'individual',
        diseaseActive: false,
        newInfection: false,
        birthGain: 1,
        deaths: 0,
        sireId: 'S-01',
        records: [sire],
      },
    );
    const birth = advanced.genetics?.records.find((record) =>
      record.id.includes('-NB'),
    );
    expect(birth).toBeDefined();
    expect(birth?.sireId).toBe('S-01');
    expect(birth?.damId).toBe('H-001-A1');
    expect(birth?.epds?.['birth_weight']).toBeGreaterThan(3);
  });
});

describe('F-BG-03 manual births preserve herd age', () => {
  test('parturition keeps daysSinceBirth and the colostrum birth stamp', () => {
    const state = stateWithDairy({
      breeding: { status: 'bred', daysBred: 283, species: 'cow' },
    });
    const result = invoke('manage_livestock', state, {
      action: 'parturition',
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find((h) => h.id === 'H-001');
    expect(herd?.daysSinceBirth).toBe(900);
    expect(herd?.colostrum?.lastBirthDay).toBe(state.clock.day);

    const status = invoke('get_genetics', result.state, {
      herdId: 'H-001',
    });
    expect(data(status)['ageDays']).toBe(900);
    expect(() => assertStateInvariants(result.state)).not.toThrow();
  });

  test('assist_birth keeps daysSinceBirth', () => {
    const state = stateWithDairy({
      breeding: { status: 'bred', daysBred: 283, species: 'cow' },
    });
    const result = invoke('manage_livestock', state, {
      action: 'assist_birth',
      herdId: 'H-001',
      method: 'jack',
    });
    const herd = result.state.livestock.find((h) => h.id === 'H-001');
    expect(herd?.daysSinceBirth).toBe(900);
  });

  test('rebreeding measures from the calving stamp, not a reset age', () => {
    const state = stateWithDairy({
      breeding: { status: 'bred', daysBred: 283, species: 'cow' },
    });
    const calved = invoke('manage_livestock', state, {
      action: 'parturition',
      herdId: 'H-001',
    });
    const tooSoon = invoke('manage_livestock', calved.state, {
      action: 'breed',
      herdId: 'H-001',
      method: 'natural',
      sireId: 'S-01',
    });
    expect(tooSoon.code).toBe('REBREEDING_TOO_SOON');
  });
});

describe('F-BG-07 newborn ids include the year', () => {
  test('same day in different years yields distinct ids', () => {
    const dam = {
      id: 'H-001-A1',
      herdId: 'H-001',
      sex: 'female' as const,
    };
    const opts = {
      seed: SEED,
      day: 5,
      phase: 'night',
      herdId: 'H-001',
      speciesId: 'dairy_cow',
      sireId: 'S-01',
    };
    const first = calveAnimals([], [dam], { ...opts, yearIndex: 0 });
    const second = calveAnimals([], [dam], { ...opts, yearIndex: 1 });
    expect(first.newborns[0]?.id).not.toBe(second.newborns[0]?.id);
    expect(first.newborns[0]?.id).toContain('-NB0-');
    expect(second.newborns[0]?.id).toContain('-NB1-');
  });
});

describe('F-BG-08 live sale and cull apply the genetics adjustment', () => {
  function highEpdRecords(): readonly GeneticsRecordState[] {
    return [
      {
        id: 'G-1',
        herdId: 'H-001',
        speciesId: 'dairy_cow',
        role: 'replacement',
        epds: { milk_lb: 5000, productive_life: 50 },
        status: 'active',
      },
    ];
  }

  test('cull_livestock pays more for a high-EPD herd', () => {
    const plain = invoke(
      'cull_livestock',
      stateWithDairy(),
      { herdId: 'H-001', headCount: 1 },
      { catalog, seed: SEED },
    );
    const elite = invoke(
      'cull_livestock',
      stateWithDairy({}, highEpdRecords()),
      { herdId: 'H-001', headCount: 1 },
      { catalog, seed: SEED },
    );
    expect(plain.code).toBe('OK');
    expect(elite.code).toBe('OK');
    expect(data(elite)['priceCentsPerHead'] as number).toBeGreaterThan(
      data(plain)['priceCentsPerHead'] as number,
    );
  });

  test('live sell pays the same premium basis', () => {
    const plain = invoke(
      'manage_livestock',
      stateWithDairy(),
      { action: 'sell', herdId: 'H-001', head: 1 },
      { catalog, seed: SEED },
    );
    const elite = invoke(
      'manage_livestock',
      stateWithDairy({}, highEpdRecords()),
      { action: 'sell', herdId: 'H-001', head: 1 },
      { catalog, seed: SEED },
    );
    expect(plain.code).toBe('OK');
    expect(elite.code).toBe('OK');
    expect((data(elite)['priceCentsPerHead'] as number) ?? 0).toBeGreaterThan(
      (data(plain)['priceCentsPerHead'] as number) ?? 0,
    );
  });
});

describe('F-BG-09 calvingDue surfaces the ET forecast row', () => {
  test('ET scheduled row appears on get_herd_status.calvingDue', () => {
    const state = stateWithDairy({
      breeding: { status: 'bred', daysBred: 10, species: 'cow' },
    });
    const withEt: FarmState = {
      ...state,
      scheduled: [
        {
          id: 'BREED-ET-H-001-0-10',
          kind: 'parturition',
          dueDay: 280,
          dueYearIndex: 0,
          forecastOnly: true,
          sourceHerdId: 'H-001',
        } as FarmState['scheduled'][number],
      ],
    };
    const result = invoke('get_herd_status', withEt, { herdId: 'H-001' });
    const herds = data(result)['herds'] as readonly Record<string, unknown>[];
    expect(herds[0]?.['calvingDue']).toMatchObject({ dueDay: 280 });
  });
});

describe('F-BG-11 get_genetics names the real prerequisite', () => {
  test('opening layer herd returns a buy_livestock hint', () => {
    const opening = baseState();
    const result = invoke('get_genetics', opening, {});
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(result.data)).toContain('buy_livestock');
    expect(JSON.stringify(result.data)).toContain('dairy_cow');
  });

  test('unknown herd id stays UNKNOWN_ID and a breeding herd reads OK', () => {
    const state = stateWithDairy();
    expect(invoke('get_genetics', state, { herdId: 'H-404' }).code).toBe(
      'UNKNOWN_ID',
    );
    expect(invoke('get_genetics', state, { herdId: 'H-001' }).code).toBe('OK');
  });
});

describe('F-BG-12 buy_livestock can bank a sire', () => {
  test('role=sire writes a sire ledger record used by mate selection', () => {
    const state = baseState();
    const bought = invoke(
      'buy_livestock',
      state,
      { species: 'dairy_cow', head: 6, role: 'sire' },
      { catalog, seed: SEED },
    );
    expect(bought.code).toBe('OK');
    const sireRecords = (bought.state.genetics?.records ?? []).filter(
      (record) => record.role === 'sire',
    );
    expect(sireRecords.length).toBeGreaterThan(0);
    const herdId = bought.state.livestock.at(-1)?.id;
    const genetics = invoke(
      'get_genetics',
      bought.state,
      {
        herdId,
        dams: [{ id: 'D-1', speciesId: 'dairy_cow' }],
      },
      { catalog, seed: SEED },
    );
    expect(genetics.code).toBe('OK');
    const recommendations = data(genetics)['recommendations'] as readonly {
      readonly sireId: string;
    }[];
    expect(
      recommendations.some((row) =>
        sireRecords.some((record) => record.id === row.sireId),
      ),
    ).toBe(true);
  });

  test('an invalid role is refused', () => {
    const result = invoke('buy_livestock', baseState(), {
      species: 'dairy_cow',
      head: 6,
      role: 'bogus',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('F-BG-13 pending counts respect the herdId filter', () => {
  test('a filtered status read counts only that herd', () => {
    const state = stateWithDairy();
    const herd = state.livestock[0] as HerdState;
    const protocol = {
      id: 'P-1',
      protocolId: 'ovsynch',
      startedYearIndex: 0,
      startedDay: 0,
      aiYearIndex: 0,
      aiDay: 10,
      completed: false,
      succeeded: false,
    } as const;
    const withProtocols: FarmState = {
      ...state,
      livestock: [
        {
          ...herd,
          advancedReproduction: { protocols: [protocol], transfers: [] },
        },
        {
          ...herd,
          id: 'H-002',
          advancedReproduction: { protocols: [protocol], transfers: [] },
        },
      ],
    };
    const filtered = invoke(
      'get_advanced_reproduction_status',
      withProtocols,
      { herdId: 'H-001' },
      { catalog, seed: SEED },
    );
    expect(data(filtered)['pending']).toBe(1);
    const unfiltered = invoke(
      'get_advanced_reproduction_status',
      withProtocols,
      {},
      {
        catalog,
        seed: SEED,
      },
    );
    expect(data(unfiltered)['pending']).toBe(2);
  });
});

describe('F-BG-05 manage_livestock surface advertises breeding args', () => {
  test('provider schema includes method, sireId, heatDetection, nitrogenTankLevelPct, breedingSpecies', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    if (schema === undefined)
      throw new Error('manage_livestock schema missing');
    const properties = (schema.inputSchema as Record<string, unknown>)[
      'properties'
    ] as Record<string, unknown>;
    for (const key of [
      ['method', 'method'],
      ['sireId', 'sire_id'],
      ['heatDetection', 'heat_detection'],
      ['nitrogenTankLevelPct', 'nitrogen_tank_level_pct'],
      ['breedingSpecies', 'breeding_species'],
    ]) {
      expect(
        properties[key[0]] !== undefined || properties[key[1]] !== undefined,
      ).toBe(true);
    }
    expect(schema?.description).toContain('genetics');
    expect(schema?.description).toContain('mating_plan');
    expect(schema?.description).toContain('auction');
    expect(schema?.description).toContain('processor_delivery');
  });
});
