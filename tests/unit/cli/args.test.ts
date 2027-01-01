/** Spec-table CLI parser: one loop, per-flag values, preserved messages. */
import { describe, expect, test } from 'bun:test';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  enumFlag,
  intFlag,
  parseCliOptions,
  stringFlag,
} from '../../../src/farmbench/cli/args.ts';
import { runRunCommand } from '../../../src/farmbench/cli/commands/run.ts';
import { SCORING_POLICY_HASH } from '../../../src/farmbench/engine/scoring.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';

const RUN_SPECS = [
  stringFlag(
    '--seed',
    'seed',
    128,
    '--seed requires a value of at most 128 characters.',
  ),
  enumFlag(
    '--driver',
    'driver',
    ['noop_loop', 'scripted_farm_year'],
    '--driver must be either "noop_loop" or "scripted_farm_year".',
  ),
  intFlag('--years', 'years', 1, 100),
];

// @lat: [[unit-cli#CLI unit tests#cli args]]
describe('cli args', () => {
  test('parses known flags and defaults to an empty map', () => {
    expect(parseCliOptions([], 'run', RUN_SPECS)).toEqual({});
    expect(
      parseCliOptions(
        ['--seed', 's1', '--driver', 'noop_loop', '--years', '2'],
        'run',
        RUN_SPECS,
      ),
    ).toEqual({ seed: 's1', driver: 'noop_loop', years: 2 });
  });

  test('rejects unknown flags with the command label', () => {
    expect(() => parseCliOptions(['--nope', '1'], 'run', RUN_SPECS)).toThrow(
      'Unknown run option: --nope',
    );
  });

  test('rejects missing values', () => {
    expect(() => parseCliOptions(['--seed'], 'run', RUN_SPECS)).toThrow(
      '--seed requires a value.',
    );
    expect(() =>
      parseCliOptions(['--seed', '--years'], 'run', RUN_SPECS),
    ).toThrow('--seed requires a value.');
  });

  test('rejects overlong seeds and bad enums with historical messages', () => {
    expect(() =>
      parseCliOptions(['--seed', 'x'.repeat(129)], 'run', RUN_SPECS),
    ).toThrow('--seed requires a value of at most 128 characters.');
    expect(() =>
      parseCliOptions(['--driver', 'survivalist'], 'run', RUN_SPECS),
    ).toThrow('must be either "noop_loop" or "scripted_farm_year".');
  });

  test('a numeric value never leaks into another flag (years fall-through)', () => {
    expect(() =>
      parseCliOptions(['--seed', '2'], 'run', RUN_SPECS),
    ).not.toThrow();
    const parsed = parseCliOptions(['--seed', '2'], 'run', RUN_SPECS);
    expect(parsed).toEqual({ seed: '2' });
    expect(parsed['years']).toBeUndefined();
    expect(() => parseCliOptions(['--years', '0'], 'run', RUN_SPECS)).toThrow(
      'positive safe integer',
    );
    expect(() => parseCliOptions(['--years', '101'], 'run', RUN_SPECS)).toThrow(
      '--years must be at most 100.',
    );
  });
});

describe('scored run persistence', () => {
  // @lat: [[unit-cli#CLI unit tests#scored run persistence writes a complete run]]
  test('persists store, phase commit, score, manifest and archive', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-scored-run-'));
    try {
      const output: string[] = [];
      const exit = await runRunCommand(
        ['--driver', 'scripted_farm_year', '--seed', '1', '--years', '1'],
        (text) => output.push(text),
        () => {},
        { FARMBENCH_DATA_DIR: dir },
      );
      expect(exit).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        seed: '1',
        score: { outcome: 'completed' },
      });
      const runsRoot = join(dir, 'runs', 'scripted', 'local');
      const runIds = readdirSync(runsRoot);
      expect(runIds).toHaveLength(1);
      const runId = runIds[0];
      if (runId === undefined) throw new Error('missing scored run directory');
      const runDir = join(runsRoot, runId);
      expect(readdirSync(runDir)).toEqual(
        expect.arrayContaining(['run.sqlite', 'manifest.json', 'archive.json']),
      );
      // The deterministic driver must persist the same sealed result-card shape
      // a model attempt produces, carrying the live scoring policy identity.
      const card = JSON.parse(
        readFileSync(
          join(dir, 'results', 'scripted', 'local', `${runId}.json`),
          'utf8',
        ),
      ) as {
        readonly provenance?: { readonly scoringHash?: string };
        readonly provenanceFingerprint?: string;
      };
      expect(card.provenance?.scoringHash).toBe(SCORING_POLICY_HASH);
      expect(card.provenanceFingerprint?.length).toBeGreaterThan(0);
      const store = openRunStore(join(runDir, 'run.sqlite'), {
        readonly: true,
      });
      try {
        expect(store.readRunScore(runId)?.outcome).toBe('completed');
        expect(
          store.listDayLogs(runId).some((log) => {
            const payload = JSON.parse(log.payload) as {
              readonly kind?: string;
            };
            return payload.kind === 'scored_run_completion';
          }),
        ).toBe(true);
      } finally {
        store.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 300_000);

  // @lat: [[unit-cli#CLI unit tests#scored run persistence failure is not success]]
  test('fails the run when persistence fails', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-scored-fail-'));
    writeFileSync(join(dir, 'runs'), 'not a directory');
    const originalWrite = process.stderr.write;
    const lines: string[] = [];
    process.stderr.write = ((chunk: string | Uint8Array) => {
      lines.push(String(chunk));
      return true;
    }) as unknown as typeof process.stderr.write;
    try {
      const output: string[] = [];
      const exit = await runRunCommand(
        ['--driver', 'scripted_farm_year', '--seed', '1', '--years', '1'],
        (text) => output.push(text),
        (text) => expect(text).toContain('Scored run persistence failed'),
        { FARMBENCH_DATA_DIR: dir },
      );
      expect(exit).toBe(1);
      expect(
        lines.some((line) => {
          try {
            const record = JSON.parse(line) as {
              readonly level?: string;
              readonly message?: string;
            };
            return (
              record.level === 'error' &&
              (record.message ?? '').startsWith(
                'scored run persistence failed:',
              )
            );
          } catch {
            return false;
          }
        }),
      ).toBe(true);
      expect(output).toEqual([]);
    } finally {
      process.stderr.write = originalWrite;
      rmSync(dir, { recursive: true, force: true });
    }
  }, 300_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(enumFlag).not.toBeAny();
expectTypeOf(intFlag).not.toBeAny();
expectTypeOf(parseCliOptions).not.toBeAny();
expectTypeOf(stringFlag).not.toBeAny();
