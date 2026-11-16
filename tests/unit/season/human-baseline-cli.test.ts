/** Human baseline persistence and CLI capture. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { runCli } from '../../../src/farmbench/cli.ts';
import {
  appendHumanBaselineRecord,
  buildHumanBaselineReport,
  type CurriculumGrade,
  createHumanBaselineRecord,
  humanBaselineRecordsPath,
  humanBaselineReportPath,
  readHumanBaselineRecords,
} from '../../../src/farmbench/season/human-baseline.ts';

const grade: CurriculumGrade = {
  scenarioId: 'read-the-farm',
  passed: true,
  scorePct: 100,
  objectives: [],
  successfulCalls: 1,
  failedCalls: 0,
  terminalNavCents: 100,
};

// @lat: [[unit-season#Season unit tests#human baseline persistence and CLI capture]]
describe('human baseline persistence and CLI capture', () => {
  test('appends records, keeps them ordered and rejects relative data roots', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-human-store-'));
    try {
      const later = createHumanBaselineRecord({
        participantId: 'p2',
        cohort: 'expert',
        scenarioId: 'read-the-farm',
        grade,
        createdAt: '2026-01-02T00:00:00.000Z',
      });
      const earlier = createHumanBaselineRecord({
        participantId: 'p1',
        cohort: 'novice',
        scenarioId: 'read-the-farm',
        grade,
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      await appendHumanBaselineRecord(dataDir, later);
      const appended = await appendHumanBaselineRecord(dataDir, earlier);
      expect(appended.path).toBe(humanBaselineRecordsPath(dataDir));
      expect(
        (await readHumanBaselineRecords(dataDir)).map(
          (dataDir) => dataDir.participantId,
        ),
      ).toEqual(['p1', 'p2']);
      const report = buildHumanBaselineReport(appended.records);
      expect(report.cohorts.novice.participants).toBe(1);
      expect(report.cohorts.expert.participants).toBe(1);
      expect(() => humanBaselineRecordsPath('relative/path')).toThrow(
        /absolute path/,
      );
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('captures a cohort attempt through the CLI and writes a separate report', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-human-cli-'));
    try {
      const calls = JSON.stringify([
        { name: 'get_observation', args: {} },
        { name: 'get_fields', args: {} },
        { name: 'get_financial_report', args: {} },
      ]);
      const output: string[] = [];
      const errors: string[] = [];
      const code = await runCli(
        [
          'human-baseline',
          'capture',
          '--participant',
          'p1',
          '--cohort',
          'novice',
          '--scenario',
          'read-the-farm',
          '--calls',
          calls,
          '--seed',
          'human-cli',
          '--created-at',
          '2026-01-01T00:00:00.000Z',
          '--data-dir',
          dataDir,
        ],
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(code).toBe(0);
      const capture = JSON.parse(output[0] ?? '{}');
      expect(capture).toMatchObject({
        kind: 'human_baseline_capture',
        record: {
          kind: 'human_baseline',
          participantId: 'p1',
          cohort: 'novice',
          passed: true,
        },
      });
      expect(capture.reportPath).toBe(humanBaselineReportPath(dataDir));

      const reportOutput: string[] = [];
      expect(
        await runCli(
          [
            'human-baseline',
            'report',
            '--data-dir',
            dataDir,
            '--generated-at',
            '2026-01-03T00:00:00.000Z',
          ],
          (text) => reportOutput.push(text),
          (text) => errors.push(text),
        ),
      ).toBe(0);
      const report = JSON.parse(reportOutput[0] ?? '{}');
      expect(report).toMatchObject({
        kind: 'human_baseline_report',
        report: {
          modelRowsExcluded: true,
          cohorts: { novice: { participants: 1, passed: 1 } },
        },
      });
      expect(errors).toEqual([]);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('lists scenarios and rejects unknown capture inputs', async () => {
    const output: string[] = [];
    expect(
      await runCli(['human-baseline', 'scenarios'], (text) =>
        output.push(text),
      ),
    ).toBe(0);
    expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
      kind: 'human_baseline_scenarios',
      scenarios: [
        'read-the-farm',
        'plant-a-field',
        'price-a-contract',
        'harvest-a-field',
      ].map((id) => ({ id })),
    });

    const errors: string[] = [];
    expect(
      await runCli(
        [
          'human-baseline',
          'capture',
          '--participant',
          'p1',
          '--cohort',
          'not-a-cohort',
          '--scenario',
          'read-the-farm',
        ],
        () => {},
        (text) => errors.push(text),
      ),
    ).toBe(2);
    expect(errors[0]).toContain('--cohort');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(appendHumanBaselineRecord).not.toBeAny();
expectTypeOf(buildHumanBaselineReport).not.toBeAny();
expectTypeOf(createHumanBaselineRecord).not.toBeAny();
expectTypeOf(humanBaselineRecordsPath).not.toBeAny();
expectTypeOf(humanBaselineReportPath).not.toBeAny();
expectTypeOf(readHumanBaselineRecords).not.toBeAny();
expectTypeOf(runCli).not.toBeAny();
