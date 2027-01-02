/** Regressions for the frozen-ground variance exemption and single runoff violation per spread. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../helpers/manure-spreader.ts';

// @lat: [[unit-engine#Engine unit tests#Manure fix acceptance]]
function dairyHerd(): HerdState {
  return {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 100,
    valueCents: 10_000_000,
    feedReserveKg: 5_000,
    feedReserveValueCents: 100_000,
    waterReserveL: 5_000,
    healthPct: 100,
    productUnits: 0,
    manureKg: 20_000,
    housing: 'confined',
  };
}

/** Winter day (350), liquid CFO > 500 AU, frozen soil and the requested variance. */
async function winterSession(
  seed: string,
  opts: { readonly soilTempC: number; readonly withVariance: boolean },
) {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  const next: FarmState = {
    ...state,
    clock: clockAtTick((350 - 1) * 4),
    livestock: [dairyHerd()],
    fields: state.fields.map((field) => ({
      ...field,
      distanceToWaterM: 500,
      distanceToWellM: 500,
      distanceToHouseM: 500,
      soil: { ...field.soil, temperatureC: opts.soilTempC },
      waterClass: 'ordinary',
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
          {
            instanceId: 'MF-SWINE',
            facilityId: 'facility_swine_finisher_commercial',
          },
        ],
        manureApplicationRecords:
          state.extendedSystems?.compliance?.manureApplicationRecords ?? [],
      },
      ...(opts.withVariance
        ? {
            manureVariances: [
              {
                id: 'VAR-TEST',
                issuedYearIndex: state.clock.yearIndex,
                issuedDay: 1,
                kind: 'emergency_dnr_variance' as const,
              },
            ],
          }
        : {}),
    },
  };
  session.run = { ...session.run, state: withManureSpreader(next) };
  return session;
}

function newViolationKinds(before: FarmState, after: FarmState): string[] {
  return (after.extendedSystems?.compliance?.violations ?? [])
    .slice((before.extendedSystems?.compliance?.violations ?? []).length)
    .map((violation) => violation.kind);
}

describe('manure variance lifts the frozen-soil cut', () => {
  test('an authorised frozen-ground spread keeps full efficacy and records nothing', async () => {
    const session = await winterSession('frozen-variance-authorized', {
      soilTempC: -1,
      withVariance: true,
    });
    const before = session.run.state;
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: before.fields[0]?.id ?? 'F-001',
      manureKg: 3_785,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
      hoursToIncorporation: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      efficacyFactor: number;
      warnings?: string[];
      winterRuleAssessment?: {
        prohibited: boolean;
        emergencyVariance: boolean;
      };
    };
    expect(data.efficacyFactor).toBe(1);
    expect(data.winterRuleAssessment?.prohibited).toBe(false);
    expect(data.winterRuleAssessment?.emergencyVariance).toBe(true);
    expect((data.warnings ?? []).some((w) => w.includes('frozen_ground'))).toBe(
      false,
    );
    expect(newViolationKinds(before, session.run.state)).toEqual([]);
  });

  test('without a variance the frozen-soil cut still fires', async () => {
    const session = await winterSession('frozen-variance-unauthorized', {
      soilTempC: -1,
      withVariance: false,
    });
    const before = session.run.state;
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: before.fields[0]?.id ?? 'F-001',
      manureKg: 3_785,
      acres: 5,
      applicationMethod: 'immediate_incorporation',
      hoursToIncorporation: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { efficacyFactor: number; warnings?: string[] };
    expect(data.efficacyFactor).toBeLessThan(1);
    expect((data.warnings ?? []).some((w) => w.includes('frozen_ground'))).toBe(
      true,
    );
    expect(newViolationKinds(before, session.run.state)).toContain(
      'manure_frozen',
    );
  });
});

describe('one application records one runoff violation', () => {
  test('setback breach plus late incorporation records a single manure_runoff', async () => {
    const session = await winterSession('runoff-dedupe-single', {
      soilTempC: 2,
      withVariance: true,
    });
    const state = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...state,
        fields: state.fields.map((field) => ({
          ...field,
          distanceToWaterM: 10,
          waterClass: 'high_quality' as const,
        })),
      },
    };
    const before = session.run.state;
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: before.fields[0]?.id ?? 'F-001',
      manureKg: 3_785,
      acres: 5,
      applicationMethod: 'surface_broadcast',
      hoursToIncorporation: 120,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { efficacyFactor: number; warnings?: string[] };
    expect(data.efficacyFactor).toBeCloseTo(0.35, 10);
    expect(
      (data.warnings ?? []).some((w) => w.startsWith('setback_breach')),
    ).toBe(true);
    expect(
      (data.warnings ?? []).some((w) => w.startsWith('incorporation_late')),
    ).toBe(true);
    const kinds = newViolationKinds(before, session.run.state);
    expect(kinds.filter((kind) => kind === 'manure_runoff')).toHaveLength(1);
    const recorded = (
      session.run.state.extendedSystems?.compliance?.violations ?? []
    ).at(-1);
    expect(recorded?.kind).toBe('manure_runoff');
    expect(recorded?.reason).toContain('setback_breach');
    expect(recorded?.reason).toContain('incorporation_late');
  });
});
