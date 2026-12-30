/**
 * Fixed-seed report/evidence seam probe.
 *
 * 1. `buildSeasonLeaderboard` on excluded vs rankable attempts.
 * 2. `writeSeasonReport` with a non-publishable validity report (must refuse),
 *    with no validity report (writes), and with a publishable report.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/release-publication-seam/probes/probe-report-seam.seed1.ts
 */
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { hashCatalogProvenance } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  buildSeasonLeaderboard,
  writeSeasonReport,
} from '../../../../../src/farmbench/season/reports.ts';

const manifestPath = process.argv[2];
const manifests = manifestPath === undefined
  ? []
  : ((JSON.parse(await readFile(manifestPath, 'utf8')) as {
      attempts: unknown[];
    }).attempts ?? []);

const leaderboard: Record<string, unknown> = {};
try {
  const board = buildSeasonLeaderboard(manifests as never);
  leaderboard['real-manifest'] = { threw: false, entries: board.entries.length };
} catch (error) {
  leaderboard['real-manifest'] = {
    threw: true,
    message: error instanceof Error ? error.message : String(error),
  };
}
const baseReport = {
  schemaVersion: 1,
  seasonId: 'probe-seed1',
  generatedAt: '2026-12-30T00:00:00.000Z',
  leaderboard: null,
  allAttemptsLeaderboard: {
    seasonId: 'probe-seed1',
    basis: 'forced',
    entries: [],
  },
  modelCosts: [],
  failures: {},
  noActionPolicy: {},
  navAudits: [],
  catalogProvenance: hashCatalogProvenance(),
  totals: {},
};

const nonPublishable = {
  publishable: false,
  results: [{ id: 'V7', pass: false, evidence: 'seeds=3' }],
};
const publishable = {
  publishable: true,
  results: [{ id: 'V1', pass: true, evidence: 'ok' }],
};

const dir = await mkdtemp(join(tmpdir(), 'rps-report-probe-'));
const writer: Record<string, unknown> = {};
for (const [label, release] of [
  ['non-publishable', nonPublishable],
  ['no-validity', undefined],
  ['publishable', publishable],
] as const) {
  try {
    const path = await writeSeasonReport(
      join(dir, `${label}.json`),
      baseReport as never,
      release as never,
      { attempts: [] },
    );
    writer[label] = { threw: false, path };
  } catch (error) {
    writer[label] = {
      threw: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

console.log(
  JSON.stringify(
    { probe: 'report-seam', seed: '1', leaderboard, writer },
    null,
    2,
  ),
);
