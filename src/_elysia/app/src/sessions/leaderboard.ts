import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  isRankable,
  loadRunResultRecords,
  MIN_RANKED_ATTEMPTS,
  type RunResultRecord,
} from '../benchmark.ts';
import { isMissingFile } from '../errors.ts';
import { readJsonFile } from '../paths.ts';
import type {
  HumanLeaderboardEntryView,
  HumanLeaderboardView,
} from '../protocol.ts';

// @lat: [[operator-dashboard#Human sessions and autonomy#Records and leaderboard]]
interface HumanIndexEntry {
  readonly runId: string;
  readonly participant?: string;
  readonly autonomy?: string;
  readonly practice?: boolean;
  readonly advisorUsed?: boolean;
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  if (sorted.length % 2 === 1) return upper;
  const lower = sorted[middle - 1] ?? upper;
  return Math.round((lower + upper) / 2);
}

async function loadHumanIndex(
  dataDir: string,
): Promise<Map<string, HumanIndexEntry>> {
  const index = new Map<string, HumanIndexEntry>();
  const directory = join(dataDir, 'results', 'human', '.index');
  let names: string[];
  try {
    names = (await readdir(directory)).filter((name) => name.endsWith('.json'));
  } catch {
    return index;
  }
  for (const name of names) {
    try {
      const raw = await readJsonFile(join(directory, name));
      if (typeof raw !== 'object' || raw === null) continue;
      const record = raw as Record<string, unknown>;
      if (typeof record['runId'] !== 'string') continue;
      index.set(record['runId'], {
        runId: record['runId'],
        ...(typeof record['participant'] === 'string'
          ? { participant: record['participant'] }
          : {}),
        ...(typeof record['autonomy'] === 'string'
          ? { autonomy: record['autonomy'] }
          : {}),
        ...(record['practice'] === true ? { practice: true } : {}),
        ...(record['advisorUsed'] === true ? { advisorUsed: true } : {}),
      });
    } catch {
      // a malformed index entry never hides the underlying result card
    }
  }
  return index;
}

async function loadRecords(dataDir: string): Promise<RunResultRecord[]> {
  try {
    return await loadRunResultRecords(dataDir);
  } catch (error) {
    if (isMissingFile(error) || error instanceof AggregateError) return [];
    throw error;
  }
}

export async function buildHumanLeaderboard(
  dataDir: string,
): Promise<HumanLeaderboardView> {
  const records = await loadRecords(dataDir);
  const index = await loadHumanIndex(dataDir);
  const groups = new Map<string, RunResultRecord[]>();
  let practiceRuns = 0;
  for (const record of records) {
    if (record.provider !== 'human') continue;
    const entry = index.get(record.runId);
    if (entry?.practice === true) {
      practiceRuns += 1;
      continue;
    }
    if (entry?.autonomy === 'hybrid') continue;
    if (!isRankable(record)) continue;
    const group = groups.get(record.modelKey) ?? [];
    group.push(record);
    groups.set(record.modelKey, group);
  }

  const entries: HumanLeaderboardEntryView[] = [];
  for (const [modelKey, runs] of groups) {
    const navs = runs.map((run) => run.score.terminal.total);
    const sortedRuns = [...runs].sort(
      (left, right) => left.score.terminal.total - right.score.terminal.total,
    );
    const autonomyMix: Record<string, number> = {};
    let advisorCount = 0;
    let practiceCount = 0;
    for (const run of runs) {
      const entry = index.get(run.runId);
      const autonomy = entry?.autonomy ?? 'human';
      autonomyMix[autonomy] = (autonomyMix[autonomy] ?? 0) + 1;
      if (entry?.advisorUsed === true) advisorCount += 1;
      if (entry?.practice === true) practiceCount += 1;
    }
    entries.push({
      rank: 0,
      provider: 'human',
      modelKey,
      runCount: runs.length,
      medianTerminalNavCents: median(navs),
      minTerminalNavCents: Math.min(...navs),
      maxTerminalNavCents: Math.max(...navs),
      smallSample: runs.length < MIN_RANKED_ATTEMPTS,
      runs: sortedRuns.map((run) => ({
        runId: run.runId,
        outcome: run.score.outcome,
        terminalNavCents: run.score.terminal.total,
        profitCents: run.score.profitCents,
      })),
      autonomyMix,
      advisorCount,
      practiceCount,
    });
  }
  entries.sort(
    (left, right) => right.medianTerminalNavCents - left.medianTerminalNavCents,
  );
  return {
    seasonId: 'human-play',
    entries: entries.map((row, position) => ({ ...row, rank: position + 1 })),
    practiceRuns,
  };
}
