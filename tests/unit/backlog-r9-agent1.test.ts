/** Round-9 observation: perennial block bearing gate, chill meter and NAV. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { projectEnvironmentalDerived } from '../../src/farmbench/engine/observe-views.ts';
import {
  PERENNIAL_PROFILES,
  perennialBlockView,
} from '../../src/farmbench/engine/perennial-blocks.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r9-agent1]]
const base = await createRun({ seed: 'r9-agent1' });

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function blockState(
  overrides: Partial<
    NonNullable<FarmState['fields'][number]['perennialBlock']>
  >,
  clock: Partial<FarmState['clock']> = {},
): FarmState {
  const field = firstField(base.state);
  return {
    ...base.state,
    clock: { ...base.state.clock, yearIndex: 0, day: 200, ...clock },
    fields: [
      {
        ...field,
        perennialBlock: {
          cropId: 'strawberry',
          trainingSystem: 'open_center',
          establishedYearIndex: 0,
          establishedDay: 1,
          yieldHistory: [],
          ...overrides,
        },
      },
      ...base.state.fields.slice(1),
    ],
  };
}

describe('round-9 perennial block view', () => {
  test('publishes net book value from the establishment cost structure', () => {
    const state = blockState({});
    const field = firstField(state);
    const view = perennialBlockView(state, field);
    expect(view).toBeDefined();
    expect(view?.netBookValueCents).toBe(
      Math.max(
        1,
        Math.round(
          field.acres *
            PERENNIAL_PROFILES.strawberry.establishmentCostCentsPerAcre,
        ),
      ),
    );
  });

  test('the bearing flag mirrors the harvest gate on establishment day', () => {
    const state = blockState({ establishedDay: 1 }, { day: 1 });
    const view = perennialBlockView(state, firstField(state));
    expect(view?.yearsToBearing).toBe(0);
    expect(view?.bearing).toBe(false);
  });

  test('a block past establishment day reports bearing', () => {
    const state = blockState({ establishedDay: 1 }, { day: 200 });
    const view = perennialBlockView(state, firstField(state));
    expect(view?.bearing).toBe(true);
  });

  test('accumulates dormant-season chill hours against the published requirement', () => {
    const state = blockState(
      { establishedDay: 1, establishedYearIndex: 0 },
      { yearIndex: 1, day: 30 },
    );
    const view = perennialBlockView(state, firstField(state));
    expect(view?.chillRequiredHours).toBe(
      PERENNIAL_PROFILES.strawberry.chillHours,
    );
    expect(view?.chillAccumulatedHours).toBeGreaterThan(0);
  });
});

describe('round-9 vernalization crop scope', () => {
  const weather = {
    windMs: 1,
    windDirectionDeg: 0,
    tMaxC: 20,
    tMinC: 10,
    precipMm: 0,
  };

  test('non-wheat stands get no winter-wheat vernalization readout', () => {
    const state = {
      ...base.state,
      fields: [{ ...firstField(base.state), cropStand: { cropId: 'barley' } }],
    } as unknown as FarmState;
    const derived = projectEnvironmentalDerived(state, weather);
    expect(derived.vernalization).toEqual([]);
  });

  test('a winter-wheat stand still gets its chill readout', () => {
    const state = {
      ...base.state,
      fields: [
        {
          ...firstField(base.state),
          cropStand: { cropId: 'winter_wheat', vernalizationHours: 100 },
        },
      ],
    } as unknown as FarmState;
    const derived = projectEnvironmentalDerived(state, weather);
    expect(derived.vernalization).toHaveLength(1);
    expect(derived.vernalization[0]?.hours).toBe(100);
  });
});
