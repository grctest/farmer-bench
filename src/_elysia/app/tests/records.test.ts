import { describe, expect, test } from 'bun:test';
import type { FarmState } from '../src/benchmark.ts';
import { collectEntityRecords } from '../src/sessions/records.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#records]]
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

  test('keys a nested block by its field so two orchards stay distinct', () => {
    const state = {
      fields: [
        {
          fieldId: 'F-1',
          perennialBlock: { cropId: 'apple', yearsToBearing: 2 },
        },
        {
          fieldId: 'F-2',
          perennialBlock: { cropId: 'apple', yearsToBearing: 4 },
        },
      ],
    } as unknown as FarmState;
    const blocks = collectEntityRecords(state).filter(
      (record) => record.kind === 'perennialBlock',
    );
    expect(blocks.map((record) => record.id)).toEqual(['F-1', 'F-2']);
    expect(blocks[0]?.label).toBe('apple');
  });

  test('keeps the parent kind for generic record containers', () => {
    const state = {
      ecosystemMarkets: {
        records: [
          { id: 'ECO-1', practice: 'cover', status: 'enrolled', acres: 10 },
        ],
      },
    } as unknown as FarmState;
    const record = collectEntityRecords(state).find(
      (entry) => entry.id === 'ECO-1',
    );
    expect(record?.kind).toBe('ecosystemMarket');
  });

  test('projects stable manure and processing kinds from their state path', () => {
    const state = {
      extendedSystems: {
        manureStorage: {
          facilities: [
            { id: 'MF-1', kind: 'pit', capacityKg: 9000, levelKg: 7200 },
          ],
          windrows: [{ id: 'W-1', feedstockKg: 1200, turnCount: 1 }],
          hauls: [{ id: 'HAUL-1', facilityId: 'MF-1', kg: 3000 }],
        },
        valueAdded: {
          lines: [{ id: 'LINE-1', kind: 'cheese' }],
          batches: [{ id: 'VAL-BATCH-1', lineId: 'LINE-1' }],
        },
        compliance: {
          manureApplicationRecords: [{ id: 'APP-1', fieldId: 'F-1' }],
          manureFacilities: [{ instanceId: 'INST-1', facilityId: 'CFO-1' }],
        },
      },
    } as unknown as FarmState;
    const kinds = collectEntityRecords(state).map(
      (record) => `${record.kind}:${record.id}`,
    );
    expect(kinds).toContain('manureFacility:MF-1');
    expect(kinds).toContain('compostWindrow:W-1');
    expect(kinds).toContain('manureHaul:HAUL-1');
    expect(kinds).toContain('processingLine:LINE-1');
    expect(kinds).toContain('processingBatch:VAL-BATCH-1');
    expect(kinds).toContain('manureApplication:APP-1');
    expect(kinds).toContain('manureFacility:INST-1');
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

  test('keeps the persisted carrier field beside each referenced id', () => {
    const state = {
      inventory: [{ id: 'LOT-2', provenanceLotId: 'LOT-1' }],
      workOrders: [{ id: 'WO-1', fieldId: 'F-1', machineId: 'M-1' }],
    } as unknown as FarmState;
    const records = collectEntityRecords(state);
    const lot = records.find((record) => record.id === 'LOT-2');
    expect(lot?.carriers).toEqual([
      { field: 'provenanceLotId', targetId: 'LOT-1' },
    ]);
    const order = records.find((record) => record.id === 'WO-1');
    expect(order?.carriers).toEqual([
      { field: 'fieldId', targetId: 'F-1' },
      { field: 'machineId', targetId: 'M-1' },
    ]);
    expect(order?.links).toEqual(['F-1', 'M-1']);
  });
});
