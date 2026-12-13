import { describe, expect, test } from 'bun:test';
import type { FarmState } from '../src/benchmark.ts';
import { collectEntityRecords } from '../src/sessions/records.ts';

describe('farm entity records', () => {
  test('collects ids from nested state collections', () => {
    const state = {
      livestock: [{ id: 'H-001', speciesId: 'layer' }],
      machinery: { machines: [{ machineId: 'M-001', condition: 60 }] },
      contracts: [{ id: 'C-001', name: 'Lease' }],
      leases: { agreements: [{ id: 'L-001' }] },
      inventory: [{ id: 'LOT-001', productId: 'corn', quantity: 10 }],
    } as unknown as FarmState;
    const ids = collectEntityRecords(state).map(
      (record) => `${record.kind}:${record.id}`,
    );
    expect(ids).toContain('herd:H-001');
    expect(ids).toContain('machine:M-001');
    expect(ids).toContain('contract:C-001');
    expect(ids).toContain('agreement:L-001');
    expect(ids).toContain('lot:LOT-001');
  });

  test('records link to ids they reference, bounded and deduped', () => {
    const state = {
      workOrders: [
        {
          id: 'WO-1',
          fieldId: 'F-1',
          machineId: 'M-1',
          operatorIds: ['W-1', 'W-1', 'W-2'],
        },
      ],
    } as unknown as FarmState;
    const order = collectEntityRecords(state).find(
      (record) => record.id === 'WO-1',
    );
    expect(order?.links).toEqual(['F-1', 'M-1', 'W-1', 'W-2']);
  });
});
