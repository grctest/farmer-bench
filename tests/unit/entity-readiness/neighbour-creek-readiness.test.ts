/** Regressions for the `neighbour-creek` entity-readiness findings (NC-H1, NC-M1, NC-M3, NC-M4, NC-M5). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  adjustNeighbourStanding,
  communityReport,
  waterSetbackGate,
} from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

const catalog = await loadCatalogBundle();
const SEED = 'neighbour-creek-readiness';
const CREEK = 'neighbour-creek';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result as { data: unknown }).data as Record<string, unknown>;
}

function creek(state: FarmState) {
  const neighbour = state.neighbours?.find((entry) => entry.id === CREEK);
  if (neighbour === undefined) throw new Error('missing neighbour-creek');
  return neighbour;
}

function withFieldDistance(state: FarmState, distanceM: number): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === state.fields[0]?.id
        ? { ...field, distanceToWaterM: distanceM }
        : field,
    ),
  };
}

describe('NC-M1 water setback uses the water-body catalog geometry', () => {
  test('default creek at 400 m is not a violation', () => {
    const gate = waterSetbackGate(starter());
    expect(gate.neighbourId).toBe(CREEK);
    expect(gate.distanceM).toBe(400);
    expect(gate.violation).toBe(false);
    expect(gate.code).toBeNull();
  });

  test('a field-level 60 m placeholder cannot shadow a closer catalog water body', () => {
    const base = starter();
    const state = withFieldDistance(
      {
        ...base,
        neighbours: base.neighbours.map((neighbour) =>
          neighbour.id === CREEK
            ? { ...neighbour, distanceKm: 0.02 }
            : neighbour,
        ),
      },
      60,
    );
    const gate = waterSetbackGate(state, state.fields[0]?.id);
    expect(gate.distanceM).toBe(20);
    expect(gate.violation).toBe(true);
    expect(gate.code).toBe('WATER_SETBACK_VIOLATION');
  });

  test('set_field_setbacks cannot loosen the gate to 60 m', () => {
    const base = starter();
    const set = invoke('set_field_setbacks', base, {
      fieldId: base.fields[0]?.id ?? 'F-001',
    });
    expect(set.code).toBe('OK');
    const gate = waterSetbackGate(set.state, base.fields[0]?.id);
    expect(gate.distanceM).toBe(400);
    expect(gate.violation).toBe(false);
  });

  test('a world with no water-body neighbour keeps the field-level distance', () => {
    const base = starter();
    const state = withFieldDistance(
      {
        ...base,
        neighbours: base.neighbours.filter(
          (neighbour) => neighbour.kind !== 'water_body',
        ),
      },
      8,
    );
    const gate = waterSetbackGate(state, state.fields[0]?.id);
    expect(gate.neighbourId).toBeNull();
    expect(gate.distanceM).toBe(8);
    expect(gate.violation).toBe(true);
  });
});

describe('NC-H1 the 30 m water setback is enforced on spray', () => {
  test('a 25 m field is refused with WATER_SETBACK_VIOLATION and no work order', () => {
    const state = withFieldDistance(starter(), 25);
    const result = invoke('spray_field', state, {
      fieldId: state.fields[0]?.id ?? 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
    });
    expect(result.code).toBe('WATER_SETBACK_VIOLATION');
    const data = dataOf(result);
    expect(data['enablingTool']).toBe('set_field_setbacks');
    const setback = data['waterSetback'] as {
      requiredM: number;
      violation: boolean;
    };
    expect(setback.requiredM).toBe(30);
    expect(setback.violation).toBe(true);
    expect(result.state).toBe(state);
  });

  test('the default creek at 400 m leaves spray unobstructed', () => {
    const state = starter();
    const result = invoke('spray_field', state, {
      fieldId: state.fields[0]?.id ?? 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
    });
    expect(result.code).not.toBe('WATER_SETBACK_VIOLATION');
    const risk = invoke('get_drift_risk', state, {
      fieldId: state.fields[0]?.id ?? 'F-001',
    });
    const setback = dataOf(risk)['waterSetback'] as { violation: boolean };
    expect(setback.violation).toBe(false);
  });

  test('a manure setback breach files a runoff complaint against the creek', async () => {
    const session = createSession(await createRun({ seed: SEED }));
    const herd: HerdState = {
      id: 'H-DAIRY',
      speciesId: 'dairy_cow',
      head: 20,
      valueCents: 10_000_000,
      feedReserveKg: 5_000,
      feedReserveValueCents: 100_000,
      waterReserveL: 5_000,
      healthPct: 100,
      productUnits: 0,
      manureKg: 5_000,
      housing: 'confined',
    };
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: withManureSpreader({
        ...state,
        livestock: [herd],
        fields: state.fields.map((field) => ({
          ...field,
          distanceToWaterM: 10,
          distanceToWellM: 10,
          distanceToHouseM: 10,
        })),
        extendedSystems: {
          ...state.extendedSystems,
          compliance: {
            ...state.extendedSystems?.compliance,
            filings: state.extendedSystems?.compliance?.filings ?? 0,
            manureFacilities: [
              {
                instanceId: 'MF-DAIRY',
                facilityId: 'facility_dairy_freestall_large',
              },
            ],
            manureApplicationRecords:
              state.extendedSystems?.compliance?.manureApplicationRecords ?? [],
          },
        },
      }),
    };
    const before = creek(session.run.state).standing;
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      manureKg: 1_000,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
    });
    expect(result.code).toBe('OK');
    expect(creek(session.run.state).standing).toBeLessThan(before);
    expect(creek(session.run.state).complaints).toBeGreaterThan(0);
  });
});

describe('NC-M3 a bare neighbour id resolves the persisted standing', () => {
  test('get_reputation(neighbour-creek) reports the complaint-adjusted standing', () => {
    const state = starter();
    const filed = invoke('file_complaint', state, {
      neighbourId: CREEK,
      kind: 'runoff',
      magnitude: 1,
      evidence: state.fields[0]?.id ?? '',
    });
    expect(filed.code).toBe('OK');
    const expected = creek(filed.state).standing;
    expect(expected).toBeLessThan(50);
    const rep = invoke('get_reputation', filed.state, {
      counterpartyId: CREEK,
    });
    expect(rep.code).toBe('OK');
    const data = dataOf(rep);
    expect(data['standing']).toBe(expected);
    expect(data['score']).toBe(expected);
    expect(data['resolvedId']).toBe(`neighbour:${CREEK}`);
  });

  test('an unknown bare id still reports the neutral default', () => {
    const rep = invoke('get_reputation', starter(), {
      counterpartyId: 'neighbour-unknown',
    });
    expect(rep.code).toBe('OK');
    const data = dataOf(rep);
    expect(data['score']).toBe(50);
    expect(data['band']).toBe('neutral');
  });
});

describe('NC-M4 every neighbour standing write mirrors the reputation graph', () => {
  test('adjustNeighbourStanding moves neighbour row and neighbour:<id> together', () => {
    const base = starter();
    const adjusted = adjustNeighbourStanding(base, CREEK, -10, base.clock);
    expect(creek(adjusted).standing).toBe(40);
    const rep = invoke('get_reputation', adjusted, {
      counterpartyId: `neighbour:${CREEK}`,
    });
    expect(dataOf(rep)['score']).toBe(40);
    const report = invoke('get_reputation', adjusted, {});
    const counterparties = dataOf(report)['counterparties'] as readonly {
      id: string;
      score: number;
    }[];
    expect(
      counterparties.find((row) => row.id === `neighbour:${CREEK}`)?.score,
    ).toBe(40);
    expect(
      communityReport(adjusted).neighbours.find((row) => row.id === CREEK)
        ?.standing,
    ).toBe(40);
  });
});

describe('NC-M5 observation discloses the waterBody flag', () => {
  test('externalities.neighbours carries waterBody true only for the creek', () => {
    const observation = buildObservation(starter(), { seed: SEED });
    const rows = observation.externalities?.neighbours ?? [];
    const row = rows.find((candidate) => candidate.id === CREEK);
    expect(row?.waterBody).toBe(true);
    const land = rows.find((candidate) => candidate.id === 'neighbour-hansen');
    expect(land?.waterBody).toBe(false);
  });
});
