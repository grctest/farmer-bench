import { describe, expect, test } from 'bun:test';
import {
  asRecord,
  basisTag,
  formatAge,
  formatMoney,
  formatQuantity,
  summaryOf,
} from '../src/game/format.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#format]]
describe('honesty formatter', () => {
  test('money keeps its basis and never renders a non-finite value', () => {
    expect(formatMoney(123_456, 'settled')).toEqual({
      text: '$1,234.56',
      basis: 'settled',
    });
    expect(formatMoney(undefined)).toEqual({
      text: 'Not published',
      basis: 'unavailable',
    });
    expect(formatMoney(Number.NaN).basis).toBe('unavailable');
    expect(formatMoney(Number.POSITIVE_INFINITY).text).toBe('Not published');
  });

  test('quantities carry a unit and refuse to print NaN', () => {
    expect(formatQuantity(12.5, 'acres')).toEqual({
      text: '12.5 acres',
      basis: 'measured',
    });
    expect(formatQuantity(18, '%', 'estimated')).toEqual({
      text: '18%',
      basis: 'estimated',
    });
    expect(formatQuantity(Number.NaN, 'kg').basis).toBe('unavailable');
  });

  test('ages name the day instead of guessing freshness', () => {
    expect(formatAge(0).text).toBe('Today');
    expect(formatAge(1).text).toBe('1 day old');
    expect(formatAge(12).text).toBe('12 days old');
    expect(formatAge(undefined)).toEqual({
      text: 'Not published',
      basis: 'unavailable',
    });
  });

  test('basis tags are short and stable', () => {
    expect(basisTag('estimated')).toBe('est.');
    expect(basisTag('unavailable')).toBe('n/a');
  });
});

describe('record helpers', () => {
  test('asRecord narrows objects and summaryOf prefers a message', () => {
    expect(asRecord(null)).toEqual({});
    expect(asRecord({ a: 1 })).toEqual({ a: 1 });
    expect(summaryOf({ message: 'held', title: 'ignored' })).toBe('held');
    expect(summaryOf({ id: 'X-1' })).toBe('X-1');
  });
});
