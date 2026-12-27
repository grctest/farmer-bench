import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';
import { buildSuggestions } from '../src/game/suggestions.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-suggestions]]
function tools(...names: string[]): TurnContext['tools'] {
  return names.map((name) => ({
    name,
    available: true,
  })) as unknown as TurnContext['tools'];
}

function context(overrides: Partial<TurnContext>): TurnContext {
  return {
    fields: [],
    herds: [],
    alerts: [],
    deadlines: [],
    workers: [],
    tools: [],
    ...overrides,
  } as unknown as TurnContext;
}

function desks(overrides: Record<string, unknown>): TurnContext['desks'] {
  return overrides as unknown as TurnContext['desks'];
}

function catalogActionIds(): Set<string> {
  return new Set(buildGameActions(context({})).map((action) => action.id));
}

function allTriggers(): TurnContext {
  return context({
    fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'mature' }],
    herds: [
      { id: 'H-001', herdId: 'H-001', speciesId: 'layer', head: 1, heatDanger: true },
    ],
    alerts: [
      { id: 'crop:frost:F-001', message: 'Frost warning for F-001' },
      { id: 'pest:forecast:F-001', message: 'Pest pressure is rising' },
    ],
    workers: [{ workerId: 'W-001', fatigue: 85 }],
    deadlines: [{ kind: 'insurance', daysUntil: 2 }],
    tools: tools('harvest_field'),
    desks: desks({
      storage: {
        active: true,
        structures: [],
        lots: [{ lotId: 'L-001', siloHeatingRisk: true }],
      },
      market: {
        events: [
          {
            id: 'E-001',
            eventId: 'drought',
            name: 'Drought',
            severity: 'high',
            affectedSystems: [],
          },
        ],
        recentCloses: [],
        futuresCurve: [],
      },
    }),
  });
}

describe('guided farm suggestions', () => {
  test('suggests planting an empty field', () => {
    const suggestions = buildSuggestions(
      context({
        fields: [{ fieldId: 'F-001' }],
        tools: tools('plant_field'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('plant');
  });

  test('suggests harvesting a mature field', () => {
    const suggestions = buildSuggestions(
      context({
        fields: [{ fieldId: 'F-001', cropId: 'corn', stage: 'mature' }],
        tools: tools('harvest_field'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('harvest');
  });

  test('suggests tending a herd', () => {
    const suggestions = buildSuggestions(
      context({
        herds: [{ id: 'H-001', herdId: 'H-001', speciesId: 'layer', head: 1 }],
        tools: tools('manage_livestock'),
      }),
    );
    expect(suggestions.map((entry) => entry.id)).toContain('feed');
  });

  test('falls back to advancing the phase', () => {
    const suggestions = buildSuggestions(context({}));
    expect(suggestions.at(-1)?.id).toBe('advance');
  });

  test('ignores an alert whose tool is unavailable', () => {
    const suggestions = buildSuggestions(
      context({
        alerts: [{ message: 'Fix the fence', enablingTool: 'fence_check' }],
      }),
    );
    expect(suggestions.map((entry) => entry.reason)).not.toContain(
      'Fix the fence',
    );
  });
});

describe('weather suggestions', () => {
  test('protects the crop from frost with a spray', () => {
    const suggestions = buildSuggestions(
      context({
        alerts: [{ id: 'crop:frost:F-001', message: 'Frost injury' }],
      }),
    );
    const frost = suggestions.find((entry) => entry.id === 'weather-frost');
    expect(frost?.title).toBe('Protect the crop from frost');
    expect(frost?.actionId).toBe('spray');
    expect(frost?.priority).toBe(0);
  });

  test('protects the crop from heat with irrigation', () => {
    const suggestions = buildSuggestions(
      context({
        alerts: [{ id: 'crop:flowering_heat:F-001', message: 'Hot days' }],
      }),
    );
    const heat = suggestions.find((entry) => entry.id === 'weather-heat');
    expect(heat?.title).toBe('Protect the crop from heat');
    expect(heat?.actionId).toBe('irrigate');
    expect(heat?.priority).toBe(0);
  });
});

describe('bin suggestions', () => {
  test('flags a lot past its holding window', () => {
    const suggestions = buildSuggestions(
      context({
        desks: desks({
          storage: {
            active: true,
            structures: [],
            lots: [{ lotId: 'L-001', holdingWindowExceeded: true }],
          },
        }),
      }),
    );
    const bin = suggestions.find((entry) => entry.id === 'bin-heating');
    expect(bin?.title).toBe('A lot is heating');
    expect(bin?.actionId).toBe('dry-grain');
    expect(bin?.detail).toContain('L-001');
  });

  test('flags a lot with silo heating risk', () => {
    const suggestions = buildSuggestions(
      context({
        desks: desks({
          storage: {
            active: true,
            structures: [],
            lots: [{ lotId: 'L-002', siloHeatingRisk: true }],
          },
        }),
      }),
    );
    expect(
      suggestions.find((entry) => entry.id === 'bin-heating')?.actionId,
    ).toBe('dry-grain');
  });
});

describe('herd suggestions', () => {
  test('waters a herd in heat danger', () => {
    const suggestions = buildSuggestions(
      context({
      herds: [
        { id: 'H-001', herdId: 'H-001', speciesId: 'layer', head: 1, heatDanger: true },
      ],
    }),
    );
    const herd = suggestions.find((entry) => entry.id === 'herd-risk');
    expect(herd?.title).toBe('Check the herd');
    expect(herd?.actionId).toBe('water');
    expect(herd?.detail).toContain('H-001');
  });

  test('flags stale bedding', () => {
    const suggestions = buildSuggestions(
      context({
      herds: [
        { id: 'H-002', herdId: 'H-002', speciesId: 'layer', head: 1, beddingDry: false },
      ],
    }),
    );
    expect(
      suggestions.find((entry) => entry.id === 'herd-risk')?.actionId,
    ).toBe('husbandry-bedding');
  });

  test('flags a withdrawal block', () => {
    const suggestions = buildSuggestions(
      context({
        herds: [
        {
          id: 'H-003',
          herdId: 'H-003',
          speciesId: 'layer',
          head: 1,
          withdrawal: { blocked: true },
        },
      ],
      }),
    );
    expect(
      suggestions.find((entry) => entry.id === 'herd-risk')?.actionId,
    ).toBe('herd-status');
  });
});

describe('pest, market and crew suggestions', () => {
  test('scouts the field on a pest alert', () => {
    const suggestions = buildSuggestions(
      context({
        alerts: [{ id: 'pest:forecast:F-001', message: 'Pest pressure' }],
      }),
    );
    const pest = suggestions.find((entry) => entry.id === 'pest-scout');
    expect(pest?.title).toBe('Scout the field');
    expect(pest?.actionId).toBe('scout');
  });

  test('reports an active market event without inventing an action', () => {
    const suggestions = buildSuggestions(
      context({
        desks: desks({
          market: {
            events: [
              {
                id: 'E-001',
                eventId: 'drought',
                name: 'Drought',
                severity: 'high',
                affectedSystems: [],
              },
            ],
            recentCloses: [],
            futuresCurve: [],
          },
        }),
      }),
    );
    const market = suggestions.find((entry) => entry.id === 'market-event');
    expect(market?.title).toBe('A market event is active');
    expect(market?.actionId).toBeUndefined();
  });

  test('rests a fatigued crew without inventing an action', () => {
    const suggestions = buildSuggestions(
      context({ workers: [{ workerId: 'W-001', fatigue: 85 }] }),
    );
    const crew = suggestions.find((entry) => entry.id === 'crew-rest');
    expect(crew?.title).toBe('Rest the crew');
    expect(crew?.actionId).toBeUndefined();
  });

  test('does not rest a crew below the fatigue threshold', () => {
    const suggestions = buildSuggestions(
      context({ workers: [{ workerId: 'W-001', fatigue: 20 }] }),
    );
    expect(suggestions.map((entry) => entry.id)).not.toContain('crew-rest');
  });
});

describe('bounds and priority', () => {
  test('orders risk before time-critical work and opportunities', () => {
    const suggestions = buildSuggestions(allTriggers(), 20);
    const priorities = suggestions.map((entry) => entry.priority);
    expect(priorities).toEqual([0, 0, 0, 0, 0, 1, 1, 1]);
  });

  test('caps the list at eight even when more are possible', () => {
    expect(buildSuggestions(allTriggers()).length).toBe(8);
    expect(buildSuggestions(allTriggers(), 20).length).toBe(8);
  });

  test('still honours a smaller explicit limit', () => {
    expect(buildSuggestions(allTriggers(), 3).length).toBe(3);
  });

  test('only emits action ids defined in the action catalog', () => {
    const catalog = catalogActionIds();
    const suggestions = buildSuggestions(allTriggers(), 20);
    expect(catalog.has('store-grain')).toBe(true);
    for (const suggestion of suggestions) {
      if (suggestion.actionId === undefined) continue;
      expect(catalog.has(suggestion.actionId)).toBe(true);
    }
  });
});

describe('sprayer and seed suggestions', () => {
  const baseDesks = {
    sprayerHygiene: {
      machines: [{ machineId: 'M-1', residueProductId: 'herbicide-grass' }],
      notices: [
        {
          id: 'POLL-1',
          fieldId: 'F-001',
          apiaryId: 'A-1',
          issuedYearIndex: 0,
          issuedDay: 1,
          ageDays: 40,
          daysRemaining: 0,
          expired: true,
        },
      ],
    },
    seed: {
      lots: [
        {
          lotId: 'LOT-SEED-1',
          productId: 'seed-corn',
          savedSeed: true,
          isolationMet: false,
          isolationMeasuredM: 180,
          isolationRequiredM: 200,
        },
      ],
    },
  };

  test('cleans a dirty sprayer and renotifies an expired notice', () => {
    const suggestions = buildSuggestions(
      context({
        tools: tools('manage_sprayer'),
        desks: desks(baseDesks),
      }),
      20,
    );
    const residue = suggestions.find((entry) => entry.id === 'sprayer-residue');
    expect(residue?.title).toBe('Clean the sprayer');
    expect(residue?.detail).toContain('M-1');
    expect(residue?.actionId).toBe('tool:manage_sprayer');
    expect(
      suggestions.find((entry) => entry.id === 'pollinator-notice-expired')
        ?.title,
    ).toBe('Renotify the apiary');
  });

  test('surfaces a saved-seed hold and a short isolation', () => {
    const suggestions = buildSuggestions(
      context({
        tools: tools('relicense_seed', 'record_isolation'),
        desks: desks(baseDesks),
      }),
      20,
    );
    expect(
      suggestions.find((entry) => entry.id === 'saved-seed')?.actionId,
    ).toBe('tool:relicense_seed');
    const isolation = suggestions.find(
      (entry) => entry.id === 'seed-isolation-short',
    );
    expect(isolation?.detail).toContain('180 m of 200 m');
  });

  test('does not offer a sprayer fix when the tool is unavailable', () => {
    const suggestions = buildSuggestions(context({ desks: desks(baseDesks) }));
    expect(suggestions.map((entry) => entry.id)).not.toContain(
      'sprayer-residue',
    );
  });
});

describe('deadline naming', () => {
  test('names a rent deadline instead of the generic review card', () => {
    const suggestions = buildSuggestions(
      context({
        deadlines: [{ kind: 'lease_rent', daysUntil: 2, amountCents: 120000 }],
      }),
      20,
    );
    const card = suggestions.find((entry) => entry.id === 'deadline');
    expect(card?.title).toBe('Rent due soon');
    expect(card?.detail).toContain('$1200.00');
  });

  test('falls back to the generic title for an unknown kind', () => {
    const suggestions = buildSuggestions(
      context({ deadlines: [{ kind: 'something_new', daysUntil: 1 }] }),
      20,
    );
    expect(
      suggestions.find((entry) => entry.id === 'deadline')?.title,
    ).toBe('Review a deadline');
  });
});

describe('power reserve suggestion', () => {
  test('warns about a low published fuel reserve', () => {
    const suggestions = buildSuggestions(
      context({
        machines: [
          {
            machineId: 'M-GEN',
            kind: 'generator',
            fields: { fuelL: 10, fuelCapacityL: 100 },
          },
        ],
      }),
      20,
    );
    const card = suggestions.find((entry) => entry.id === 'power-risk');
    expect(card?.title).toBe('Check the power reserve');
    expect(card?.actionId).toBe('refuel');
  });

  test('says nothing when the reserve is healthy', () => {
    const suggestions = buildSuggestions(
      context({
        machines: [
          {
            machineId: 'M-GEN',
            kind: 'generator',
            fields: { fuelL: 90, fuelCapacityL: 100, backup: true },
          },
        ],
      }),
      20,
    );
    expect(suggestions.find((entry) => entry.id === 'power-risk')).toBeUndefined();
  });
});
