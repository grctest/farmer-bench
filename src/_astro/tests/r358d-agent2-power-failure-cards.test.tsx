/** Round-358d agent-2 sweep: the power panel shows fuel-exhaustion and generator-failure cards. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PowerPanel } from '../src/components/game/power-panel.tsx';

describe('power failure cards', () => {
  test('renders fuel exhaustion and generator failure with next actions', () => {
    const html = renderToStaticMarkup(
      createElement(PowerPanel, {
        machines: [
          {
            id: 'GEN-1',
            kind: 'generator',
            fields: {
              name: 'Standby generator',
              status: 'failed',
              fuelL: 0,
              kw: 45,
            },
          },
        ],
        records: [],
      }),
    );
    expect(html).toContain('Fuel exhaustion');
    expect(html).toContain('Standby generator reported 0 L of fuel on hand');
    expect(html).toContain('Generator failure');
    expect(html).toContain('Standby generator: failed');
    expect(html).toContain('repair or replace the failed unit');
  });
});
