/** Round-52: manure desk sums stored volume only within matching units. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ManureDesk } from '../src/components/game/manure-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r52-agent1]]
describe('manure desk stored volume units', () => {
  test('keeps litres and tonnes apart instead of adding unlike units', () => {
    const markup = renderToStaticMarkup(
      createElement(ManureDesk, {
        context: {
          ...harnessContext(),
          records: [
            { kind: 'lagoon', id: 'L-1', fields: { volume: 120, unit: 'L' } },
            { kind: 'stockpile', id: 'S-1', fields: { volume: 5, unit: 't' } },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Stored volume:');
    expect(markup).toContain('120 L');
    expect(markup).toContain('5 t');
    expect(markup).toContain(' + ');
  });

  test('adds volumes that share the same unit', () => {
    const markup = renderToStaticMarkup(
      createElement(ManureDesk, {
        context: {
          ...harnessContext(),
          records: [
            { kind: 'lagoon', id: 'L-1', fields: { volume: 120, unit: 'L' } },
            { kind: 'pit', id: 'P-1', fields: { volume: 30, unit: 'L' } },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Stored volume: 150 L');
  });
});
