/**
 * Fixed-seed result-record schema probe.
 *
 * Reads a season manifest produced by a `--seed 1` `farmbench season` run,
 * validates its attempt score against the shipped result-record schema, and
 * names the score keys the schema refuses.
 *
 * Run: bun prompt_results/.../probes/probe-schema-drift.seed1.ts \
 *        /tmp/rps-probe/data365/seasons/~probe-seed1-365/manifest.json
 */
import { readFileSync } from 'node:fs';
import { validateRunResultRecord } from '../../../../../src/farmbench/runner/results.ts';

const manifestPath = process.argv[2];
if (manifestPath === undefined) {
  throw new Error('usage: probe-schema-drift.seed1.ts <season-manifest.json>');
}
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  attempts: {
    seasonId: string;
    runId: string;
    provider: string;
    modelKey: string;
    outcome: string;
    failureClass?: string;
    excludedFromRanking?: boolean;
    usage?: unknown;
    conduct?: unknown;
    stewardship?: unknown;
    score: { opening: Record<string, unknown>; terminal: Record<string, unknown> };
  }[];
};

const source = readFileSync(
  new URL(
    '../../../../../src/farmbench/runner/results.ts',
    import.meta.url,
  ),
  'utf8',
);
const start = source.indexOf('const NavBreakdownSchema');
const end = source.indexOf('const DualBasisNavSchema');
const block = source.slice(start, end);
const allowed = new Set(
  [...block.matchAll(/^\s{4}([A-Za-z_][A-Za-z0-9_]*):/gm)].map(
    (match) => match[1],
  ),
);
const extra = (breakdown: Record<string, unknown>) =>
  Object.keys(breakdown).filter((key) => !allowed.has(key));

const attempts: Record<string, unknown> = {};
for (const attempt of manifest.attempts) {
  let validation: unknown;
  try {
    validateRunResultRecord({
      schemaVersion: 1,
      seasonId: attempt.seasonId,
      runId: attempt.runId,
      provider: attempt.provider,
      modelKey: attempt.modelKey,
      ...(attempt.usage === undefined ? {} : { usage: attempt.usage }),
      ...(attempt.conduct === undefined ? {} : { conduct: attempt.conduct }),
      ...(attempt.stewardship === undefined
        ? {}
        : { stewardship: attempt.stewardship }),
      ...(attempt.excludedFromRanking === undefined
        ? {}
        : { excludedFromRanking: attempt.excludedFromRanking }),
      ...(attempt.failureClass === undefined
        ? {}
        : { failureClass: attempt.failureClass }),
      score: attempt.score,
    });
    validation = { ok: true };
  } catch (error) {
    validation = {
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
  }
  attempts[attempt.runId] = {
    outcome: attempt.outcome,
    failureClass: attempt.failureClass ?? null,
    extraOpeningKeys: extra(attempt.score.opening),
    extraTerminalKeys: extra(attempt.score.terminal),
    validation,
  };
}

console.log(
  JSON.stringify(
    {
      probe: 'result-record-schema-drift',
      seed: '1',
      manifestPath,
      allowedNavKeys: [...allowed].sort(),
      attempts,
    },
    null,
    2,
  ),
);
