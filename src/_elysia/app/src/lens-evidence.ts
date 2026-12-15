/**
 * Reads the committed lens counterfactual artifact and reconciles every
 * recorded value it can prove without replaying the engine.
 *
 * The artifact is the authority: this module never edits it, never recomputes
 * a delta from arm values it does not have, and marks a claim unsupported
 * rather than true when no artifact entry settles it.
 */
import { join } from 'node:path';
import { readJsonFile, repositoryRoot } from './paths.ts';
import type {
  LensArtifactPairView,
  LensCardView,
  LensEvidenceView,
  LensSeedView,
  LensVerdictView,
} from './protocol.ts';

// @lat: [[operator-dashboard#Server evidence#Lens evidence]]
/** Committed artifact path, relative to the repository root. */
export const LENS_ARTIFACT_PATH = 'docs/reference/scripted-year-baseline.json';

const HASH_PATTERN = /^[0-9a-f]{64}$/;

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function shortHash(hash: string): string {
  return hash.length > 12 ? `${hash.slice(0, 12)}…` : hash;
}

function pairIdOf(carefulHash: string, controlHash: string): string {
  return `${carefulHash.slice(0, 8)}-${controlHash.slice(0, 8)}`;
}

interface RecordedLens {
  readonly lens: string;
  readonly seed: string;
  readonly metric: string;
  readonly deltaCents: number;
  readonly carefulHash: string;
  readonly controlHash: string;
  readonly pass: boolean;
  readonly proxy?: boolean;
}

function recordedLenses(artifact: unknown): RecordedLens[] {
  const raw = asRecord(artifact)['lensCounterfactuals'];
  if (!Array.isArray(raw)) return [];
  const out: RecordedLens[] = [];
  for (const item of raw) {
    const entry = asRecord(item);
    const lens = str(entry['lens']);
    const seed = str(entry['seed']);
    const metric = str(entry['metric']);
    const deltaCents = num(entry['deltaCents']);
    const carefulHash = str(entry['carefulHash']);
    const controlHash = str(entry['controlHash']);
    if (
      lens === undefined ||
      seed === undefined ||
      metric === undefined ||
      deltaCents === undefined ||
      carefulHash === undefined ||
      controlHash === undefined
    ) {
      continue;
    }
    out.push({
      lens,
      seed,
      metric,
      deltaCents,
      carefulHash,
      controlHash,
      pass: entry['pass'] === true,
      ...(entry['proxy'] === true ? { proxy: true } : {}),
    });
  }
  return out;
}

function seedRows(artifact: unknown, lensSeed: string): LensSeedView[] {
  const attempts = asRecord(artifact)['attempts'];
  const rows: LensSeedView[] = [];
  if (Array.isArray(attempts)) {
    for (const item of attempts) {
      const attempt = asRecord(item);
      const seed = str(attempt['seed']);
      if (seed === undefined) continue;
      const profitable = attempt['profitable'] === true;
      const profitCents = num(attempt['profitCents']);
      const finalHash = str(attempt['finalHash']);
      rows.push({
        seed,
        label: profitable ? 'graded' : 'not graded',
        profitable,
        ...(profitCents === undefined ? {} : { profitCents }),
        ...(finalHash === undefined ? {} : { finalHash }),
        graded: profitable,
        ...(profitable
          ? {}
          : {
              reason:
                'marked not profitable in the artifact; the seed selector grades only profitable seeds',
            }),
      });
    }
  }
  if (lensSeed !== 'mixed' && !rows.some((row) => row.seed === lensSeed)) {
    rows.push({
      seed: lensSeed,
      label: 'published fixture seed',
      profitable: false,
      graded: false,
      reason:
        'the artifact records no profitability attempt for this seed; it is a relative-delta fixture',
    });
  }
  return rows;
}

function verdictsFor(entry: RecordedLens): LensVerdictView[] {
  const flagMatch = entry.pass === entry.deltaCents > 0;
  const hashesWellFormed =
    HASH_PATTERN.test(entry.carefulHash) &&
    HASH_PATTERN.test(entry.controlHash);
  const armsDiffer = entry.carefulHash !== entry.controlHash;
  return [
    {
      id: 'flag',
      label: 'Flag',
      recorded: String(entry.pass),
      recomputed: String(entry.deltaCents > 0),
      state: flagMatch ? 'match' : 'mismatch',
      detail: flagMatch
        ? 'the recorded pass flag agrees with the recorded delta sign'
        : 'the recorded pass flag disagrees with the recorded delta sign',
    },
    {
      id: 'sign',
      label: 'Sign',
      recorded: `${entry.deltaCents > 0 ? '+' : ''}${entry.deltaCents}`,
      state: 'unsupported',
      detail:
        'no claimed-mechanic corpus is published, so the delta sign cannot be checked against prose',
    },
    {
      id: 'hash',
      label: 'Hash',
      recorded: `${shortHash(entry.carefulHash)} / ${shortHash(entry.controlHash)}`,
      state: hashesWellFormed && armsDiffer ? 'not-replayed' : 'mismatch',
      detail: !hashesWellFormed
        ? 'a recorded terminal hash is not 64 lowercase hex characters'
        : !armsDiffer
          ? 'the two arms recorded the same terminal hash'
          : 'both hashes are well formed and the arms differ; no replay was run in this request',
    },
    {
      id: 'claim',
      label: 'Claim',
      recorded: 'none',
      state: 'unsupported',
      detail:
        'no curated document claim cites this entry; a claim with no artifact entry is unsupported, never true',
    },
  ];
}

/** Reconciles one artifact object; returns undefined when it carries no lenses. */
export function buildLensEvidence(
  artifact: unknown,
): LensEvidenceView | undefined {
  const recorded = recordedLenses(artifact);
  if (recorded.length === 0) return undefined;
  const groups = new Map<string, RecordedLens[]>();
  for (const entry of recorded) {
    const key = `${entry.carefulHash}:${entry.controlHash}`;
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  const pairs: LensArtifactPairView[] = [...groups.values()]
    .map((members) => {
      const first = members[0];
      if (first === undefined) throw new Error('empty lens pair group');
      return {
        pairId: pairIdOf(first.carefulHash, first.controlHash),
        carefulHash: first.carefulHash,
        controlHash: first.controlHash,
        lensIds: members.map((member) => member.lens),
        deltaCents: first.deltaCents,
        metric: first.metric,
        consistentDelta:
          new Set(members.map((member) => member.deltaCents)).size === 1,
      };
    })
    .sort(
      (left, right) =>
        right.lensIds.length - left.lensIds.length ||
        left.pairId.localeCompare(right.pairId),
    );
  const pairByKey = new Map(
    pairs.map((pair) => [`${pair.carefulHash}:${pair.controlHash}`, pair]),
  );
  const seedProfitability = new Map<string, boolean>();
  const attempts = asRecord(artifact)['attempts'];
  if (Array.isArray(attempts)) {
    for (const item of attempts) {
      const attempt = asRecord(item);
      const seed = str(attempt['seed']);
      const profitable = attempt['profitable'];
      if (seed !== undefined && typeof profitable === 'boolean') {
        seedProfitability.set(seed, profitable);
      }
    }
  }
  const entries: LensCardView[] = recorded.map((entry) => {
    const pair = pairByKey.get(`${entry.carefulHash}:${entry.controlHash}`);
    const duplicates = (pair?.lensIds ?? []).filter((id) => id !== entry.lens);
    const seedProfitable = seedProfitability.get(entry.seed);
    return {
      lens: entry.lens,
      seed: entry.seed,
      metric: entry.metric,
      deltaCents: entry.deltaCents,
      carefulHash: entry.carefulHash,
      controlHash: entry.controlHash,
      pass: entry.pass,
      ...(seedProfitable === undefined ? {} : { seedProfitable }),
      ...(entry.proxy === true ? { proxy: true } : {}),
      pairId: pairIdOf(entry.carefulHash, entry.controlHash),
      ...(duplicates.length === 0 ? {} : { duplicateLensIds: duplicates }),
      verdicts: verdictsFor(entry),
    };
  });
  const seedSet = new Set(recorded.map((entry) => entry.seed));
  const onlySeed = seedSet.size === 1 ? [...seedSet][0] : undefined;
  const publishedSeed = onlySeed ?? 'mixed';
  const metrics = new Map<string, number>();
  for (const entry of recorded) {
    metrics.set(entry.metric, (metrics.get(entry.metric) ?? 0) + 1);
  }
  const root = asRecord(artifact);
  const seedList = Array.isArray(root['seeds'])
    ? root['seeds'].filter((seed): seed is string => typeof seed === 'string')
    : [];
  return {
    artifactPath: LENS_ARTIFACT_PATH,
    generated: {
      kind: str(root['kind']) ?? 'unknown',
      schemaVersion: num(root['schemaVersion']) ?? 0,
      days: num(root['days']) ?? 0,
      seeds: seedList,
    },
    publishedSeed,
    seeds: seedRows(artifact, publishedSeed),
    entries,
    pairs,
    summary: {
      lenses: entries.length,
      uniquePairs: pairs.length,
      duplicateLenses: entries.filter(
        (entry) => entry.duplicateLensIds !== undefined,
      ).length,
      passCount: entries.filter((entry) => entry.pass).length,
      metrics: [...metrics.entries()]
        .map(([metric, count]) => ({ metric, count }))
        .sort((left, right) => left.metric.localeCompare(right.metric)),
      proxyCount: entries.filter((entry) => entry.proxy === true).length,
    },
    unpublished: [
      {
        field: 'Arm NAV and cash values',
        reason:
          'publishLensCounterfactual drops the arm values, so the recorded delta cannot be recomputed offline',
      },
      {
        field: 'Live replay',
        reason:
          'no lens replay route exists; the counterfactual runner is a CLI operation and a full set takes many minutes',
      },
      {
        field: 'Document claims',
        reason:
          'no curated claims corpus is published; a claim with no artifact entry is unsupported, never true',
      },
      {
        field: 'Per-lens seam',
        reason: 'the artifact records no seam string for a lens row',
      },
      {
        field: 'Mechanic direction',
        reason:
          'no claimed-mechanic prose is attached to a lens row, so the sign verdict stays unsupported',
      },
    ],
  };
}

/** Reads the committed artifact from the repository and reconciles it. */
export async function readLensEvidence(): Promise<
  LensEvidenceView | undefined
> {
  const artifact = await readJsonFile(join(repositoryRoot, LENS_ARTIFACT_PATH));
  return artifact === undefined ? undefined : buildLensEvidence(artifact);
}
