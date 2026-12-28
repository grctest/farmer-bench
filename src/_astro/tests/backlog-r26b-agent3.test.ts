import { describe, expect, test } from 'bun:test';
import { fieldHintFor } from '../src/game/action-fields.ts';
import { buildGameActions } from '../src/game/action-catalog.ts';
import {
  pausedReasonLabel,
  workOrderStatusLabel,
} from '../src/components/game/work-orders-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r26b-agent3]]
describe('plant_field depth bound', () => {
  test('matches the engine (0, 10] inch bound', () => {
    const hint = fieldHintFor('plant_field', 'planterDepthIn');
    expect(hint?.max).toBe(10);
    expect(hint?.min).toBe(0.25);
    expect(hint?.hint).toContain('(0, 10]');
  });
});

describe('machine auction reserve hint', () => {
  test('names the commission, transport and relist fee', () => {
    const hint = fieldHintFor('list_machine_auction', 'reservePriceCents');
    expect(hint?.hint).toContain('3% commission');
    expect(hint?.hint).toContain('$150 transport');
    expect(hint?.hint).toContain('$75');
  });
});

describe('work order status labels', () => {
  test('names engine status words for the player', () => {
    expect(workOrderStatusLabel('active')).toBe('Running');
    expect(workOrderStatusLabel('paused_weather')).toBe('Paused - weather');
    expect(workOrderStatusLabel('queued')).toBe('Queued');
    expect(workOrderStatusLabel('something_else')).toBe('Something else');
  });
});

describe('paused reason labels', () => {
  test('names engine pause codes for the player', () => {
    expect(pausedReasonLabel('weather')).toBe(
      'Paused - weather window closed',
    );
    expect(pausedReasonLabel('fuel')).toBe('Paused - out of fuel');
    expect(pausedReasonLabel('custom_reason')).toBe('Paused - custom reason');
  });
});

describe('acreage report suggestion', () => {
  test('prefills filed acres from the planted fields', () => {
    const context = {
      turnId: 't-1',
      fields: [
        { cropId: 'corn', acres: 80 },
        { cropId: 'soy', acres: 40 },
        { acres: 10 },
      ],
      herds: [],
      alerts: [],
      deadlines: [],
      workers: [],
      records: [],
      workOrders: [],
      machines: [],
      inventory: [],
      crops: [],
      products: [],
      marketPrices: [],
      session: { day: 1, phase: 'morning' },
      tools: [
        {
          name: 'file_acreage_report',
          domain: 'programs',
          action: 'file_acreage_report',
          description: 'File the acreage report.',
          phase: '*',
          readOnly: false,
          acceptsDryRun: true,
          available: true,
          inputSchema: {
            type: 'object',
            properties: {
              crop: { type: 'string' },
              filedAcres: { type: 'number' },
              year: { type: 'integer' },
            },
          },
          inputSchemaGenerated: true,
        },
      ],
    } as never;
    const action = buildGameActions(context).find(
      (entry) => entry.id === 'file-acreage',
    );
    expect(action?.suggestedValues['filedAcres']).toBe(120);
  });
});

describe('certification options', () => {
  test('CDL and the other certification options explain what they gate', () => {
    const options = fieldHintFor('manage_workforce', 'certification')?.options ?? [];
    const cdl = options.find((option) => option.value === 'cdl');
    expect(cdl?.detail).toContain('Commercial driver');
    expect(options.every((option) => (option.detail ?? '').length > 0)).toBe(
      true,
    );
  });
});

describe('irrigation depth bound', () => {
  test('matches the engine (0, 100] mm per-order bound', () => {
    const hint = fieldHintFor('irrigate_field', 'mm');
    expect(hint?.max).toBe(100);
    expect(hint?.min).toBe(1);
    expect(hint?.unit).toBe('mm');
  });
});

describe('machine auction settle action', () => {
  test('is curated so the auction slice can open it', () => {
    const context = {
      turnId: 't-1',
      fields: [],
      herds: [],
      alerts: [],
      deadlines: [],
      workers: [],
      records: [],
      workOrders: [],
      machines: [],
      inventory: [],
      crops: [],
      products: [],
      marketPrices: [],
      session: { day: 1, phase: 'morning' },
      tools: [
        {
          name: 'settle_machine_auction',
          domain: 'machinery',
          action: 'settle_auction',
          description: 'Settle an open auction listing.',
          phase: '*',
          readOnly: false,
          acceptsDryRun: true,
          available: true,
          inputSchema: {
            type: 'object',
            properties: { listingId: { type: 'string' } },
          },
          inputSchemaGenerated: true,
        },
      ],
    } as never;
    const action = buildGameActions(context).find(
      (entry) => entry.toolName === 'settle_machine_auction',
    );
    expect(action?.id).toBe('settle-machine-auction');
  });
});
