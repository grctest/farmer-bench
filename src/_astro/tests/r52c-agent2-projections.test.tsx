/** Round-52c agent-2 sweep: alert remedy text rendered in the journal. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AlertsTab } from '../src/components/game/journal-panel.tsx';

describe('journal alert remedy', () => {
  test('renders the published requires text beside the cause chain', () => {
    const markup = renderToStaticMarkup(
      createElement(AlertsTab, {
        alerts: [
          {
            id: 'ZONE_STRESS_ALERT:F-1:Z-1',
            kind: 'event',
            severity: 'high',
            message: 'Zone Z-1 stressed',
            requires: 'scout_field on the stressed zone',
            causeChain: ['zone Z-1 stress max=80%'],
            data: { zoneId: 'Z-1', fieldId: 'F-1' },
          },
        ],
        records: [],
      }),
    );
    expect(markup).toContain('requires: scout_field on the stressed zone');
    expect(markup).toContain('cause: zone Z-1 stress max=80%');
  });
});
