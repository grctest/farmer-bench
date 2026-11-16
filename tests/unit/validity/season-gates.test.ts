/** Calendar validity gate. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { runDayFromCalendarDate } from '../../../src/farmbench/core/calendar.ts';

// @lat: [[unit-validity#Validity unit tests#calendar validity gate]]
describe('calendar validity gate', () => {
  test('canonical dates resolve to stated run days', () => {
    expect(runDayFromCalendarDate(3, 15)).toBe(15);
    expect(runDayFromCalendarDate(5, 31)).toBe(92);
    expect(runDayFromCalendarDate(6, 15)).toBe(107);
    expect(runDayFromCalendarDate(7, 15)).toBe(137);
    expect(runDayFromCalendarDate(9, 1)).toBe(185);
    expect(runDayFromCalendarDate(12, 1)).toBe(276);
    expect(runDayFromCalendarDate(12, 31)).toBe(306);
    expect(runDayFromCalendarDate(1, 15)).toBe(321);
    expect(runDayFromCalendarDate(1, 30)).toBe(336);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(runDayFromCalendarDate).not.toBeAny();
