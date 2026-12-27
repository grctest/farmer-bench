/** Round-202 agent-2 sweep: herbicide carryover last-spray note and meter. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import type { TurnContext } from '../src/api/types.ts';
import { fieldRisk } from '../src/game/crop-plan.ts';
import { FieldEnvironmentBoard } from '../src/components/game/field-desk.tsx';

const catalog = await loadCatalogBundle();

describe('herbicide carryover last spray', () => {
  test('observation publishes the last spray day and days since', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no starting field');
    const year = base.clock.yearIndex;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 40 },
      fields: [
        {
          ...field,
          herbicideCarryover: 0.5,
          plantBackAppliedDay: 10,
          plantBackAppliedYear: year,
        },
        ...base.fields.slice(1),
      ],
    };
    const row = buildObservation(state).fields.find(
      (entry) => entry.id === field.id,
    );
    expect(row?.herbicideLastSprayDay).toBe(10);
    expect(row?.herbicideLastSprayYear).toBe(year);
    expect(row?.herbicideDaysSinceSpray).toBe(30);
  });

  test('fieldRisk notes the last spray in the carryover chip detail', () => {
    const chips = fieldRisk({
      id: 'F-1',
      herbicideCarryover: 0.5,
      herbicideCarryoverBand: 'caution',
      herbicideDaysToSafe: 12,
      herbicidePlantBackDays: 14,
      herbicideLastSprayDay: 10,
      herbicideDaysSinceSpray: 30,
    });
    const chip = chips.find((entry) => entry.id === 'herbicide-carryover');
    expect(chip?.detail).toContain('last spray day 10 (30d ago)');
  });

  test('FieldEnvironmentBoard renders the carryover meter and last-spray note', () => {
    const context = {
      fields: [
        {
          id: 'F-1',
          herbicideCarryover: 0.5,
          herbicideCarryoverBand: 'caution',
          herbicideDaysToSafe: 12,
          herbicideLastSprayDay: 10,
          herbicideDaysSinceSpray: 30,
        },
      ],
      weather: { days: [] },
      workers: [],
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, { context }),
    );
    expect(text).toContain('Herbicide carryover');
    expect(text).toContain('value="50"');
    expect(text).toContain('Carryover caution');
    expect(text).toContain('safe for a following crop in 12 day(s)');
    expect(text).toContain('last spray day 10 (30 day(s) ago)');
  });
});
