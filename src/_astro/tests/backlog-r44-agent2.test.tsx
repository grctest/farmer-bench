/** Round-44 sweep: per-sensor noise/trust readout in the info desk sensors table. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InfoDesk } from '../src/components/game/info-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r44-agent2]]
describe('info desk sensor noise column', () => {
  test('renders the published noise multiplier on the installed sensor row', () => {
    const html = renderToStaticMarkup(
      createElement(InfoDesk, {
        context: {
          session: { day: 3, phase: 'morning', cashCents: 1000 },
          records: [
            {
              kind: 'sensor',
              id: 'S-1',
              fields: { units: 'mm', noiseMultiplier: 0.62 },
            },
          ],
          fields: [],
          alerts: [],
          deadlines: [],
          desks: {
            information: {
              subscriptionIds: [],
              coveredSourceIds: [],
              noiseMultiplier: 1,
              adviceSources: [],
              adviceReads: [],
              pendingAdvice: [],
              enablingTool: 'get_advice',
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
        defaultTab: 'sources',
      }),
    );
    expect(html).toContain('Noise');
    expect(html).toContain('×0.62');
  });
});
