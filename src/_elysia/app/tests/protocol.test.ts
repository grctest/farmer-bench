import { describe, expect, test } from 'bun:test';
import { Value } from '@sinclair/typebox/value';
import {
  JobRequestSchema,
  PreviewRequestSchema,
  TurnSubmissionSchema,
} from '../src/protocol.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#protocol]]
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

  test('accepts an ai run season id and a small-sample season', () => {
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'run',
        driver: 'ai',
        provider: 'mock',
        model: 'mock-model',
        seasonId: 'web-abc12345',
      }),
    ).toBe(true);
    expect(
      Value.Check(JobRequestSchema, {
        kind: 'season',
        provider: 'mock',
        models: ['mock-model'],
        allowSmallSample: true,
      }),
    ).toBe(true);
  });

  test('accepts only the published session spans', () => {
    for (const sessionSpanDays of [1, 7, 30, 90, 365]) {
      expect(
        Value.Check(JobRequestSchema, {
          kind: 'run',
          driver: 'ai',
          provider: 'mock',
          model: 'mock-model',
          sessionSpanDays,
        }),
      ).toBe(true);
    }
    for (const sessionSpanDays of [0, 2, 14, 366]) {
      expect(
        Value.Check(JobRequestSchema, {
          kind: 'run',
          driver: 'ai',
          provider: 'mock',
          model: 'mock-model',
          sessionSpanDays,
        }),
      ).toBe(false);
    }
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
  test('caps the batch at the dispatcher limit of 12 calls', () => {
    const calls = (count: number) =>
      Array.from({ length: count }, () => ({
        name: 'scout_crops',
        args: {},
      }));
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: calls(12),
      }),
    ).toBe(true);
    expect(
      Value.Check(TurnSubmissionSchema, {
        turnId: 'turn-1',
        calls: calls(13),
      }),
    ).toBe(false);
    // The dry-run preview shares the same dispatcher cap.
    expect(Value.Check(PreviewRequestSchema, { calls: calls(12) })).toBe(true);
    expect(Value.Check(PreviewRequestSchema, { calls: calls(13) })).toBe(
      false,
    );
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
