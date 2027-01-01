/** Runs the local dry-run release gate without publishing any artifact. */
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { evaluateRuleChangeRerun as evaluateErrataRuleChangeRerun } from '../src/farmbench/validity/errata.ts';
import { assertExploitBotCoverage } from '../src/farmbench/validity/exploits.ts';
import { assertExecutedMetamorphicCoverage } from '../src/farmbench/validity/metamorphic.ts';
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
/** Committed drift pin the release nightly must reproduce. */
const NIGHTLY_BASELINE_PIN = 'docs/reference/nightly-baseline.json';
/** Master seed the committed nightly baseline was generated with. */
const NIGHTLY_MASTER_SEED = 'nightly';
const VALIDITY_EVIDENCE_STEP = 'validity-gates';

/**
 * Optional season artifacts for the validity steps. Supplied by the operator
 * through the environment (never invented here): without a board, attempts
 * manifest and season seed the publish gate cannot approve, so the release
 * invocation must be able to carry the ones the season produced.
 */
function releaseSeasonArgs(
  includeBoard = false,
  environment: NodeJS.ProcessEnv = process.env,
): readonly string[] {
  const args: string[] = [];
  if (includeBoard) {
    const board = environment['FARMBENCH_RELEASE_BOARD'];
    if (board !== undefined && board.length > 0) args.push('--board', board);
    const attempts = environment['FARMBENCH_RELEASE_ATTEMPTS'];
    if (attempts !== undefined && attempts.length > 0) {
      args.push('--attempts', attempts);
    }
  }
  const seasonSeed = environment['FARMBENCH_SEASON_SEED'];
  if (seasonSeed !== undefined && seasonSeed.length > 0) {
    args.push('--season-seed', seasonSeed);
  }
  const archiveDirs = environment['FARMBENCH_RELEASE_ARCHIVE_DIR'];
  if (archiveDirs !== undefined && archiveDirs.length > 0) {
    for (const entry of archiveDirs.split(',')) {
      if (entry.length > 0) args.push('--archive-dir', entry);
    }
  }
  return args;
}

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
  /** Performance failures that named the block when `blockedBy` is `performance`. */
  readonly performance?: {
    readonly pass: boolean;
    readonly failures: readonly string[];
  };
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
  readonly engineBuildHash?: string;
}

export interface ReleaseRerunEvidence {
  readonly changedRules: readonly string[];
  readonly currentEngineBuildHash?: string;
  readonly committedRulesHash?: string;
  readonly manifests: readonly ReleaseRerunManifest[];
}

export interface LastSuccessfulRelease {
  readonly version: string;
  readonly engineVersion: string;
  readonly revision: string;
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
  // The decision is owned by validity/errata.ts so the publication gate and
  // the release wrapper cannot diverge; this wrapper preserves the script API.
  return evaluateErrataRuleChangeRerun(evidence);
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
      // Emit the V8 artifact only: the band/registry verdict is recomputed by
      // the V8 validity gate in the collection step, so this step must not
      // stop the workflow on a blocked calibration before that gate runs.
      '--evidence-only',
      '--evidence-out',
      CALIBRATION_EVIDENCE_ARTIFACT,
    ],
  },
  {
    // The nightly gate owns the 20,000-example sweep and pins its artifact
    // against the committed baseline: a drift in report or seed-set hash
    // blocks the release, not only a hard invariant failure.
    name: 'nightly-gate',
    command: [
      'bun',
      'run',
      'validity:gates',
      '--',
      '--nightly',
      '--master-seed',
      NIGHTLY_MASTER_SEED,
      '--require-minimums',
      '--check',
      NIGHTLY_BASELINE_PIN,
      '--out',
      NIGHTLY_REPORT_ARTIFACT,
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
      // Consume the artifact the nightly gate already wrote instead of paying
      // for the sweep twice: the collector re-derives its report hash.
      '--nightly-artifact',
      NIGHTLY_REPORT_ARTIFACT,
      // V10 needs both the submitted board and the sealed attempts manifest
      // here: the collection recomputes the ranked sample itself instead of
      // trusting the evidence file, so the release step must carry them.
      ...releaseSeasonArgs(true),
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
      '--baseline',
      'committed',
      '--collect-harness',
      ...releaseSeasonArgs(true),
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
  assertExecutedMetamorphicCoverage();
  await assertExploitBotCoverage({ requireExecuted: true });
  const cwd = options.cwd ?? process.cwd();
  const revision = await readRevision(cwd);
  const lockHash = await readLockfileSha256(cwd);
  const releaseManifest = await readJsonObject(
    join(cwd, 'release-manifest.json'),
  );
  if (releaseManifest === undefined) {
    throw new Error('release-manifest.json is missing or invalid');
  }
  const previousRelease = parseLastSuccessfulRelease(
    releaseManifest['lastSuccessfulRelease'],
  );
  const changedRuleFiles =
    previousRelease === undefined
      ? []
      : await readChangedRuleFiles(cwd, previousRelease.revision, revision);
  const engineVersionChanged =
    previousRelease !== undefined &&
    previousRelease.engineVersion !== ENGINE_VERSION;
  const engineBuildChanged =
    engineVersionChanged || changedRuleFiles.length > 0;
  const engineVersionNotBumped =
    changedRuleFiles.length > 0 && !engineVersionChanged;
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
  const suppliedRerunEvidence =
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
  const rerunEvidence =
    suppliedRerunEvidence === undefined && !engineBuildChanged
      ? undefined
      : {
          changedRules: [
            ...new Set([
              ...(suppliedRerunEvidence?.changedRules ?? []),
              ...(engineBuildChanged ? ['engine_build'] : []),
            ]),
          ],
          currentEngineBuildHash: ENGINE_VERSION,
          ...(suppliedRerunEvidence?.committedRulesHash === undefined
            ? {}
            : {
                committedRulesHash: suppliedRerunEvidence.committedRulesHash,
              }),
          manifests: suppliedRerunEvidence?.manifests ?? [],
        };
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
  if (engineVersionNotBumped) {
    write('release: engine-version-not-bumped');
    blockedBy = 'engine-version-not-bumped';
  } else if (rerun !== undefined && !rerun.pass) {
    write(`release: ${RULE_CHANGE_RERUN_GATE}`);
    blockedBy = RULE_CHANGE_RERUN_GATE;
  } else {
    for (const step of RELEASE_COMMANDS) {
      write(`release: ${step.name}`);
      const exitCode = await execute(await resolveReleaseCommand(step, cwd));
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
  const validityCollection = await readJsonObject(
    join(cwd, VALIDITY_COLLECTION_ARTIFACT),
  );
  const collectionPerformance = readCollectionPerformance(validityCollection);
  if (
    blockedBy === VALIDITY_EVIDENCE_STEP &&
    collectionPerformance !== undefined &&
    !collectionPerformance.pass
  ) {
    // A performance breach is the reason the collection step failed: name it
    // so the release verdict carries the failing label and observed/limit.
    blockedBy = 'performance';
  }
  if (
    blockedBy === undefined &&
    results.length === RELEASE_COMMANDS.length &&
    validityCollection?.['publishable'] !== true
  ) {
    blockedBy = 'release-evidence';
  }
  const result: ReleaseWorkflowResult = {
    ok: blockedBy === undefined && results.length === RELEASE_COMMANDS.length,
    dryRun: true,
    version: VERSION,
    revision,
    results,
    ...(blockedBy === undefined ? {} : { blockedBy }),
    ...(collectionPerformance === undefined
      ? {}
      : { performance: collectionPerformance }),
    ...(rerunSummary === undefined ? {} : { rerun: rerunSummary }),
  };
  const wroteReleaseArtifact = await writeReleaseJson(cwd, result, lockHash);
  if (result.ok && wroteReleaseArtifact) {
    await writeLastSuccessfulRelease(cwd, {
      version: result.version,
      engineVersion: ENGINE_VERSION,
      revision,
    });
  }
  return result;
}

/**
 * Supplies the operator-authored validity input only when it exists. Without
 * the file the collection still runs and reports the absent strict sections
 * instead of stopping on an unreadable path.
 */
async function resolveReleaseCommand(
  step: ReleaseCommand,
  cwd: string,
): Promise<readonly string[]> {
  if (step.name !== VALIDITY_EVIDENCE_STEP) return step.command;
  const baseIndex = step.command.indexOf('--base');
  const basePath = baseIndex < 0 ? undefined : step.command[baseIndex + 1];
  if (basePath === undefined) return step.command;
  if (await Bun.file(join(cwd, basePath)).exists()) return step.command;
  return step.command.filter(
    (_, index) => index !== baseIndex && index !== baseIndex + 1,
  );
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
  const file = Bun.file(path);
  if (!(await file.exists())) return undefined;
  const parsed: unknown = JSON.parse(await file.text());
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : undefined;
}

/**
 * Reads the performance verdict out of the validity-evidence collection so a
 * budget or p95 breach is named in the release verdict instead of hiding
 * behind a generic `validity-gates` blocker.
 */
function readCollectionPerformance(
  collection: Record<string, unknown> | undefined,
):
  | { readonly pass: boolean; readonly failures: readonly string[] }
  | undefined {
  if (collection === undefined) return undefined;
  const suite = collection['performance'];
  const parity = collection['performanceParity'];
  if (
    suite === null ||
    typeof suite !== 'object' ||
    Array.isArray(suite) ||
    parity === null ||
    typeof parity !== 'object' ||
    Array.isArray(parity)
  ) {
    return undefined;
  }
  const suiteRecord = suite as Record<string, unknown>;
  const parityRecord = parity as Record<string, unknown>;
  const strings = (value: unknown): readonly string[] =>
    Array.isArray(value)
      ? value.filter((entry): entry is string => typeof entry === 'string')
      : [];
  return {
    pass: suiteRecord['pass'] === true && parityRecord['pass'] === true,
    failures: [
      ...strings(suiteRecord['failures']),
      ...strings(parityRecord['failures']),
    ],
  };
}

/** Reads and validates the pinned successful-release record when present. */
function parseLastSuccessfulRelease(
  value: unknown,
): LastSuccessfulRelease | undefined {
  if (value === undefined) return undefined;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(
      'release-manifest.json lastSuccessfulRelease is invalid',
    );
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record['version'] !== 'string' ||
    record['version'].length === 0 ||
    typeof record['engineVersion'] !== 'string' ||
    record['engineVersion'].length === 0 ||
    typeof record['revision'] !== 'string' ||
    !/^[0-9a-f]{40,64}$/i.test(record['revision'])
  ) {
    throw new TypeError(
      'release-manifest.json lastSuccessfulRelease is invalid',
    );
  }
  return {
    version: record['version'],
    engineVersion: record['engineVersion'],
    revision: record['revision'],
  };
}

/** Reads the current revision and refuses to publish dirty-tree provenance. */
async function readRevision(cwd: string): Promise<string> {
  const status = await runGit(cwd, [
    'status',
    '--porcelain',
    '--untracked-files=normal',
  ]);
  if (status.length > 0) {
    const dirtyPaths = status
      .split(/\r?\n/)
      .map((line) => line.slice(3).trim())
      .filter((path) => path.length > 0);
    throw new Error(
      `release provenance requires a clean working tree; commit or stash these paths (or run the release from a clean worktree): ${dirtyPaths.join(', ')}`,
    );
  }
  const revision = await runGit(cwd, ['rev-parse', '--verify', 'HEAD']);
  if (!/^[0-9a-f]{40,64}$/i.test(revision)) {
    throw new Error('git returned an invalid release revision');
  }
  return revision;
}

async function runGit(cwd: string, args: readonly string[]): Promise<string> {
  const child = Bun.spawn(['git', ...args], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  if (exitCode !== 0) {
    throw new Error(
      `git ${args.join(' ')} failed: ${stderr.trim() || `exit code ${exitCode}`}`,
    );
  }
  return stdout.trim();
}

async function readChangedRuleFiles(
  cwd: string,
  previousRevision: string,
  currentRevision: string,
): Promise<string[]> {
  const changedFiles = await runGit(cwd, [
    'diff',
    '--name-only',
    `${previousRevision}..${currentRevision}`,
    '--',
    'src/farmbench',
  ]);
  return changedFiles.length === 0 ? [] : changedFiles.split(/\r?\n/);
}

async function readLockfileSha256(cwd: string): Promise<string> {
  const lockfile = await Bun.file(join(cwd, 'bun.lock')).arrayBuffer();
  return new Bun.CryptoHasher('sha256')
    .update(new Uint8Array(lockfile))
    .digest('hex');
}

/** Write release json. */
async function writeReleaseJson(
  cwd: string,
  result: ReleaseWorkflowResult,
  lockHash: string,
): Promise<boolean> {
  const collection = await readJsonObject(
    join(cwd, VALIDITY_COLLECTION_ARTIFACT),
  );
  const publishable =
    collection !== undefined && collection['publishable'] === true;
  const nightly = await readJsonObject(join(cwd, NIGHTLY_REPORT_ARTIFACT));
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    version: result.version,
    revision: result.revision,
    engineBuildHash: ENGINE_VERSION,
    lockfileSha256: lockHash,
    ok: result.ok,
    // A blocked release still writes its evidence so a reviewer can see which
    // step failed and what the nightly gate reported.
    publishable,
    ...(publishable
      ? {}
      : {
          blockedReason:
            result.blockedBy === undefined
              ? 'validity-collection-not-publishable'
              : `blocked-by:${result.blockedBy}`,
        }),
    ...(result.ok
      ? {
          lastSuccessfulRelease: {
            version: result.version,
            engineVersion: ENGINE_VERSION,
            revision: result.revision,
          },
        }
      : {}),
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
            ...(collection['coverageContract'] === undefined
              ? {}
              : { coverageContract: collection['coverageContract'] }),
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
            seedSetHash: nightly['seedSetHash'] ?? '',
            examples: nightly['examples'] ?? 0,
            driverSampleCount: nightly['driverSampleCount'] ?? 0,
            driversSampled: nightly['driversSampled'] ?? [],
            horizonsSampled: nightly['horizonsSampled'] ?? [],
            yearDriversIncluded: nightly['yearDriversIncluded'] ?? false,
            belowMinimums: nightly['belowMinimums'] ?? true,
            baselineMatched:
              (nightly['artifactCheck'] as { matched?: unknown } | undefined)
                ?.matched === true,
          },
        }),
  };
  await mkdir(join(cwd, 'dist'), { recursive: true });
  await Bun.write(
    join(cwd, 'dist', 'release.json'),
    JSON.stringify(payload, null, 2),
  );
  console.log(
    publishable
      ? 'Wrote dist/release.json (dry run; nothing published).'
      : `Wrote blocked dist/release.json (blockedBy: ${result.blockedBy ?? 'validity-collection-not-publishable'}).`,
  );
  return publishable;
}

async function writeLastSuccessfulRelease(
  cwd: string,
  baseline: LastSuccessfulRelease,
): Promise<void> {
  const path = join(cwd, 'release-manifest.json');
  const manifest = await readJsonObject(path);
  if (manifest === undefined) {
    throw new Error(
      'cannot pin release baseline: release-manifest.json is invalid',
    );
  }
  await Bun.write(
    path,
    `${JSON.stringify(
      { ...manifest, lastSuccessfulRelease: baseline },
      null,
      2,
    )}\n`,
  );
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const evidenceIndex = args.indexOf('--rerun-evidence');
  let rerun: ReleaseRerunEvidence | undefined;
  if (evidenceIndex >= 0) {
    const evidencePath = args[evidenceIndex + 1];
    if (evidencePath === undefined || evidencePath.startsWith('--')) {
      throw new Error('--rerun-evidence requires a JSON file path');
    }
    const parsed = await readJsonObject(evidencePath);
    if (parsed === undefined) {
      throw new Error(`rerun evidence ${evidencePath} is missing or invalid`);
    }
    rerun = parseRerunEvidence(parsed);
  }
  const result = await runReleaseWorkflow(rerun === undefined ? {} : { rerun });
  if (!result.ok) {
    throw new Error('Release dry run failed.');
  }
  const version = JSON.parse(await readFile('package.json', 'utf8')) as {
    version?: string;
  };
  console.log(`Release dry run passed for ${version.version ?? VERSION}.`);
}

function parseRerunEvidence(
  value: Record<string, unknown>,
): ReleaseRerunEvidence {
  const changedRules = value['changedRules'];
  const manifests = value['manifests'];
  const committedRulesHash = value['committedRulesHash'];
  if (
    !Array.isArray(changedRules) ||
    changedRules.some(
      (rule) => typeof rule !== 'string' || rule.trim().length === 0,
    ) ||
    !Array.isArray(manifests)
  ) {
    throw new TypeError(
      'rerun evidence must contain changedRules and manifests arrays',
    );
  }
  const parsedManifests: ReleaseRerunManifest[] = manifests.map(
    (manifest): ReleaseRerunManifest => {
      if (
        manifest === null ||
        typeof manifest !== 'object' ||
        Array.isArray(manifest)
      ) {
        throw new TypeError('rerun evidence contains an invalid manifest');
      }
      const record = manifest as Record<string, unknown>;
      const runId = record['runId'];
      const seed = record['seed'];
      const baseSeed = record['baseSeed'];
      const runNumber = record['runNumber'];
      const rulesHash = record['rulesHash'];
      const engineBuildHash = record['engineBuildHash'];
      if (
        typeof runId !== 'string' ||
        runId.trim().length === 0 ||
        (seed !== undefined && typeof seed !== 'string') ||
        (baseSeed !== undefined && typeof baseSeed !== 'string') ||
        (runNumber !== undefined &&
          (typeof runNumber !== 'number' ||
            !Number.isSafeInteger(runNumber))) ||
        (rulesHash !== undefined && typeof rulesHash !== 'string') ||
        (engineBuildHash !== undefined && typeof engineBuildHash !== 'string')
      ) {
        throw new TypeError('rerun evidence contains an invalid manifest');
      }
      return {
        runId,
        ...(seed === undefined ? {} : { seed }),
        ...(baseSeed === undefined ? {} : { baseSeed }),
        ...(runNumber === undefined ? {} : { runNumber }),
        ...(rulesHash === undefined ? {} : { rulesHash }),
        ...(engineBuildHash === undefined ? {} : { engineBuildHash }),
      };
    },
  );
  if (
    committedRulesHash !== undefined &&
    (typeof committedRulesHash !== 'string' ||
      committedRulesHash.trim().length === 0)
  ) {
    throw new TypeError('rerun evidence committedRulesHash must be non-empty');
  }
  return {
    changedRules,
    manifests: parsedManifests,
    ...(committedRulesHash === undefined ? {} : { committedRulesHash }),
  };
}
