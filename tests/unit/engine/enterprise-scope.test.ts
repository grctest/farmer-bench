/** Whole-enterprise scope handling from Plan 29 batch 7. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { parseAnimalScope } from '../../../src/farmbench/engine/livestock-cohorts.ts';
import { parseZoneScope } from '../../../src/farmbench/engine/zone-fanout.ts';

// @lat: [[unit-engine#Engine unit tests#enterprise scope handling (Plan 29 batch 7)]]
describe('enterprise scope handling (Plan 29 batch 7)', () => {
  test('scope "all" addresses the whole field or herd', () => {
    const zones = [{ id: 'Z-01' }, { id: 'Z-02' }] as unknown as Parameters<
      typeof parseZoneScope
    >[0];
    expect(parseZoneScope(zones, { scope: 'all' })).toEqual({
      mode: 'whole',
      zoneIds: ['Z-01', 'Z-02'],
    });
    expect(parseZoneScope(zones, {})).toEqual({
      mode: 'whole',
      zoneIds: ['Z-01', 'Z-02'],
    });
    expect(parseZoneScope(zones, { scope: 'all', zoneId: 'Z-01' })).toEqual({
      mode: 'whole',
      zoneIds: ['Z-01', 'Z-02'],
    });
    const herd = { individuals: [] } as unknown as Parameters<
      typeof parseAnimalScope
    >[1];
    expect(parseAnimalScope({ scope: 'all' }, herd)).toEqual({});
    expect(parseAnimalScope({}, herd)).toEqual({});
    expect(parseAnimalScope({ scope: 'all', cohortId: 'C-1' }, herd)).toEqual(
      {},
    );
  });

  test('unknown zone ids still fail closed under any scope', () => {
    const zones = [{ id: 'Z-01' }] as unknown as Parameters<
      typeof parseZoneScope
    >[0];
    const zoned = parseZoneScope(zones, { zones: ['NOPE'] });
    expect(zoned.error?.code).toBe('ZONE_NOT_FOUND');
  });
});

expectTypeOf(parseZoneScope).not.toBeAny();
expectTypeOf(parseAnimalScope).not.toBeAny();
