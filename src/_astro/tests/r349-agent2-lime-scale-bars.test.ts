/** Round-349 agent-2 sweep: the lime card draws a ceiling-versus-target pH scale. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  LimeCard,
  limeScaleBars,
  type LimeFieldRow,
} from '../src/components/game/lime-card.tsx';

const row: LimeFieldRow = {
  fieldId: 'F-1',
  acres: 10,
  ph: 5.8,
  targetPh: 6.5,
  bandMin: 6.2,
  bandMax: 7,
  status: 'acidic',
  tonsPerAcre: 2,
  totalTons: 20,
  stale: false,
};

function context(): TurnContext {
  return {
    fields: [
      {
        fieldId: 'F-1',
        acres: 10,
        limeAdvice: {
          ph: 5.8,
          targetPh: 6.5,
          optimalBand: { min: 6.2, max: 7 },
          status: 'acidic',
          tonsPerAcre: 2,
          totalTons: 20,
        },
      },
    ],
    machines: [],
    inventory: [],
    records: [],
  } as unknown as TurnContext;
}

describe('lime ceiling-versus-target scale', () => {
  test('places the current pH, target and ceiling on one 0-100 scale', () => {
    expect(limeScaleBars(row)).toEqual([
      { label: 'pH now', value: 5.8, pct: 41 },
      { label: 'Target', value: 6.5, pct: 46 },
      { label: 'Ceiling', value: 7, pct: 50 },
    ]);
  });

  test('renders the three-bar scale beside the pH gauge', () => {
    const html = renderToStaticMarkup(
      createElement(LimeCard, {
        context: context(),
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain(
      'pH 5.8 against the target 6.5 and ceiling 7',
    );
    expect(html).toContain('Ceiling');
  });
});
