/** Round-364c agent-2 sweep: the boundary receipt lists the changed ids with their delta. */
import { describe, expect, test } from 'bun:test';
import { boundaryReceiptLines } from '../src/components/game/day-clock.tsx';

const delta = {
  changed: true,
  cashDeltaCents: 0,
  newMessages: 0,
  alertDelta: 0,
  deadlineDelta: 0,
  dayChanged: false,
  phaseChanged: false,
  newWorkOrderIds: ['WO-1'],
  clearedWorkOrderIds: ['WO-2'],
  newDomains: ['dairy'],
  newOpportunityIds: ['OP-1'],
  clearedOpportunityIds: ['OP-2'],
};

describe('boundary receipt changed ids', () => {
  test('names the changed work orders, domains and opportunities', () => {
    const lines = boundaryReceiptLines(delta as never, undefined);
    expect(lines).toContain('New work orders: WO-1');
    expect(lines).toContain('Cleared work orders: WO-2');
    expect(lines).toContain('New domains: dairy');
    expect(lines).toContain('New opportunities: OP-1');
    expect(lines).toContain('Cleared opportunities: OP-2');
  });
});
