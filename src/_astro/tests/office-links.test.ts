import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import { recordMentions, relatedRecords } from '../src/game/office-links.ts';

const records: EntityRecordView[] = [
  {
    kind: 'contract',
    id: 'C-001',
    label: 'Grain contract',
    fields: { buyerId: 'B-001', bushels: 1000 },
  },
  { kind: 'buyer', id: 'B-001', label: 'Elevator' },
  { kind: 'machine', id: 'M-001', label: 'Tractor' },
  { kind: 'loan', id: 'L-001', fields: { collateralId: 'M-001' } },
];

describe('office links', () => {
  test('finds records referenced by the selection', () => {
    const selected = records[0];
    expect(selected).toBeDefined();
    if (selected === undefined) return;
    expect(relatedRecords(records, selected).map((entry) => entry.id)).toEqual([
      'B-001',
    ]);
  });

  test('finds records whose fields reference the selection id', () => {
    const machine = records.find((entry) => entry.id === 'M-001');
    expect(machine).toBeDefined();
    if (machine === undefined) return;
    expect(relatedRecords(records, machine).map((entry) => entry.id)).toEqual([
      'L-001',
    ]);
  });

  test('filters mentions by record id', () => {
    const contract = records[0];
    expect(contract).toBeDefined();
    if (contract === undefined) return;
    const mentions = recordMentions(contract, [
      { source: 'Inbox', text: 'settle_elevator C-001 delivered' },
      { source: 'Alert', text: 'machine needs service' },
      { source: 'Deadline', text: 'contract c-001 expires' },
    ]);
    expect(mentions.length).toBe(2);
    expect(mentions[0]?.source).toBe('Inbox');
  });
});
