import { describe, expect, test } from 'bun:test';
import { Value } from '@sinclair/typebox/value';
import { JobRequestSchema, TurnSubmissionSchema } from '../src/protocol.ts';

describe('job request protocol', () => {
  test('accepts a minimal season request', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
      }),
    ).toBe(true);
  });

  test('accepts a bounded run request', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'run',
        driver: 'scripted_farm_year',
        seed: '1',
        years: 1,
        observability: 'full',
      }),
    ).toBe(true);
  });

  test('rejects unknown fields', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
        shell: 'rm -rf /',
      }),
    ).toBe(false);
  });

  test('rejects an empty model list', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'mock',
        models: [],
      }),
    ).toBe(false);
  });

  test('rejects out-of-range run counts', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
        runs: 102,
      }),
    ).toBe(false);
  });

  test('rejects an unsupported provider', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'shell',
        models: ['mock-model'],
      }),
    ).toBe(false);
  });
});

describe('turn submission protocol', () => {
  test('rejects more than twelve calls', () => {
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: Array.from({ length: 13 }, () => ({
          name: 'scout_crops',
          args: {},
        })),
      }),
    ).toBe(false);
  });

  test('accepts a valid batch', () => {
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: [{ name: 'scout_crops', args: { fieldId: 'F-001' } }],
      }),
    ).toBe(true);
  });
  test('accepts a caller-chosen call id on a batch call', () => {
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: [
          { name: 'scout_crops', args: { fieldId: 'F-001' }, callId: 'call-1' },
        ],
      }),
    ).toBe(true);
  });

  test('rejects an overlong call id', () => {
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: [{ name: 'scout_crops', args: {}, callId: 'x'.repeat(257) }],
      }),
    ).toBe(false);
  });
});
