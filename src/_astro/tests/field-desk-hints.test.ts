import { describe, expect, test } from 'bun:test';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';
import { agronomyHints } from '../src/components/game/field-desk.tsx';

const context = { fields: [] } as unknown as TurnContext;

function field(
  fields: Record<string, string | number | boolean>,
): EntityRecordView {
  return { kind: 'field', id: 'F-001', fields };
}

describe('field desk agronomy hints', () => {
  test('explains why a field is blocked', () => {
    const hints = agronomyHints(
      field({ trafficable: false, trafficabilityReason: 'soil saturated' }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Trafficability',
      value: 'soil saturated',
      tone: 'danger',
    });
  });

  test('falls back when no trafficability reason is published', () => {
    const hints = agronomyHints(field({ trafficable: false }), context, []);
    expect(hints).toContainEqual({
      label: 'Trafficability',
      value: 'blocked until dry',
      tone: 'danger',
    });
  });

  test('does not flag trafficability when the field is passable', () => {
    const hints = agronomyHints(field({ trafficable: true }), context, []);
    expect(hints.some((hint) => hint.label === 'Trafficability')).toBe(false);
  });

  test('groups rain and ponding with millimetre units', () => {
    const hints = agronomyHints(
      field({ rainMmLast24h: 12.5, rainMmLast48h: 20, pondedMm: 3 }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Weather exposure · Rain 24h',
      value: '12.5 mm',
    });
    expect(hints).toContainEqual({
      label: 'Weather exposure · Rain 48h',
      value: '20 mm',
    });
    expect(hints).toContainEqual({
      label: 'Weather exposure · Ponding',
      value: '3 mm',
    });
  });

  test('shows season progress as a percent and stand GDD against target', () => {
    const hints = agronomyHints(
      field({ gddFraction: 0.42, standGddAccrued: 504, gddTarget: 1200 }),
      context,
      [],
    );
    expect(hints).toContainEqual({
      label: 'Growth · Season progress',
      value: '42%',
    });
    expect(hints).toContainEqual({
      label: 'Growth · GDD',
      value: '504/1200 GDD',
    });
  });

  test('reads live metrics and caps the hint list', () => {
    const live = [
      { label: 'trafficable', value: false },
      { label: 'trafficabilityReason', value: 'frozen ground' },
      { label: 'rainMmLast24h', value: 4 },
      { label: 'gddFraction', value: 0.1 },
      { label: 'stage', value: 'growing' },
      { label: 'moisturePct', value: 22 },
      { label: 'nitrateKgHa', value: 8 },
      { label: 'pestPressure', value: 2 },
      { label: 'weedPressure', value: 3 },
      { label: 'soilWaterMm', value: 90 },
      { label: 'phosphorusKgHa', value: 12 },
    ];
    const hints = agronomyHints(field({}), context, live);
    expect(hints[0]).toEqual({
      label: 'Trafficability',
      value: 'frozen ground',
      tone: 'danger',
    });
    expect(hints.length).toBeLessThanOrEqual(10);
  });

  test('returns no hints without a field record', () => {
    expect(agronomyHints(undefined, context, [])).toEqual([]);
    expect(agronomyHints(field({}), context, [])).toEqual([]);
    expect(agronomyHints({ kind: 'herd', id: 'H-001' }, context, [])).toEqual(
      [],
    );
  });
});
