import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  WinterWheatCard,
  winterWheatRows,
} from '../src/components/game/winter-wheat-card.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#winter-wheat-card]]
function contextWith(
  fields: readonly unknown[],
  crops: readonly unknown[] = [],
): TurnContext {
  return { fields, crops } as unknown as TurnContext;
}

function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

describe('winterWheatRows', () => {
  test('keeps only winter wheat and reads the published vernalization readout', () => {
    const rows = winterWheatRows(
      [
        {
          id: 'F-1',
          crop: { id: 'winter_wheat', stage: 'vernalizing' },
          vernalizationFraction: 0.625,
          photoperiodFactor: 0.8,
          dayLengthHours: 9.6,
          vernalization: {
            hours: 500,
            requiredHours: 800,
            shortfallHours: 300,
            basis: 'persisted chilling hours short of the winter-wheat requirement',
            enablingTool: 'get_field_status',
          },
        },
        { id: 'F-2', crop: { id: 'corn', stage: 'growing' } },
      ],
      [],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.fieldId).toBe('F-1');
    expect(rows[0]?.chillingPct).toBe(62.5);
    expect(rows[0]?.requiredHours).toBe(800);
    expect(rows[0]?.shortfallHours).toBe(300);
    expect(rows[0]?.photoperiodFactor).toBe(0.8);
    expect(rows[0]?.harvestWindow).toBeUndefined();
  });

  test('fills the harvest window from the crop catalog when the field omits it', () => {
    const rows = winterWheatRows(
      [{ id: 'F-1', crop: { id: 'winter_wheat' } }],
      [
        {
          cropId: 'winter_wheat',
          harvestWindow: {
            kind: 'date_range',
            window: {
              start: { month: 7, day: 5 },
              end: { month: 7, day: 20 },
            },
            year_offset: 1,
          },
        },
      ],
    );
    expect(rows[0]?.harvestWindow).toBe('Jul 5 - Jul 20');
    expect(rows[0]?.harvestYearOffset).toBe(1);
    expect(rows[0]?.harvestSource).toBe('catalog');
  });
});

describe('WinterWheatCard', () => {
  test('renders the meter, the requirement basis and honest not-published rows', () => {
    const text = textOf(
      createElement(WinterWheatCard, {
        context: contextWith([
          {
            id: 'F-1',
            crop: { id: 'winter_wheat', stage: 'vernalizing' },
            vernalizationFraction: 0.5,
            vernalization: {
              hours: 400,
              requiredHours: 800,
              shortfallHours: 400,
              basis: 'persisted chilling hours short of the winter-wheat requirement',
              enablingTool: 'get_field_status',
            },
          },
        ]),
      }),
    );
    expect(text).toContain('Winter wheat commitment');
    expect(text).toContain('Vernalization chilling');
    expect(text).toContain('400 of 800 h chilling');
    expect(text).toContain('400 h short');
    expect(text).toContain(
      'persisted chilling hours short of the winter-wheat requirement',
    );
    expect(text).toContain('next step Check field status');
    expect(text).toContain('Photoperiod');
    expect(text).toContain('not published');
    expect(text).toContain('Horizon notice');
  });

  test('shows the published frost hardiness with a not-published fallback', () => {
    const rows = winterWheatRows(
      [
        {
          id: 'F-1',
          crop: { id: 'winter_wheat' },
          frostHardinessC: -18,
        },
      ],
      [],
    );
    expect(rows[0]?.frostHardinessC).toBe(-18);
    const text = textOf(
      createElement(WinterWheatCard, {
        context: contextWith([
          { id: 'F-1', crop: { id: 'winter_wheat' }, frostHardinessC: -18 },
        ]),
      }),
    );
    expect(text).toContain('Frost hardiness');
    expect(text).toContain('-18');
  });

  test('renders nothing when no winter wheat stands', () => {
    expect(
      textOf(
        createElement(WinterWheatCard, {
          context: contextWith([{ id: 'F-1', crop: { id: 'corn' } }]),
        }),
      ),
    ).toBe('');
  });
});
