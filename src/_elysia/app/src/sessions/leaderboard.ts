import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { countBy, groupBy, median, sortBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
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

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Records and leaderboard]]
interface HumanIndexEntry {
  readonly runId: string;
  readonly participant?: string;
  readonly autonomy?: string;
  readonly practice?: boolean;
  readonly advisorUsed?: boolean;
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
      const record = raw as UnknownRecord;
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
  const eligible: RunResultRecord[] = [];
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
    eligible.push(record);
  }
  const groups = groupBy(eligible, (record) => record.modelKey);

  const entries: HumanLeaderboardEntryView[] = [];
  for (const [modelKey, runs] of Object.entries(groups)) {
    const navs = runs.map((run) => run.score.terminal.total);
    const sortedRuns = sortBy(runs, (run) => run.score.terminal.total);
    const autonomyMix = countBy(
      runs,
      (run) => index.get(run.runId)?.autonomy ?? 'human',
    );
    const advisorCount = runs.filter(
      (run) => index.get(run.runId)?.advisorUsed === true,
    ).length;
    const practiceCount = runs.filter(
      (run) => index.get(run.runId)?.practice === true,
    ).length;
    entries.push({
      rank: 0,
      provider: 'human',
      modelKey,
      runCount: runs.length,
      medianTerminalNavCents: Math.round(median(navs) ?? 0),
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
  const ranked = sortBy(entries, [
    (entry) => entry.medianTerminalNavCents,
    'desc',
  ]);
  return {
    seasonId: 'human-play',
    minimumRankedSamples: MIN_RANKED_ATTEMPTS,
    entries: ranked.map((row, position) => ({ ...row, rank: position + 1 })),
    practiceRuns,
  };
}
