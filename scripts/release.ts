/** Runs the local dry-run release gate without publishing any artifact. */
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ERRATA_VERSION_POLICY,
  requiresRerunForRuleChange,
} from '../src/farmbench/validity/errata.ts';
import { assertExploitBotCoverage } from '../src/farmbench/validity/exploits.ts';
import { assertMetamorphicCoverage } from '../src/farmbench/validity/metamorphic.ts';
import {
  ENGINE_VERSION,
  SCHEMA_VERSION,
  VERSION,
} from '../src/farmbench/version.ts';

const CALIBRATION_EVIDENCE_ARTIFACT = 'dist/calibration-evidence.json';
const VALIDITY_EVIDENCE_INPUT = 'dist/validity-evidence-input.json';
const VALIDITY_COLLECTION_ARTIFACT = 'dist/validity-evidence-collection.json';
const VALIDITY_EVIDENCE_ARTIFACT = 'dist/validity-evidence.json';
const NIGHTLY_REPORT_ARTIFACT = 'dist/nightly-report.json';
const VALIDITY_EVIDENCE_STEP = 'validity-gates';

export interface ReleaseCommand {
  readonly name: string;
  readonly command: readonly string[];
}

export interface ReleaseCommandResult extends ReleaseCommand {
  readonly exitCode: number;
}

export interface ReleaseWorkflowResult {
  readonly ok: boolean;
  readonly dryRun: true;
  readonly version: string;
  readonly revision: string;
  readonly results: readonly ReleaseCommandResult[];
  /** First gate that returned non-zero, when the workflow stopped early. */
  readonly blockedBy?: string;
  readonly rerun?: {
    readonly required: boolean;
    readonly freshRunIds: readonly string[];
    readonly staleRunIds: readonly string[];
  };
}

export interface ReleaseRerunManifest {
  readonly runId: string;
  readonly seed?: string;
  readonly baseSeed?: string;
  readonly runNumber?: number;
  readonly rulesHash?: string;
}

export interface ReleaseRerunEvidence {
  readonly changedRules: readonly string[];
  readonly committedRulesHash?: string;
  readonly manifests: readonly ReleaseRerunManifest[];
}

export interface ReleaseRerunDecision {
  readonly required: boolean;
  readonly fresh: readonly ReleaseRerunManifest[];
  readonly stale: readonly ReleaseRerunManifest[];
  readonly pass: boolean;
}

export const RULE_CHANGE_RERUN_GATE = 'rule-change-rerun';

export function evaluateRuleChangeRerun(
  evidence: ReleaseRerunEvidence,
): ReleaseRerunDecision {
  const required =
    ERRATA_VERSION_POLICY.requiresRerunForRuleChange &&
    requiresRerunForRuleChange(evidence.changedRules);
  if (!required) {
    return {
      required: false,
      fresh: evidence.manifests,
      stale: [],
      pass: true,
    };
  }
  const isFresh = (manifest: ReleaseRerunManifest): boolean => {
    const seed = manifest.baseSeed ?? manifest.seed;
    if (seed === undefined || seed.length === 0) {
      return false;
    }
    return (
      (evidence.committedRulesHash !== undefined &&
        manifest.rulesHash === evidence.committedRulesHash) ||
      (manifest.runNumber !== undefined && manifest.runNumber > 1)
    );
  };
  const fresh = evidence.manifests.filter(isFresh);
  const stale = evidence.manifests.filter((manifest) => !isFresh(manifest));
  return { required: true, fresh, stale, pass: fresh.length > 0 };
}

/** Ordered pre-release checks: validity/baseline, goldens, integrity, smoke. */
export const RELEASE_COMMANDS: readonly ReleaseCommand[] = [
  { name: 'release-metadata', command: ['bun', 'scripts/release-check.ts'] },
  { name: 'security', command: ['bun', 'scripts/check-security.ts'] },
  { name: 'types', command: ['bun', 'run', 'types'] },
  { name: 'lint', command: ['bun', 'run', 'lint'] },
  {
    name: 'helper-callers',
    command: ['bun', 'scripts/check-helper-callers.ts'],
  },
  { name: 'architecture', command: ['bun', 'run', 'arch'] },
  { name: 'catalog', command: ['bun', 'run', 'catalog'] },
  {
    name: 'calibration-report',
    command: [
      'bun',
      'run',
      'calibration:report',
      '--',
      '--evidence-out',
      CALIBRATION_EVIDENCE_ARTIFACT,
    ],
  },
  {
    name: VALIDITY_EVIDENCE_STEP,
    command: [
      'bun',
      'run',
      'validity:gates',
      '--',
      '--collect',
      '--base',
      VALIDITY_EVIDENCE_INPUT,
      '--calibration-evidence',
      CALIBRATION_EVIDENCE_ARTIFACT,
      '--baseline',
      'committed',
      '--out',
      VALIDITY_COLLECTION_ARTIFACT,
    ],
  },
  {
    name: 'validity-publish',
    command: [
      'bun',
      'run',
      'farmbench',
      '--',
      'publish',
      '--evidence',
      VALIDITY_EVIDENCE_ARTIFACT,
    ],
  },
  {
    name: 'nightly-gate',
    command: [
      'bun',
      'run',
      'validity:gates',
      '--',
      '--nightly',
      '--require-minimums',
      '--out',
      NIGHTLY_REPORT_ARTIFACT,
    ],
  },
  { name: 'reference-check', command: ['bun', 'run', 'reference:check'] },
  { name: 'golden', command: ['bun', 'test', 'tests/golden'] },
  { name: 'cli-help', command: ['bun', 'run', 'farmbench', '--', '--help'] },
  {
    name: 'smoke',
    command: ['bun', 'run', 'farmbench', 'smoke', '--seed', '1'],
  },
];

/** Executes the release sequence with an injectable command runner for tests. */
export async function runReleaseWorkflow(
  options: {
    readonly cwd?: string;
    readonly execute?: (command: readonly string[]) => Promise<number>;
    readonly write?: (line: string) => void;
    readonly changedRules?: readonly string[];
    readonly committedRulesHash?: string;
    readonly manifests?: readonly ReleaseRerunManifest[];
    readonly rerun?: ReleaseRerunEvidence;
  } = {},
): Promise<ReleaseWorkflowResult> {
  assertMetamorphicCoverage();
  assertExploitBotCoverage();
  const cwd = options.cwd ?? process.cwd();
  const write = options.write ?? ((line: string) => console.log(line));
  const execute =
    options.execute ??
    (async (command: readonly string[]) => {
      const child = Bun.spawn([...command], {
        cwd,
        stdout: 'inherit',
        stderr: 'inherit',
      });
      return child.exited;
    });
  const rerunEvidence =
    options.rerun ??
    (options.changedRules === undefined
      ? undefined
      : {
          changedRules: options.changedRules,
          ...(options.committedRulesHash === undefined
            ? {}
            : { committedRulesHash: options.committedRulesHash }),
          manifests: options.manifests ?? [],
        });
  const rerun =
    rerunEvidence === undefined
      ? undefined
      : evaluateRuleChangeRerun(rerunEvidence);
  const rerunSummary =
    rerun === undefined
      ? undefined
      : {
          required: rerun.required,
          freshRunIds: rerun.fresh.map((manifest) => manifest.runId),
          staleRunIds: rerun.stale.map((manifest) => manifest.runId),
        };
  const results: ReleaseCommandResult[] = [];
  let blockedBy: string | undefined;
  if (rerun !== undefined && !rerun.pass) {
    write(`release: ${RULE_CHANGE_RERUN_GATE}`);
    blockedBy = RULE_CHANGE_RERUN_GATE;
  } else {
    for (const step of RELEASE_COMMANDS) {
      write(`release: ${step.name}`);
      const exitCode = await execute(step.command);
      results.push({ ...step, exitCode });
      if (exitCode !== 0) {
        blockedBy = step.name;
        break;
      }
      if (step.name === VALIDITY_EVIDENCE_STEP) {
        await flattenValidityEvidence(cwd);
      }
    }
  }
  const revision = await readRevision(cwd);
  const result: ReleaseWorkflowResult = {
    ok: blockedBy === undefined && results.length === RELEASE_COMMANDS.length,
    dryRun: true,
    version: VERSION,
    revision,
    results,
    ...(blockedBy === undefined ? {} : { blockedBy }),
    ...(rerunSummary === undefined ? {} : { rerun: rerunSummary }),
  };
  await writeReleaseJson(cwd, result);
  return result;
}

async function flattenValidityEvidence(cwd: string): Promise<void> {
  const collection = await readJsonObject(
    join(cwd, VALIDITY_COLLECTION_ARTIFACT),
  );
  const evidence = collection?.['evidence'];
  if (
    evidence === null ||
    typeof evidence !== 'object' ||
    Array.isArray(evidence)
  ) {
    return;
  }
  await mkdir(join(cwd, 'dist'), { recursive: true });
  await Bun.write(
    join(cwd, VALIDITY_EVIDENCE_ARTIFACT),
    JSON.stringify(evidence, null, 2),
  );
}

async function readJsonObject(
  path: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    const parsed: unknown = JSON.parse(await Bun.file(path).text());
    return parsed !== null &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Read revision. */
async function readRevision(cwd: string): Promise<string> {
  try {
    const child = Bun.spawn(['git', 'rev-parse', 'HEAD'], {
      cwd,
      stdout: 'pipe',
      stderr: 'ignore',
    });
    const text = (await new Response(child.stdout).text()).trim();
    return text.length > 0 ? text : 'unknown';
  } catch {
    return 'unknown';
  }
}

/** Write release json. */
async function writeReleaseJson(
  cwd: string,
  result: ReleaseWorkflowResult,
): Promise<void> {
  const lockHash = await Bun.file(join(cwd, 'bun.lock'))
    .arrayBuffer()
    .then((buffer) =>
      new Bun.CryptoHasher('sha256')
        .update(new Uint8Array(buffer))
        .digest('hex'),
    )
    .catch(() => 'unknown');
  const collection = await readJsonObject(
    join(cwd, VALIDITY_COLLECTION_ARTIFACT),
  );
  const publishable =
    collection !== undefined && collection['publishable'] === true;
  if (!publishable) {
    console.log(
      'Release is not publishable; dist/release.json was not written.',
    );
    return;
  }
  const nightly = await readJsonObject(join(cwd, NIGHTLY_REPORT_ARTIFACT));
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    version: result.version,
    revision: result.revision,
    lockfileSha256: lockHash,
    generatedAt: new Date().toISOString(),
    dryRun: true,
    checks: result.results.map((step) => ({
      name: step.name,
      exitCode: step.exitCode,
    })),
    ...(result.blockedBy === undefined ? {} : { blockedBy: result.blockedBy }),
    ...(result.rerun === undefined ? {} : { ruleChangeRerun: result.rerun }),
    ...(collection === undefined
      ? {}
      : {
          validity: {
            publishable: collection['publishable'] ?? false,
            verifiersSatisfied: collection['verifiersSatisfied'] ?? false,
            missing: collection['missing'] ?? [],
            report: collection['report'] ?? {},
          },
          ...(collection['baselineGate'] === undefined
            ? {}
            : { baselineGate: collection['baselineGate'] }),
        }),
    ...(nightly === undefined
      ? {}
      : {
          nightly: {
            blocked: nightly['blocked'] ?? true,
            reportHash: nightly['reportHash'] ?? '',
          },
        }),
  };
  await mkdir(join(cwd, 'dist'), { recursive: true });
  await Bun.write(
    join(cwd, 'dist', 'release.json'),
    JSON.stringify(payload, null, 2),
  );
  console.log('Wrote dist/release.json (dry run; nothing published).');
}

if (import.meta.main) {
  const result = await runReleaseWorkflow();
  if (!result.ok) {
    throw new Error('Release dry run failed.');
  }
  const version = JSON.parse(await readFile('package.json', 'utf8')) as {
    version?: string;
  };
  console.log(`Release dry run passed for ${version.version ?? VERSION}.`);
}
