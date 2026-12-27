/** Round-225 agent-2 sweep: crop share renders as a percent and the landlord resolves by name. */
import { describe, expect, test } from 'bun:test';
import {
  leaseLandlordLabel,
  leasePlan,
} from '../src/game/lease-plan.ts';

describe('lease crop share and landlord label', () => {
  test('formats a fractional crop share as a percent', () => {
    const plan = leasePlan({
      lease: {
        id: 'L-1',
        kind: 'lease',
        fields: { cropSharePct: 0.25 },
      },
    });
    const share = plan.lines.find((line) => line.label === 'Crop share');
    expect(share?.value).toBe('25%');
  });

  test('keeps a whole-number share readable as a percent', () => {
    const plan = leasePlan({
      lease: {
        id: 'L-2',
        kind: 'lease',
        fields: { cropSharePct: 40 },
      },
    });
    const share = plan.lines.find((line) => line.label === 'Crop share');
    expect(share?.value).toBe('40%');
  });

  test('resolves the landlord name from the neighbour projection', () => {
    const label = leaseLandlordLabel(
      {
        id: 'L-1',
        kind: 'lease',
        fields: { landlordId: 'N-1' },
      },
      [{ id: 'N-1', name: 'Old MacDonald' }],
      [],
    );
    expect(label).toBe('Old MacDonald');
  });

  test('falls back to the record label, then the id', () => {
    const recordLabel = leaseLandlordLabel(
      { id: 'L-1', kind: 'lease', fields: { landlordId: 'L-9' } },
      [],
      [{ id: 'L-9', kind: 'lease', label: 'Hill farm' } as never],
    );
    expect(recordLabel).toBe('Hill farm');
    const rawId = leaseLandlordLabel(
      { id: 'L-1', kind: 'lease', fields: { landlordId: 'L-9' } },
      [],
      [],
    );
    expect(rawId).toBe('L-9');
  });
});
