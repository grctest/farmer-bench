/** Wave 5: booking spray label checks read the field microclimate authority. */
import { describe, expect, test } from 'bun:test';
import { sprayDecisionWeather } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { applySprayLabelChecks } from '../../../src/farmbench/tools/work-order-label-checks.ts';

// @lat: [[unit-tools#Tool unit tests#§E blocking partition]]

const HERBICIDE_MAX_TEMPERATURE_F = 90;

describe('booking spray label weather authority', () => {
  test('the temperature cut follows the field microclimate', async () => {
    const run = await createRun({ seed: 'w5-label-weather' });
    const base = run.state;
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const neutral = {
      ...field,
      microclimate: {
        relativeElevationM: 0,
        frostPocketOffsetC: 0,
        drydownRatePctPerDay: 0,
        hailRiskMultiplier: 1,
      },
    };
    const pocketed = {
      ...field,
      microclimate: {
        relativeElevationM: -50,
        frostPocketOffsetC: -3,
        drydownRatePctPerDay: 0,
        hailRiskMultiplier: 1,
      },
    };
    let day = 0;
    for (let candidate = 1; candidate <= 365; candidate += 1) {
      const neutralF =
        (sprayDecisionWeather(neutral, run.seed, candidate).tMaxC * 9) / 5 + 32;
      const pocketedF =
        (sprayDecisionWeather(pocketed, run.seed, candidate).tMaxC * 9) / 5 +
        32;
      if (
        neutralF > HERBICIDE_MAX_TEMPERATURE_F &&
        pocketedF <= HERBICIDE_MAX_TEMPERATURE_F
      ) {
        day = candidate;
        break;
      }
    }
    expect(day).toBeGreaterThan(0);
    const state = {
      ...base,
      clock: { ...base.clock, day },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id ? pocketed : candidate,
      ),
    } as FarmState;
    const check = (target: typeof field) =>
      applySprayLabelChecks({
        state,
        field: target,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2.5,
        seed: run.seed,
        operatorId: '',
      });
    expect(
      check(neutral).warnings.some((warning) =>
        warning.startsWith('temperature_outside_label'),
      ),
    ).toBe(true);
    expect(
      check(pocketed).warnings.some((warning) =>
        warning.startsWith('temperature_outside_label'),
      ),
    ).toBe(false);
  });
});
