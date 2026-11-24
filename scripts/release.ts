/** Runs the local dry-run release gate without publishing any artifact. */
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ENGINE_VERSION,
  SCHEMA_VERSION,
  VERSION,
} from '../src/farmbench/version.ts';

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
}

/** Ordered pre-release checks: validity/baseline, goldens, integrity, smoke. */
export const RELEASE_COMMANDS: readonly ReleaseCommand[] = [
  { name: 'release-metadata', command: ['bun', 'scripts/release-check.ts'] },
  { name: 'security', command: ['bun', 'scripts/check-security.ts'] },
  { name: 'types', command: ['bun', 'run', 'types'] },
  { name: 'lint', command: ['bun', 'run', 'lint'] },
  { name: 'architecture', command: ['bun', 'run', 'arch'] },
  { name: 'catalog', command: ['bun', 'run', 'catalog'] },
  {
    name: 'validity-gates',
    command: [
      'bun',
      'run',
      'validity:gates',
      '--',
      '--self-check',
      '--baseline',
      'committed',
    ],
  },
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
  } = {},
): Promise<ReleaseWorkflowResult> {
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
  const results: ReleaseCommandResult[] = [];
  let blockedBy: string | undefined;
  for (const step of RELEASE_COMMANDS) {
    write(`release: ${step.name}`);
    const exitCode = await execute(step.command);
    results.push({ ...step, exitCode });
    if (exitCode !== 0) {
      blockedBy = step.name;
      break;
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
  };
  await writeReleaseJson(cwd, result);
  return result;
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
