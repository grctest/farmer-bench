/** Full transcript export with optional narrative summary. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type { TranscriptEntry } from '../../../src/farmbench/providers/session.ts';
import {
  exportTranscript,
  type TranscriptExport,
} from '../../../src/farmbench/runner/narrative.ts';

/** Full NAV breakdown with the total carried in every slot. */
function nav(total: number) {
  return {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

/** Entry. */
function entry(overrides: Partial<TranscriptEntry> = {}): TranscriptEntry {
  return {
    day: 1,
    yearIndex: 0,
    tick: 4,
    phase: 'morning',
    round: 1,
    promptFingerprint: 'fingerprint',
    promptChars: 10,
    channel: 'text',
    responseChars: 5,
    toolCalls: ['scout_field'],
    usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    latencyMs: 7,
    errorCode: null,
    ...overrides,
  };
}

// @lat: [[unit-runner#Runner unit tests#transcript export]]
describe('transcript export', () => {
  test('exports every recorded round with usage and latency totals', () => {
    const exported: TranscriptExport = exportTranscript({
      seed: 'export-seed',
      modelKey: 'export-model',
      transcript: [
        entry(),
        entry({ round: 2, toolCalls: [], errorCode: 'E1', latencyMs: 3 }),
      ],
    });
    expect(exported.schemaVersion).toBe(1);
    expect(exported.rounds).toHaveLength(2);
    expect(exported.totals).toEqual({
      rounds: 2,
      toolCalls: 1,
      promptTokens: 20,
      completionTokens: 10,
      totalTokens: 30,
      latencyMs: 10,
    });
    expect(exported.rounds[1]?.errorCode).toBe('E1');
    expect('narrative' in exported).toBe(false);
  });

  test('optional score attaches the evidence-linked narrative summary', () => {
    const exported = exportTranscript({
      seed: 'export-seed',
      modelKey: 'export-model',
      transcript: [entry()],
      score: {
        opening: nav(100),
        terminal: nav(150),
        profitCents: 50,
        profitable: true,
        outcome: 'completed',
      },
    });
    expect(exported.narrative?.headline).toContain('export-seed');
    expect(exported.narrative?.navCents).toBe(150);
  });

  test('empty transcripts export empty totals without re-executing', () => {
    const exported = exportTranscript({
      seed: 's',
      modelKey: 'm',
      transcript: [],
    });
    expect(exported.totals.rounds).toBe(0);
    expect(exported.rounds).toEqual([]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(exportTranscript).not.toBeAny();
