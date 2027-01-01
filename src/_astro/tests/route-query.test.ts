import { describe, expect, test } from 'bun:test';
import {
  parseCompareQuery,
  parseJobsQuery,
  parsePlayQuery,
  parseRunQuery,
  serializeRunQuery,
} from '../src/lib/route-query.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#route-query]]
describe('run query', () => {
  test('parses an empty query', () => {
    expect(parseRunQuery('')).toEqual({});
  });

  test('parses a run and tab', () => {
    expect(parseRunQuery('?run=abc&tab=replay')).toEqual({
      run: 'abc',
      tab: 'replay',
    });
  });

  test('drops an unknown tab', () => {
    expect(parseRunQuery('?run=abc&tab=nope')).toEqual({ run: 'abc' });
  });

  test('drops an overlong id', () => {
    expect(parseRunQuery(`?run=${'x'.repeat(1025)}`)).toEqual({});
  });

  test('round-trips through the serializer', () => {
    const query = { run: 'abc', tab: 'timeline' as const };
    expect(parseRunQuery(`?${serializeRunQuery(query)}`)).toEqual(query);
  });
});

describe('play, jobs and compare queries', () => {
  test('parses a play session', () => {
    expect(parsePlayQuery('?session=abc')).toEqual({ session: 'abc' });
  });

  test('parses a job id', () => {
    expect(parseJobsQuery('?job=xyz')).toEqual({ job: 'xyz' });
  });

  test('parses compare sides', () => {
    expect(parseCompareQuery('?left=a&right=b')).toEqual({
      left: 'a',
      right: 'b',
    });
  });
});
