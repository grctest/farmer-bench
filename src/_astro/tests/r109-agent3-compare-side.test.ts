/** Round 109: compare side cards show run seed and day count. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SideCard } from '../src/islands/CompareScreen.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r109-agent3-compare-side]]
describe('compare side card', () => {
  test('shows seed and simulated day count', () => {
    const html = renderToStaticMarkup(
      createElement(SideCard, {
        label: 'Left',
        header: {
          runRef: 'run-1',
          runId: 'run-1',
          provider: 'human',
          modelKey: 'manual',
          autonomy: 'human',
          truncated: false,
          seed: 'seed-abc',
          days: 42,
        },
        point: undefined,
        side: 'left',
      }),
    );
    expect(html).toContain('Seed');
    expect(html).toContain('seed-abc');
    expect(html).toContain('Days');
    expect(html).toContain('42');
  });
});
