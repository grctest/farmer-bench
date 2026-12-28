/** Round-362g agent-2 sweep: the disaster acre cap follows the event's aid kind. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DisasterBoard } from '../src/components/game/disaster-desk.tsx';

const view = {
  events: [
    {
      eventId: 'drought',
      name: 'Drought',
      severity: 'high',
      startDay: 1,
      daysActive: 3,
      daysRemaining: 5,
      affectedSystems: ['agronomy'],
      contributingHazards: ['drought'],
      filed: true,
      acres: 10,
      documents: ['feed_inventory', 'loss_evidence'],
      missingDocuments: [],
      claimed: false,
    },
  ],
  aid: [
    {
      kind: 'feed',
      poolRemainingCents: 3_000_000,
      maxAcres: 150,
      requiredDocuments: ['feed_inventory'],
      filedEvents: 1,
      enablingTool: 'file_disaster_aid_documents',
    },
    {
      kind: 'pasture',
      poolRemainingCents: 1_000_000,
      maxAcres: 40,
      requiredDocuments: ['pasture_records'],
      filedEvents: 0,
      enablingTool: 'file_disaster_aid_documents',
    },
  ],
  response: {
    advisory: true,
    gradePublished: true,
    containmentRatePct: 50,
    incidents: [],
    enablingTool: 'respond_to_incident',
  },
  unpublished: [],
  enablingTool: 'get_disaster_aid_status',
};

describe('disaster acre cap by aid kind', () => {
  test('picks the aid kind matching the filed documents and shows a bounded acre input', () => {
    const html = renderToStaticMarkup(
      createElement(DisasterBoard, { view: view as never }),
    );
    expect(html).toContain('/ cap <span class="tabular-nums">150</span> ac');
    expect(html).toContain('Planned filed acres');
  });
});
