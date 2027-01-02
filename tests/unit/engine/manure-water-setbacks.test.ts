/** Manure setbacks and incorporation timing. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  MANURE_SETBACK_M,
  manureIncorporationTiming,
  manureSetbackCheck,
} from '../../../src/farmbench/engine/manure-application.ts';
import { yardRunoffRouting } from '../../../src/farmbench/engine/tile-drainage.ts';
import { fieldWaterSetbackCheck } from '../../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

// @lat: [[unit-engine#Engine unit tests#manure setbacks and incorporation timing]]
describe('manure setbacks and incorporation timing', () => {
  test('setback distances gate the closest-field-in-the-rain offense', () => {
    expect(MANURE_SETBACK_M.waterM).toBe(30);
    const clear = manureSetbackCheck({
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    expect(clear.breach).toBe(false);
    expect(clear.efficacyFactor).toBe(1);
    const breach = manureSetbackCheck({
      distanceToWaterM: 5,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    expect(breach.breach).toBe(true);
    expect(breach.waterOk).toBe(false);
    expect(breach.efficacyFactor).toBeCloseTo(0.5);
    expect(breach.warnings.some((warning) => warning.includes('stream'))).toBe(
      true,
    );
    expect(() => manureSetbackCheck({ distanceToWaterM: -1 })).toThrow(
      RangeError,
    );
  });

  test('surface manure past four days without incorporation is late', () => {
    expect(
      manureIncorporationTiming({
        applicationMethod: 'immediate_incorporation',
      }).onTime,
    ).toBe(true);
    const late = manureIncorporationTiming({
      applicationMethod: 'surface_broadcast',
      hoursToIncorporation: 200,
    });
    expect(late.onTime).toBe(false);
    expect(late.efficacyFactor).toBeCloseTo(0.7);
  });

  test('setback breach stays committable (warning) and is recorded', async () => {
    const run = await createRun({ seed: 'chunk-b-manure-setback' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing starting layer herd');
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: { ...run.state.clock, day: 100, phase: 'morning' as const },
        livestock: run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 10_000 }
            : candidate,
        ),
        fields: [{ ...field, distanceToWaterM: 5 }],
      }),
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    // Free will with fines: the act is allowed, never blocked.
    expect(applied.code).toBe('OK');
    const data = applied.data as {
      efficacyFactor?: number;
      warnings?: readonly string[];
      record?: { setbackBreach?: boolean };
    };
    expect(data.efficacyFactor).toBeLessThan(1);
    expect(
      data.warnings?.some((warning) => warning.includes('setback_breach')),
    ).toBe(true);
    expect(data.record?.setbackBreach).toBe(true);
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'manure_runoff'),
    ).toBe(true);
  });

  test('repeated runoff breaches escalate to neighbour complaint', async () => {
    const run = await createRun({ seed: 'chunk-b-manure-escalation' });
    const herd = run.state.livestock.find(
      (candidate) => candidate.speciesId === 'layer',
    );
    if (herd === undefined) throw new Error('missing starting layer herd');
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const session = createSession({
      ...run,
      state: withManureSpreader({
        ...run.state,
        clock: { ...run.state.clock, day: 100, phase: 'morning' as const },
        livestock: run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? { ...candidate, manureKg: 10_000 }
            : candidate,
        ),
        fields: [{ ...field, distanceToWaterM: 5 }],
      }),
    });
    for (
      let applicationIndex = 0;
      applicationIndex < 4;
      applicationIndex += 1
    ) {
      const applied = await invokeTool(session, 'apply_manure', {
        herd_id: herd.id,
        field_id: field.id,
        manure_kg: 100,
        acres: 5,
        application_method: 'surface_broadcast',
      });
      expect(applied.code).toBe('OK');
    }
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'community_complaint'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#setback and runoff routing for water]]
describe('setback and runoff routing for water', () => {
  test('irrigation inside the wellhead exclusion breaches', () => {
    const breach = fieldWaterSetbackCheck({
      distanceToWellM: 10,
      mm: 20,
    });
    expect(breach.breach).toBe(true);
    expect(breach.efficacyFactor).toBeCloseTo(0.7);
    expect(
      breach.warnings.some((warning) => warning.includes('wellhead')),
    ).toBe(true);
    const clear = fieldWaterSetbackCheck({ mm: 20 });
    expect(clear.breach).toBe(false);
    expect(clear.efficacyFactor).toBe(1);
  });

  test('yard runoff toward the ditch writes the event itself', () => {
    const routed = yardRunoffRouting({
      yardRunoffTowardDitch: true,
      contained: false,
      rainMm: 30,
    });
    expect(routed.routedToDitch).toBe(true);
    expect(routed.contaminationRisk).toBeGreaterThan(0);
    expect(routed.warnings).toHaveLength(1);
    expect(
      yardRunoffRouting({
        yardRunoffTowardDitch: true,
        contained: true,
        rainMm: 30,
      }).routedToDitch,
    ).toBe(false);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MANURE_SETBACK_M).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(fieldWaterSetbackCheck).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(manureIncorporationTiming).not.toBeAny();
expectTypeOf(manureSetbackCheck).not.toBeAny();
expectTypeOf(yardRunoffRouting).not.toBeAny();
