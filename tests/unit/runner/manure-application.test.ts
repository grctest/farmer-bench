/** Manure application tools. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

// @lat: [[unit-runner#Runner unit tests#manure application tools]]
describe('manure application tools', () => {
  test('applies nutrients, consumes herd manure, and exposes retained records', async () => {
    const run = await createRun({ seed: 'manure-application-records-test' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing starting layer herd');
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: clockAtTick(32 * 4),
        livestock: run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 1_000 }
            : candidate,
        ),
      }),
    });
    const soilBefore = session.run.state.fields[0]?.soil;
    if (soilBefore === undefined) throw new Error('missing starting field');

    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 907,
      acres: 20,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    expect(applied.data).toMatchObject({
      record: {
        id: 'MANURE-00001',
        herdId: herd.id,
        speciesId: 'layer',
        fieldId: 'F-001',
        manureProfileId: 'poultry_dry_litter',
        manureKg: 907,
        acres: 20,
        applicationMethod: 'surface_broadcast',
        evidenceStatus: 'provisional',
      },
      remainingManureKg: 1_000 - 907,
      futureOrganicNitrogenRelease: 'not_modeled',
      laborMachineryAndSpreadingCost: 'modeled_spread_cost',
    });
    expect(session.run.state.fields[0]?.soil.nitrogenKgHa).toBeGreaterThan(
      soilBefore.nitrogenKgHa,
    );
    expect(session.run.state.fields[0]?.soil.phosphorusKgHa).toBeGreaterThan(
      soilBefore.phosphorusKgHa,
    );
    expect(session.run.state.fields[0]?.soil.potassiumKgHa).toBeGreaterThan(
      soilBefore.potassiumKgHa,
    );
    assertStateInvariants(session.run.state);
    const compliance = session.run.state.extendedSystems?.compliance;
    const record = compliance?.manureApplicationRecords?.[0];
    if (compliance === undefined || record === undefined) {
      throw new Error('missing retained manure application');
    }
    expect(() =>
      assertStateInvariants({
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          compliance: {
            ...compliance,
            manureApplicationRecords: [
              {
                ...record,
                appliedNitrogenLb: record.appliedNitrogenLb + 1,
              },
            ],
          },
        },
      }),
    ).toThrow('manure application nutrient record');

    const history = await invokeTool(session, 'get_manure_applications', {});
    expect(history.code).toBe('OK');
    expect(history.data).toHaveLength(1);
    const mmpStatus = await invokeTool(session, 'get_mmp_status', {});
    expect(mmpStatus.data).toMatchObject({ manureApplicationRecordCount: 1 });

    const sample = await invokeTool(session, 'soil_test', {
      field_id: 'F-001',
    });
    expect(sample.code).toBe('OK');
    expect(
      session.run.state.fields[0]?.soilTests?.[0]?.invalidatedAnalytes,
    ).toContain('all');
  });

  test('rejects unsupported species and manure amounts above herd reserves', async () => {
    const run = await createRun({ seed: 'manure-application-rejections-test' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing starting layer herd');
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        livestock: run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, speciesId: 'llama', manureKg: 10 }
            : candidate,
        ),
      }),
    });
    const initialState = session.run.state;

    const insufficient = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 11,
      application_method: 'surface_broadcast',
    });
    expect(insufficient.code).toBe('INSUFFICIENT_INVENTORY');
    expect(session.run.state).toBe(initialState);

    const unsupported = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: 'F-001',
      manure_kg: 1,
      application_method: 'surface_broadcast',
    });
    expect(unsupported.code).toBe('UNSUPPORTED');
    expect(session.run.state).toBe(initialState);
  });

  test('flags winter-date applications instead of blocking them', async () => {
    const run = await createRun({ seed: 'manure-winter-ban-test' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing starting layer herd');

    const makeSession = (day: number) =>
      createSession({
        ...run,
        state: withManureSpreader({
          ...run.state,
          clock: clockAtTick((day - 1) * 4),
          livestock: run.state.livestock.map((candidate) =>
            candidate.id === herd.id
              ? { ...candidate, manureKg: 100 }
              : candidate,
          ),
        }),
      });

    for (const day of [296, 32]) {
      const session = makeSession(day);
      const result = await invokeTool(session, 'apply_manure', {
        herd_id: herd.id,
        field_id: 'F-001',
        manure_kg: 10,
        application_method: 'surface_broadcast',
      });
      // Free will: the application proceeds with a halved efficacy and a
      // recorded violation for the inspection lottery.
      expect(result.code).toBe('OK');
      const warnings = (result.data as { warnings?: unknown[] }).warnings ?? [];
      expect(
        warnings.some(
          (warning) =>
            typeof warning === 'string' && warning.startsWith('winter_ban'),
        ),
      ).toBe(true);
      expect(
        (result.data as { efficacyFactor: number }).efficacyFactor,
      ).toBeLessThanOrEqual(0.5);
      const violations =
        session.run.state.extendedSystems?.compliance?.violations ?? [];
      expect(violations.some((entry) => entry.kind === 'manure_window')).toBe(
        true,
      );
    }

    for (const day of [295, 33]) {
      const session = makeSession(day);
      const result = await invokeTool(session, 'apply_manure', {
        herd_id: herd.id,
        field_id: 'F-001',
        manure_kg: 10,
        application_method: 'surface_broadcast',
      });
      expect(result.code).toBe('OK');
      expect(result.data).toMatchObject({
        frozenGroundAndSnowCoverChecks: 'modeled',
      });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
