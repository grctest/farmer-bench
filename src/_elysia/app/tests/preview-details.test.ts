import { describe, expect, test } from 'bun:test';
import {
  previewDetails,
  toolPreviewPayload,
} from '../src/sessions/preview-details.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#preview-details]]
describe('previewDetails', () => {
  test('flattens nested objects into dotted keys', () => {
    expect(
      previewDetails({
        settlement: { netCents: 1234, fees: { handlingCents: 50 } },
        ok: true,
      }),
    ).toEqual({
      'settlement.netCents': 1234,
      'settlement.fees.handlingCents': 50,
      ok: true,
    });
  });

  test('keeps strings and booleans and skips nullish values', () => {
    expect(
      previewDetails({
        note: 'hello',
        done: false,
        missing: null,
        absent: undefined,
      }),
    ).toEqual({ note: 'hello', done: false });
  });

  test('summarizes primitive arrays as a count', () => {
    expect(previewDetails({ tags: ['a', 'b', 'c'] })).toEqual({
      'tags.count': 3,
    });
    expect(previewDetails({ empty: [] })).toEqual({ 'empty.count': 0 });
  });

  test('flattens at most the first three object array entries', () => {
    expect(
      previewDetails({
        lots: [
          { id: 'a', qty: 1 },
          { id: 'b', qty: 2 },
          { id: 'c', qty: 3 },
          { id: 'd', qty: 4 },
        ],
      }),
    ).toEqual({
      'lots.0.id': 'a',
      'lots.0.qty': 1,
      'lots.1.id': 'b',
      'lots.1.qty': 2,
      'lots.2.id': 'c',
      'lots.2.qty': 3,
    });
  });

  test('bounds nesting depth to four levels', () => {
    expect(previewDetails({ a: { b: { c: { d: 5 } } } })).toEqual({
      'a.b.c.d': 5,
    });
    expect(
      previewDetails({ a: { b: { c: { d: { e: 5 } } } } }),
    ).toBeUndefined();
  });

  test('caps the number of keys at forty', () => {
    const input = Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [`k${index}`, index]),
    );
    const details = previewDetails(input);
    expect(details).toBeDefined();
    expect(Object.keys(details ?? {})).toHaveLength(40);
    expect(details?.['k39']).toBe(39);
    expect(details?.['k40']).toBeUndefined();
  });

  test('truncates long strings with an ellipsis', () => {
    const details = previewDetails({ note: 'x'.repeat(300) });
    const value = String(details?.['note']);
    expect(value).toHaveLength(201);
    expect(value.startsWith('x'.repeat(200))).toBe(true);
    expect(value.endsWith('…')).toBe(true);
    expect(previewDetails({ note: 'short' })).toEqual({ note: 'short' });
  });

  test('skips seed-like keys at any level', () => {
    expect(
      previewDetails({
        seed: 42,
        seedInfo: { lot: 'A' },
        seeding: { rate: 1 },
        planting: { seedRate: 3, acres: 10 },
        field: { acres: 4 },
      }),
    ).toEqual({ 'planting.acres': 10, 'field.acres': 4 });
  });

  test('skips non-finite numbers', () => {
    expect(
      previewDetails({
        nan: Number.NaN,
        inf: Number.POSITIVE_INFINITY,
        negInf: Number.NEGATIVE_INFINITY,
        finite: 12.5,
      }),
    ).toEqual({ finite: 12.5 });
  });

  test('returns undefined when there is nothing to show', () => {
    expect(previewDetails(undefined)).toBeUndefined();
    expect(previewDetails(null)).toBeUndefined();
    expect(previewDetails({})).toBeUndefined();
    expect(previewDetails({ skipped: null })).toBeUndefined();
    expect(previewDetails('text')).toBeUndefined();
    expect(previewDetails([1, 2])).toBeUndefined();
  });

  test('publishes canonical receipt views for domain previews', () => {
    const details = previewDetails({
      quantitySold: 120,
      priceCentsPerUnit: 45,
      grossCents: 5_400,
      qualityBand: 'A',
      restoredPct: 80,
      kept: true,
      netCents: 5_000,
    });
    expect(details?.['quantity']).toBe(120);
    expect(details?.['price']).toBe(45);
    expect(details?.['gross']).toBe(5_400);
    expect(details?.['band']).toBe('A');
    expect(details?.['restored']).toBe(80);
    expect(details?.['retained']).toBe(true);
    expect(details?.['namedReceipt']).toBe('partial');
    expect(String(details?.['notPublished'])).toContain('before');
  });
});

describe('toolPreviewPayload', () => {
  test('publishes the changed sections, digest and detail lines', () => {
    const preview = toolPreviewPayload(
      {
        stateChanged: true,
        previewChanges: ['fields', 'inventory', 7],
        previewDigest: 'abc123',
      },
      { netCents: 900, 'qualityBand': 'A' },
    );
    expect(preview).toEqual({
      stateChanged: true,
      changedSections: ['fields', 'inventory'],
      previewDigest: 'abc123',
      details: { netCents: 900, qualityBand: 'A' },
    });
  });

  test('keeps only what the payload carries and never invents a default', () => {
    expect(toolPreviewPayload({}, undefined)).toBeUndefined();
    expect(toolPreviewPayload({}, { cashAfterCents: 1200 })).toEqual({
      details: { cashAfterCents: 1200 },
    });
    const unchanged = toolPreviewPayload(
      { stateChanged: false, previewChanges: [] },
      undefined,
    );
    expect(unchanged).toEqual({ stateChanged: false });
    expect(unchanged?.changedSections).toBeUndefined();
  });
});
