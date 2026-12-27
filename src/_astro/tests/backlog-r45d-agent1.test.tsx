/** Round-45d: disaster event card renders the contributing hazards. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DisasterEventCard } from '../src/components/game/disaster-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r45d-agent1]]
describe('disaster event card hazards', () => {
  test('lists the contributing hazards and campaign name', () => {
    const markup = renderToStaticMarkup(
      createElement(DisasterEventCard, {
        maxAcres: 200,
        event: {
          eventId: 'derecho',
          name: 'Derecho',
          severity: 'high',
          startDay: 10,
          daysActive: 2,
          daysRemaining: 3,
          affectedSystems: ['agronomy'],
          contributingHazards: ['derecho', 'power_outage', 'flood'],
          campaignName: 'Derecho, outage and market spike',
          compoundFactor: 1.4,
          campaignId: 'derecho_recovery',
          filed: false,
          missingDocuments: [],
          claimed: false,
        },
      }),
    );
    expect(markup).toContain('Contributing hazards:');
    expect(markup).toContain('Derecho');
    expect(markup).toContain('Power Outage');
    expect(markup).toContain('Flood');
    expect(markup).toContain('Derecho, outage and market spike');
  });
});
