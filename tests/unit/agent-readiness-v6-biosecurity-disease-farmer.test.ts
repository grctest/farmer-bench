/** Regressions for the agent-readiness v6 biosecurity-disease findings (BD-1..BD-8). */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { livestockSaleGate } from '../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { MANAGE_LIVESTOCK_ACTIONS } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  availableToolsForState,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v6-biosecurity-disease-farmer]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'v6-biosecurity-disease',
  });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function herdIn(state: FarmState, herdId = 'H-001'): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === herdId);
  if (herd === undefined) throw new Error(`missing herd ${herdId}`);
  return herd;
}

function withDisease(
  state: FarmState,
  pathogen: string,
  overrides: Record<string, unknown> = {},
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) => ({
      ...herd,
      disease: {
        pathogen,
        severity: 0.3,
        daysRemaining: 14,
        quarantined: true,
        ...overrides,
      },
    })),
  };
}

function swineHerd(overrides: Partial<HerdState> = {}): HerdState {
  return {
    id: 'H-SWINE',
    speciesId: 'swine',
    head: 20,
    valueCents: 600_000,
    healthPct: 95,
    conditionScore: 3,
    daysSinceBirth: 200,
    avgWeightKg: 70,
    waterReserveL: 100,
    ...overrides,
  };
}

describe('BD-1 rehome_livestock consumes the sale gate and the selected scope', () => {
  test('negative: a quarantined herd cannot be rehomed and nothing settles', () => {
    const base = withDisease(buildStartingState(catalog), 'foot_and_mouth');
    const before = base;
    const rehome = invoke('rehome_livestock', before, {
      herdId: 'H-001',
      headCount: 5,
    });
    expect(rehome.code).toBe('QUARANTINE_BLOCK');
    expect(herdIn(rehome.state).head).toBe(herdIn(before).head);
    expect(rehome.state.finance.cashCents).toBe(before.finance.cashCents);
    expect(rehome.state.ledger.postings.length).toBe(
      before.ledger.postings.length,
    );
    expect(() => assertStateInvariants(rehome.state)).not.toThrow();
  });

  test('positive: a clean herd rehomes the selected animal ids once', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          ...herdIn(base),
          head: 3,
          individuals: [
            { id: 'A-1', herdId: 'H-001', status: 'active' },
            { id: 'A-2', herdId: 'H-001', status: 'active' },
            { id: 'A-3', herdId: 'H-001', status: 'active' },
          ],
        },
      ],
    };
    const rehome = invoke('rehome_livestock', state, {
      herdId: 'H-001',
      headCount: 1,
      animalIds: ['A-2'],
    });
    expect(rehome.code).toBe('OK');
    expect(herdIn(rehome.state).head).toBe(2);
    const retired = herdIn(rehome.state).individuals?.find(
      (animal) => animal.id === 'A-2',
    );
    expect(retired?.status).toBe('sold');
    const transfer = herdIn(rehome.state).movements?.at(-1);
    expect(transfer?.kind).toBe('transfer');
    expect(transfer?.animalIds).toEqual(['A-2']);
    expect(() => assertStateInvariants(rehome.state)).not.toThrow();
  });
});

describe('BD-2 reportable disease cannot be fabricated on a healthy herd', () => {
  test('negative: a healthy herd refuses a reportable order', () => {
    const before = buildStartingState(catalog);
    const refused = invoke('manage_livestock', before, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(herdIn(refused.state).disease).toBeUndefined();
    const depop = invoke('manage_livestock', refused.state, {
      herdId: 'H-001',
      action: 'depopulate',
      head: 2,
      reason: 'containment',
    });
    expect(depop.code).not.toBe('OK');
  });

  test('positive: a live outbreak reports and depopulates with 50% indemnity', () => {
    const seeded = withDisease(buildStartingState(catalog), 'foot_and_mouth');
    const reported = invoke('manage_livestock', seeded, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
    });
    expect(reported.code).toBe('OK');
    expect(herdIn(reported.state).disease?.daysRemaining).toBe(30);
    const depop = invoke('manage_livestock', reported.state, {
      herdId: 'H-001',
      action: 'depopulate',
      head: 2,
      reason: 'containment',
    });
    expect(depop.code).toBe('OK');
    expect(data(depop).indemnityRate).toBe(0.5);
    expect(Number(data(depop).indemnityCents)).toBeGreaterThan(0);
  });
});

describe('BD-3 active standstill radius fails closed for every species', () => {
  function asfFarm(): FarmState {
    const base = buildStartingState(catalog);
    const infected = {
      ...swineHerd({
        id: 'H-SWINE-1',
        premisesId: 'PREM-S1',
        disease: {
          pathogen: 'asf',
          severity: 0.6,
          daysRemaining: 30,
          quarantined: true,
        },
      }),
    };
    const reported = invoke(
      'manage_livestock',
      {
        ...base,
        livestock: [infected],
      },
      {
        herdId: 'H-SWINE-1',
        action: 'report_disease',
        pathogen: 'asf',
      },
    );
    expect(reported.code).toBe('OK');
    return reported.state;
  }

  test('negative: an unknown-distance herd inside the zone is refused', () => {
    const farm = asfFarm();
    const other = swineHerd({ id: 'H-SWINE-2', premisesId: 'PREM-S2' });
    const state: FarmState = { ...farm, livestock: [...farm.livestock, other] };
    const gate = livestockSaleGate(state, {
      herd: other,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
    });
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe('STANDSTILL_BLOCK');
  });

  test('positive: the same herd outside the radius with a known distance clears', () => {
    const farm = asfFarm();
    const other = swineHerd({ id: 'H-SWINE-2', premisesId: 'PREM-S2' });
    const state: FarmState = { ...farm, livestock: [...farm.livestock, other] };
    const gate = livestockSaleGate(state, {
      herd: other,
      ordinal: state.clock.yearIndex * 365 + state.clock.day,
      currentTick: state.clock.ticks,
      distanceToInfectedPremisesMiles: 5,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.code).toBe('OK');
  });
});

describe('BD-4 material-vector episodes clear when the contaminated lot is disposed', () => {
  function contaminatedStarter(): FarmState {
    const base = buildStartingState(catalog);
    return {
      ...base,
      inventory: base.inventory.map((lot) =>
        lot.id === 'L-002' ? { ...lot, hazardAssay: 'contaminated' } : lot,
      ),
    };
  }

  function feedContaminated(): FarmState {
    const fed = invoke('manage_livestock', contaminatedStarter(), {
      herdId: 'H-001',
      action: 'feed',
      inventoryLotId: 'L-002',
      quantityKg: 10,
      allowHazard: true,
    });
    expect(fed.code).toBe('OK');
    return fed.state;
  }

  test('negative: the contaminated feed blocks the sale gate while the lot remains', () => {
    const fed = feedContaminated();
    const gate = livestockSaleGate(fed, {
      herd: herdIn(fed),
      ordinal: fed.clock.yearIndex * 365 + fed.clock.day,
      currentTick: fed.clock.ticks,
    });
    expect(gate.allowed).toBe(false);
    expect(gate.code).toBe('QUARANTINE_BLOCK');
  });

  test('positive: disposing the lot ends the episode and clears the gate', () => {
    const fed = feedContaminated();
    const disposed = invoke('manage_livestock', fed, {
      herdId: 'H-001',
      action: 'manage_feed_safety',
      feedSafetyAction: 'dispose',
      inventoryLotId: 'L-002',
    });
    expect(disposed.code).toBe('OK');
    const episode = disposed.state.healthEpisodes?.find(
      (entry) => entry.materialLotId === 'L-002',
    );
    expect(episode?.endedYearIndex).toBe(disposed.state.clock.yearIndex);
    expect(episode?.endedDay).toBe(disposed.state.clock.day);
    expect(herdIn(disposed.state).materialVectorEpisodeIds ?? []).toEqual([]);
    const gate = livestockSaleGate(disposed.state, {
      herd: herdIn(disposed.state),
      ordinal: disposed.state.clock.yearIndex * 365 + disposed.state.clock.day,
      currentTick: disposed.state.clock.ticks,
    });
    expect(gate.allowed).toBe(true);
    expect(gate.code).toBe('OK');
  });
});

describe('BD-5 evasion fine is disclosed on the successful sale path', () => {
  test('positive: a cull of an evading herd echoes the fine and posts once', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          ...herdIn(base),
          evasionMarker: {
            pathogen: 'high_path_ai',
            movementId: 'MV-V6-EVADE',
            day: 1,
            yearIndex: 0,
          },
        },
      ],
    };
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-001',
      headCount: 2,
    });
    expect(cull.code).toBe('OK');
    expect(data(cull).evasionFineCents).toBe(25_000);
    expect(data(cull).evasionFinePosted).toBe(true);
    const finePostings = cull.state.ledger.postings.filter(
      (posting) => posting.memo === 'Unreported movement fine (high_path_ai)',
    );
    expect(finePostings).toHaveLength(1);
  });

  test('negative: a clean herd sale omits the evasion fine key', () => {
    const state = buildStartingState(catalog);
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-001',
      headCount: 2,
    });
    expect(cull.code).toBe('OK');
    expect(data(cull).evasionFineCents).toBeUndefined();
    expect(data(cull).evasionFinePosted).toBeUndefined();
  });
});

describe('BD-6 reportable severity is disclosed as ignored', () => {
  test('positive: a non-HPAI reportable echoes severity in ignoredArgs', () => {
    const seeded = withDisease(buildStartingState(catalog), 'foot_and_mouth');
    const reported = invoke('manage_livestock', seeded, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'foot_and_mouth',
      severity: 0.9,
    });
    expect(reported.code).toBe('OK');
    expect(data(reported).ignoredArgs).toContain('severity');
    expect(herdIn(reported.state).disease?.severity).toBe(0.6);
  });

  test('negative: a non-reportable seeded outbreak keeps caller severity', () => {
    const state = buildStartingState(catalog);
    const reported = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'report_disease',
      pathogen: 'enteric',
      sourceAnimal: 2,
      severity: 0.9,
    });
    expect(reported.code).toBe('OK');
    expect(herdIn(reported.state).disease?.severity).toBe(0.9);
  });
});

describe('BD-7 manage_predation is only advertised with livestock', () => {
  test('positive: present with a herd and absent with no herds', () => {
    const base = buildStartingState(catalog);
    expect(
      availableToolsForState(base, 'M').some(
        (tool) => tool.name === 'manage_predation',
      ),
    ).toBe(true);
    expect(
      availableToolsForState({ ...base, livestock: [] }, 'M').some(
        (tool) => tool.name === 'manage_predation',
      ),
    ).toBe(false);
  });
});

describe('BD-8 follow-up aliases are advertised and standstill stays a read', () => {
  test('positive: the biosecurity aliases are in the advertised enum', () => {
    for (const alias of [
      'movement_permit',
      'movement_paperwork',
      'reportable_disease',
      'disease_order',
      'standstill',
      'depopulation',
      'depopulation_order',
    ]) {
      expect(MANAGE_LIVESTOCK_ACTIONS).toContain(alias);
    }
  });

  test('negative: action=standstill does not mutate state', () => {
    const state = buildStartingState(catalog);
    const result = invoke('manage_livestock', state, {
      herdId: 'H-001',
      action: 'standstill',
    });
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
  });
});
