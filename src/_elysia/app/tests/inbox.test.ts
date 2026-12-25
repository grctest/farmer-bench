import { describe, expect, test } from 'bun:test';
import { inboxEntryForResult } from '../src/sessions/manager.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#inbox]]
describe('inbox entries for turn results', () => {
  test('informational results keep their plain text', () => {
    const entry = inboxEntryForResult({
      name: 'get_field_status',
      code: 'OK',
      ok: true,
      data: { fieldId: 'F-1', soilWaterMm: 18 },
      informational: true,
    });
    expect(entry.text.startsWith('Done:')).toBe(false);
    expect(entry.text).toContain('fieldId');
    expect(entry.ok).toBe(true);
    expect(entry.details).toEqual({ fieldId: 'F-1', soilWaterMm: 18 });
  });

  test('successful write results are named as done', () => {
    const entry = inboxEntryForResult({
      name: 'plant_field',
      code: 'OK',
      ok: true,
      data: { fieldId: 'F-1', crop: 'corn' },
      informational: false,
    });
    expect(entry.text).toBe('Done: fieldId: F-1\ncrop: corn');
    expect(entry.ok).toBe(true);
  });

  test('refused write results are named as refused and keep the code', () => {
    const entry = inboxEntryForResult({
      name: 'sell_product',
      code: 'WITHDRAWAL_ACTIVE',
      ok: false,
      data: { lotId: 'LOT-1', daysRemaining: 5 },
      informational: false,
    });
    expect(entry.text).toBe('Refused: lotId: LOT-1\ndaysRemaining: 5');
    expect(entry.code).toBe('WITHDRAWAL_ACTIVE');
    expect(entry.ok).toBe(false);
    expect(entry.details).toEqual({ lotId: 'LOT-1', daysRemaining: 5 });
  });

  test('copies the envelope state hash, NAV and typed entity refs', () => {
    const entry = inboxEntryForResult({
      name: 'sell_spot',
      code: 'OK',
      ok: true,
      data: {
        stateHash: 'hash-after',
        navCents: 1_250_000,
        data: { lotId: 'LOT-1', netCents: 12_345 },
      },
      informational: false,
      records: [
        { kind: 'lot', id: 'LOT-1' },
        { kind: 'herd', id: 'HERD-1' },
      ],
    });
    expect(entry.stateHash).toBe('hash-after');
    expect(entry.navCents).toBe(1_250_000);
    expect(entry.entityRefs).toEqual([{ kind: 'lot', id: 'LOT-1' }]);
  });

  test('claims no entity refs when no record index is supplied', () => {
    const entry = inboxEntryForResult({
      name: 'get_field_status',
      code: 'OK',
      ok: true,
      data: { fieldId: 'F-1' },
      informational: true,
    });
    expect(entry.entityRefs).toBeUndefined();
    expect(entry.stateHash).toBeUndefined();
  });

  test('raw payload and details are bounded', () => {
    const entry = inboxEntryForResult({
      name: 'harvest_field',
      code: 'OK',
      ok: true,
      data: { nested: { deep: true }, note: 'x'.repeat(20_000) },
      informational: false,
    });
    expect((entry.raw ?? '').length).toBeLessThanOrEqual(8_000);
    expect(typeof entry.details?.['note']).toBe('string');
    expect(String(entry.details?.['note']).length).toBeLessThanOrEqual(201);
  });

  test('keeps receipt-shaped nested keys when a result overflows the cap', () => {
    const forecasts = Array.from({ length: 7 }, (_, index) => ({
      day: index + 1,
      precipMm: index + 1,
      tMinC: 2,
      windMs: 3,
      noise: `row-${index}`,
    }));
    const entry = inboxEntryForResult({
      name: 'get_weather_forecast',
      code: 'OK',
      ok: true,
      data: { requestedDays: 7, issuedDay: 120, forecasts },
      informational: true,
    });
    expect(entry.details?.['forecasts.0.precipMm']).toBe(1);
    expect(entry.details?.['forecasts.0.tMinC']).toBe(2);
    expect(entry.details?.['requestedDays']).toBe(7);
    expect(Object.keys(entry.details ?? {}).length).toBeLessThanOrEqual(48);
  });
});
