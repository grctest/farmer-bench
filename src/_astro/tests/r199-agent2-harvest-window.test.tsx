/** Round-199 agent-2 sweep: field page renders the harvest window and shatter risk. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  FieldEnvironmentBoard,
  fieldEnvironmentRows,
} from '../src/components/game/field-desk.tsx';

const fieldRow = {
  id: 'F-1',
  harvestWindow: {
    kind: 'date_range',
    startMonth: 9,
    startDay: 15,
    endMonth: 10,
    endDay: 20,
  },
  explain: {
    yieldLimiters: [
      {
        factor: 'shatter-loss',
        magnitudePct: 4.5,
        source: 'crop-completion-harvest.ts#harvestShatterFactor',
      },
    ],
  },
};

describe('field harvest window and shatter risk', () => {
  test('fieldEnvironmentRows reads the published harvest window and shatter limiter', () => {
    const context = {
      fields: [fieldRow],
    } as unknown as TurnContext;
    const [row] = fieldEnvironmentRows(context);
    expect(row?.harvestWindow).toEqual({
      kind: 'date_range',
      startMonth: 9,
      startDay: 15,
      endMonth: 10,
      endDay: 20,
    });
    expect(row?.shatterRiskPct).toBe(4.5);
    expect(row?.shatterRiskBasis).toBe(
      'crop-completion-harvest.ts#harvestShatterFactor',
    );
  });

  test('FieldEnvironmentBoard renders both lines', () => {
    const context = {
      fields: [fieldRow],
      weather: { days: [] },
      workers: [],
    } as unknown as TurnContext;
    const text = renderToStaticMarkup(
      createElement(FieldEnvironmentBoard, { context }),
    );
    expect(text).toContain('Harvest window 9/15 to 10/20');
    expect(text).toContain('Shatter risk 4.5% of yield');
    expect(text).toContain('crop-completion-harvest.ts#harvestShatterFactor');
  });
});
