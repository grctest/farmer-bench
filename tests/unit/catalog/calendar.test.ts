/** Calendar catalog. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  loadCalendarCatalog,
  parseCalendarCatalog,
} from '../../../src/farmbench/catalog/calendar.ts';
import { runDayFromCalendarDate } from '../../../src/farmbench/core/calendar.ts';

const calendarCatalogInput = await loadCalendarCatalog();

// @lat: [[unit-catalog#Catalog unit tests#calendar catalog]]
describe('calendar catalog', () => {
  test('loads all fixed dates and ranges with matching crop-year run days', () => {
    const catalog = parseCalendarCatalog(calendarCatalogInput);
    expect(catalog.checkpoints).toHaveLength(20);
    expect(
      catalog.checkpoints.filter((checkpoint) => checkpoint.kind === 'date'),
    ).toHaveLength(17);

    for (const checkpoint of catalog.checkpoints) {
      if (checkpoint.kind === 'date') {
        expect(
          runDayFromCalendarDate(checkpoint.date.month, checkpoint.date.day),
        ).toBe(checkpoint.run_day);
      } else {
        expect(
          runDayFromCalendarDate(
            checkpoint.start_date.month,
            checkpoint.start_date.day,
          ),
        ).toBe(checkpoint.start_run_day);
        expect(
          runDayFromCalendarDate(
            checkpoint.end_date.month,
            checkpoint.end_date.day,
          ),
        ).toBe(checkpoint.end_run_day);
      }
    }

    const expectedAnchors = [
      [3, 15, 15],
      [5, 31, 92],
      [6, 15, 107],
      [7, 15, 137],
      [9, 1, 185],
      [12, 1, 276],
      [12, 31, 306],
      [1, 15, 321],
      [1, 30, 336],
    ] as const;
    for (const [month, day, expectedDay] of expectedAnchors) {
      const checkpoint = catalog.checkpoints.find(
        (entry) =>
          entry.kind === 'date' &&
          entry.date.month === month &&
          entry.date.day === day,
      );
      expect(checkpoint?.kind).toBe('date');
      if (checkpoint?.kind !== 'date') {
        throw new Error(`Missing fixed calendar anchor ${month}/${day}`);
      }
      expect(checkpoint.run_day).toBe(expectedDay);
    }
  });

  test('rejects mismatched run days, duplicate IDs, and impossible dates', () => {
    const mismatchedDay = structuredClone(calendarCatalogInput);
    const first = mismatchedDay.checkpoints[0];
    if (first?.kind !== 'date') {
      throw new Error('Calendar fixture must start with a single-date entry');
    }
    first.run_day += 1;
    expect(() => parseCalendarCatalog(mismatchedDay)).toThrow(
      /resolves to day 1, not 2/,
    );

    const duplicateId = structuredClone(calendarCatalogInput);
    const firstId = duplicateId.checkpoints[0]?.id;
    const second = duplicateId.checkpoints[1];
    if (firstId === undefined || second === undefined) {
      throw new Error('Calendar fixture unexpectedly has fewer than two rows');
    }
    second.id = firstId;
    expect(() => parseCalendarCatalog(duplicateId)).toThrow(
      /Duplicate calendar checkpoint ID/,
    );

    const impossibleDate = structuredClone(calendarCatalogInput);
    const februaryEnd = impossibleDate.checkpoints.find(
      (checkpoint) =>
        checkpoint.kind === 'date' && checkpoint.id === 'crop-year-end',
    );
    if (februaryEnd?.kind !== 'date') {
      throw new Error('Calendar fixture is missing the crop-year end date');
    }
    februaryEnd.date = { month: 2, day: 29 };
    expect(() => parseCalendarCatalog(impossibleDate)).toThrow(
      /day is invalid for the selected no-leap month/,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(loadCalendarCatalog).not.toBeAny();
expectTypeOf(parseCalendarCatalog).not.toBeAny();
expectTypeOf(runDayFromCalendarDate).not.toBeAny();
