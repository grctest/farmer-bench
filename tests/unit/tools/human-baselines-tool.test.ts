/** get_human_baselines tool reads persisted human-baseline records. */
import { afterEach, describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  appendHumanBaselineRecord,
  createHumanBaselineRecord,
} from '../../../src/farmbench/season/human-baseline.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const originalDataDir = process.env['FARMBENCH_DATA_DIR'];
const dirs: string[] = [];

function withTempDataDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'farmbench-human-tool-'));
  dirs.push(dir);
  process.env['FARMBENCH_DATA_DIR'] = dir;
  return dir;
}

afterEach(() => {
  if (originalDataDir === undefined) delete process.env['FARMBENCH_DATA_DIR'];
  else process.env['FARMBENCH_DATA_DIR'] = originalDataDir;
  for (const dir of dirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

// @lat: [[unit-tools#Tool unit tests#get_human_baselines reads persisted records]]
describe('get_human_baselines reads persisted records', () => {
  test('returns stored records and stays read-only', async () => {
    const dir = withTempDataDir();
    const run = await createRun({ seed: 'human-tool' });
    const tool = findTool('get_human_baselines');
    expect(tool).toBeDefined();
    if (tool === undefined) return;

    expect(tool.readOnly).toBe(true);
    expect(tool.phase).toBe('*');

    const empty = tool.invoke(run.state, {});
    expect(empty.code).toBe('OK');
    expect((empty.data as { records: unknown[] }).records).toEqual([]);

    await appendHumanBaselineRecord(
      dir,
      createHumanBaselineRecord({
        participantId: 'p1',
        cohort: 'novice',
        scenarioId: 'read-the-farm',
        createdAt: '2026-01-01T00:00:00.000Z',
        grade: {
          scenarioId: 'read-the-farm',
          passed: true,
          scorePct: 100,
          objectives: [],
          successfulCalls: 1,
          failedCalls: 0,
          terminalNavCents: 100,
        },
      }),
    );
    const loaded = tool.invoke(run.state, {});
    expect(loaded.code).toBe('OK');
    expect(
      (loaded.data as { records: { participantId: string }[] }).records,
    ).toHaveLength(1);
    expect(
      (loaded.data as { records: { participantId: string }[] }).records[0]
        ?.participantId,
    ).toBe('p1');
  });
});

// Compile-time type contracts.
expectTypeOf(findTool).not.toBeAny();
