/** Verifies release metadata, required quality commands, and changelog policy. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  COVERAGE_CONTRACT_FINGERPRINT,
  coverageContractFingerprint,
} from '../src/farmbench/validity/coverage-pin.ts';
import { EXPLOIT_BOT_IDS } from '../src/farmbench/validity/exploits.ts';
import { REQUIRED_METAMORPHIC_IDS } from '../src/farmbench/validity/metamorphic.ts';
import {
  ENGINE_VERSION,
  SCHEMA_VERSION,
  VERSION,
} from '../src/farmbench/version.ts';
import { RELEASE_COMMANDS } from './release.ts';

export interface ReleaseCheckResult {
  readonly ok: boolean;
  readonly failures: readonly string[];
}

const REQUIRED_SCRIPTS = [
  'check',
  'lint',
  'types',
  'arch',
  'test',
  'catalog',
  'realities:check',
  'security',
  'validity:gates',
  'checklist:check',
  'methodology:check',
] as const;

/** Runs release consistency checks without publishing or mutating metadata. */
export async function runReleaseCheck(
  root = process.cwd(),
): Promise<ReleaseCheckResult> {
  const failures: string[] = [];
  const packageJson = await readJson(join(root, 'package.json'));
  const manifest = await readJson(join(root, 'release-manifest.json'));
  const version = packageJson['version'];
  if (typeof version !== 'string' || version.length === 0) {
    failures.push('package.json has no version');
  } else if (version !== VERSION) {
    failures.push(
      `package.json version ${version} does not match src version ${VERSION}`,
    );
  }
  if (manifest['version'] !== packageJson['version']) {
    failures.push(
      `release-manifest.json version ${String(manifest['version'])} does not match package.json ${String(packageJson['version'])}`,
    );
  }
  if (manifest['engineVersion'] !== ENGINE_VERSION) {
    failures.push('release-manifest.json engineVersion does not match engine');
  }
  if (manifest['schemaVersion'] !== SCHEMA_VERSION) {
    failures.push('release-manifest.json schemaVersion does not match engine');
  }
  if (
    typeof manifest['generatedAt'] !== 'string' ||
    Number.isNaN(Date.parse(manifest['generatedAt']))
  ) {
    failures.push('release-manifest.json generatedAt is not a valid date');
  }
  const baseline = manifest['lastSuccessfulRelease'];
  if (baseline !== undefined) {
    const pinned = asRecord(baseline);
    if (
      typeof pinned['version'] !== 'string' ||
      pinned['version'].length === 0 ||
      typeof pinned['engineVersion'] !== 'string' ||
      pinned['engineVersion'].length === 0 ||
      typeof pinned['revision'] !== 'string' ||
      !/^[0-9a-f]{40,64}$/i.test(pinned['revision'])
    ) {
      failures.push(
        'release-manifest.json lastSuccessfulRelease must pin version, engineVersion, and a git revision',
      );
    }
  }
  const coveragePin = asRecord(manifest['coverageContract']);
  if (
    coveragePin['exploitBots'] !== EXPLOIT_BOT_IDS.length ||
    coveragePin['metamorphicRelations'] !== REQUIRED_METAMORPHIC_IDS.length ||
    coveragePin['fingerprint'] !== COVERAGE_CONTRACT_FINGERPRINT ||
    coveragePin['fingerprint'] !==
      coverageContractFingerprint({
        exploitBots: EXPLOIT_BOT_IDS,
        metamorphicRelations: REQUIRED_METAMORPHIC_IDS,
      })
  ) {
    failures.push(
      'release-manifest.json coverageContract must pin the live exploit-bot and metamorphic relation contract',
    );
  }
  const scripts = asRecord(packageJson['scripts']);
  for (const script of REQUIRED_SCRIPTS) {
    if (typeof scripts[script] !== 'string') {
      failures.push(`package.json is missing required script ${script}`);
    }
  }
  const validityIndex = RELEASE_COMMANDS.findIndex(
    (step) => step.name === 'validity-gates',
  );
  const goldenIndex = RELEASE_COMMANDS.findIndex(
    (step) => step.name === 'golden',
  );
  if (
    validityIndex < 0 ||
    goldenIndex < 0 ||
    validityIndex >= goldenIndex ||
    !RELEASE_COMMANDS[validityIndex]?.command.includes('--baseline')
  ) {
    failures.push(
      'release workflow must run validity-gates with --baseline before golden',
    );
  }
  const changelog = await readFile(join(root, 'CHANGELOG.md'), 'utf8');
  if (!/^## Unreleased/m.test(changelog)) {
    failures.push('CHANGELOG.md has no Unreleased section');
  }
  if (!/comparability:/i.test(changelog)) {
    failures.push('CHANGELOG.md has no comparability note');
  }
  return { ok: failures.length === 0, failures };
}

/** Read json. */
async function readJson(path: string): Promise<Record<string, unknown>> {
  const parsed: unknown = Bun.JSONC.parse(await readFile(path, 'utf8'));
  return asRecord(parsed);
}

/** As record. */
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

if (import.meta.main) {
  const result = await runReleaseCheck();
  if (!result.ok) {
    for (const failure of result.failures) console.error(failure);
    throw new Error(`Release check found ${result.failures.length} failure(s)`);
  }
  console.log('Release check passed.');
}
