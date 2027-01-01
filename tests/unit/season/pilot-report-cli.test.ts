/** season pilot-report verifies archives by default and opts out explicitly. */
import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { runCli } from '../../../src/farmbench/cli.ts';
import { seasonManifestPath } from '../../../src/farmbench/season/manifests.ts';

// @lat: [[unit-season#Season unit tests#pilot-report verifies archives by default]]
describe('pilot-report verifies archives by default', () => {
  test('rejects an unsealed bundle unless --no-verify-archives is passed', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-pilot-report-'));
    try {
      const path = seasonManifestPath(dataDir, 'pilot-season');
      mkdirSync(join(path, '..'), { recursive: true });
      writeFileSync(
        path,
        JSON.stringify({
          schemaVersion: 1,
          seasonId: 'pilot-season',
          generatedAt: '2026-01-01T00:00:00.000Z',
          attempts: [
            {
              runId: 'pilot-season:mock:seed-1:1',
              seasonId: 'pilot-season',
              provider: 'mock',
              modelKey: 'model-a',
              seed: 'seed-1',
              outcome: 'completed',
              navCents: 100,
            },
          ],
        }),
      );

      const errors: string[] = [];
      const strictCode = await runCli(
        [
          'season',
          'pilot-report',
          '--season',
          'pilot-season',
          '--data-dir',
          dataDir,
        ],
        () => {},
        (text) => errors.push(text),
      );
      expect(strictCode).toBe(1);
      expect(errors.join('\n')).toContain('archive seal');

      const output: string[] = [];
      const diagnosticCode = await runCli(
        [
          'season',
          'pilot-report',
          '--season',
          'pilot-season',
          '--data-dir',
          dataDir,
          '--no-verify-archives',
        ],
        (text) => output.push(text),
        (text) => errors.push(text),
      );
      expect(diagnosticCode).toBe(0);
      expect(JSON.parse(output[0] ?? '{}')).toMatchObject({
        kind: 'pilot_report',
        seasonId: 'pilot-season',
        report: { models: [{ provider: 'mock', modelKey: 'model-a' }] },
      });

      const conflictErrors: string[] = [];
      expect(
        await runCli(
          [
            'season',
            'pilot-report',
            '--season',
            'pilot-season',
            '--data-dir',
            dataDir,
            '--strict-archives',
            '--no-verify-archives',
          ],
          () => {},
          (text) => conflictErrors.push(text),
        ),
      ).toBe(2);
      expect(conflictErrors.join('\n')).toContain('cannot be combined');
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts.
expectTypeOf(runCli).not.toBeAny();
expectTypeOf(seasonManifestPath).not.toBeAny();
