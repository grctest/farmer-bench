/** Round-46: wildlife controls count per field rather than farm-wide. */
import { describe, expect, test } from 'bun:test';
import { wildlifeControls } from '../src/game/pest-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r46-agent1]]
describe('wildlife control per-field caps', () => {
  test('counts installed controls per field from the field observation', () => {
    const fields = [
      {
        fieldId: 'F-1',
        wildlifeObservation: {
          controls: [
            { id: 'WC-1', name: 'Fence', efficacy: 0.7, daysRemaining: 8 },
          ],
        },
      },
      {
        fieldId: 'F-2',
        wildlifeObservation: {
          controls: [
            { id: 'WC-2', name: 'Net', efficacy: 0.9, daysRemaining: 4 },
            { id: 'WC-3', name: 'Scare', efficacy: 0.4, daysRemaining: 2 },
          ],
        },
      },
    ];
    const summary = wildlifeControls(
      [
        {
          kind: 'wildlife',
          id: 'CAP-1',
          fields: { maxControls: 4 },
        },
      ],
      fields,
    );
    expect(summary.byField).toEqual([
      { fieldId: 'F-1', used: 1, cap: 4, text: '1 of 4' },
      { fieldId: 'F-2', used: 2, cap: 4, text: '2 of 4' },
    ]);
    expect(summary.used).toBe(3);
    expect(summary.rows.map((row) => row.fieldId)).toEqual([
      'F-1',
      'F-2',
      'F-2',
    ]);
  });

  test('keeps the total count when no fieldId is published', () => {
    const summary = wildlifeControls([
      {
        kind: 'wildlifeControl',
        id: 'W-1',
        fields: { controlId: 'fence' },
      },
    ]);
    expect(summary.byField).toEqual([]);
    expect(summary.text).toBe('1');
  });
});
