/** Multi-year certification reachability uses the run horizon, not a fixed 365 days. */
import { describe, expect, test } from 'bun:test';
import {
  type CertificationDefinition,
  certificationRemainingRunDays,
  certificationUnreachableThisRun,
} from '../../../src/farmbench/engine/certifications.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';

function definitionWithTransition(
  transitionYears: number,
): CertificationDefinition {
  return {
    id: `prog_${transitionYears}y`,
    name: `Program ${transitionYears}y`,
    category: 'organic',
    transition_years: transitionYears,
    audit_probability_pct: 10,
    premium_pct: 10,
    fee_cents_per_acre: 100,
    annual_record_requirement: 1,
    crop_ids: ['*'],
    description: 'test program',
  };
}

const clockAtDay100 = clockAtTick((100 - 1) * 4);
const clockAtDay1 = clockAtTick(0);

describe('certification run horizon reachability', () => {
  test('one-year transition is unreachable in a 365-day run', () => {
    const definition = definitionWithTransition(1);
    expect(certificationUnreachableThisRun(definition, clockAtDay100)).toBe(
      true,
    );
    expect(
      certificationUnreachableThisRun(definition, clockAtDay100, {
        horizonEndAbsoluteDay: 365,
      }),
    ).toBe(true);
  });

  test('one-year transition is reachable in a 730-day run', () => {
    const definition = definitionWithTransition(1);
    expect(
      certificationUnreachableThisRun(definition, clockAtDay100, {
        horizonEndAbsoluteDay: 730,
      }),
    ).toBe(false);
    expect(
      certificationUnreachableThisRun(definition, clockAtDay100, {
        runHorizonDays: 730,
      }),
    ).toBe(false);
  });

  test('three-year transition needs a three-year horizon', () => {
    const definition = definitionWithTransition(3);
    expect(
      certificationUnreachableThisRun(definition, clockAtDay1, {
        horizonEndAbsoluteDay: 730,
      }),
    ).toBe(true);
    expect(
      certificationUnreachableThisRun(definition, clockAtDay1, {
        horizonEndAbsoluteDay: 1095,
      }),
    ).toBe(false);
  });

  test('remaining run days track the absolute horizon', () => {
    expect(
      certificationRemainingRunDays(clockAtDay100, {
        horizonEndAbsoluteDay: 730,
      }),
    ).toBe(631);
  });
});
