/** Verifies golden test vectors are current and reports stale hashes. */
interface CommitChange {
  readonly hash: string;
  readonly message: string;
  readonly files: readonly string[];
}

interface GoldenUpdateInput {
  readonly changedPaths: readonly string[];
  readonly commits: readonly CommitChange[];
  readonly unreleasedChangelog: string;
}

const GOLDEN_PATH_PREFIX = 'tests/golden/';
const GOLDEN_UPDATE_TRAILER = /^Golden-Update:\s*true\s*$/im;

/** Validate golden update. */
export function validateGoldenUpdate(input: GoldenUpdateInput): string[] {
  if (!input.changedPaths.some((path) => path.startsWith(GOLDEN_PATH_PREFIX))) {
    return [];
  }

  const issues: string[] = [];
  const goldenCommits = input.commits.filter((commit) =>
    commit.files.some((path) => path.startsWith(GOLDEN_PATH_PREFIX)),
  );

  if (goldenCommits.length === 0) {
    issues.push('Golden fixture changes must be attributable to a commit');
  }
  for (const commit of goldenCommits) {
    if (!GOLDEN_UPDATE_TRAILER.test(commit.message)) {
      issues.push(
        `Commit ${commit.hash} changes golden fixtures without the Golden-Update: true trailer`,
      );
    }
  }
  if (!input.changedPaths.includes('CHANGELOG.md')) {
    issues.push('Golden fixture changes require a CHANGELOG.md update');
  }
  if (!hasComparabilityEntry(input.unreleasedChangelog)) {
    issues.push(
      'CHANGELOG.md needs an Unreleased bullet describing the golden change and its comparability impact',
    );
  }
  return issues;
}

/** Has comparability entry. */
function hasComparabilityEntry(changelog: string): boolean {
  const lines = changelog.split(/\r?\n/);
  const unreleasedIndex = lines.findIndex((line) =>
    /^##\s+Unreleased\b/i.test(line),
  );
  if (unreleasedIndex < 0) {
    return false;
  }
  const nextSectionIndex = lines.findIndex(
    (line, index) => index > unreleasedIndex && /^##\s+/.test(line),
  );
  const section = lines.slice(
    unreleasedIndex + 1,
    nextSectionIndex < 0 ? lines.length : nextSectionIndex,
  );
  return section.some(
    (line) =>
      /^\s*-\s/.test(line) &&
      /\bgolden(?:s)?\b/i.test(line) &&
      /\bcomparability\s*:\s*\S/i.test(line),
  );
}

/** Git. */
function git(args: readonly string[]): string {
  const result = Bun.spawnSync({
    cmd: ['git', ...args],
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (result.exitCode !== 0) {
    const stderr = new TextDecoder().decode(result.stderr).trim();
    throw new Error(
      `git ${args.join(' ')} failed${stderr.length > 0 ? `: ${stderr}` : ''}`,
    );
  }
  return new TextDecoder().decode(result.stdout);
}

/** Nul separated. */
function nulSeparated(value: string): string[] {
  return value.split('\0').filter((entry) => entry.length > 0);
}

/** Line separated. */
function lineSeparated(value: string): string[] {
  return value.split(/\r?\n/).filter((entry) => entry.length > 0);
}

/** Parse refs. */
function parseRefs(args: readonly string[]): {
  readonly base: string;
  readonly head: string;
} {
  let base: string | undefined;
  let head: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${option ?? 'argument'} requires a value`);
    }
    if (option === '--base') {
      base = value;
    } else if (option === '--head') {
      head = value;
    } else {
      throw new Error(`Unknown argument: ${option}`);
    }
    index += 1;
  }
  if (base === undefined || head === undefined) {
    throw new Error(
      'Usage: bun run scripts/check-golden-updates.ts --base <ref> --head <ref>',
    );
  }
  return { base, head };
}

/** Main. */
function main(): void {
  const { base, head } = parseRefs(Bun.argv.slice(2));
  const range = `${base}...${head}`;
  const changedPaths = nulSeparated(git(['diff', '--name-only', '-z', range]));
  if (!changedPaths.some((path) => path.startsWith(GOLDEN_PATH_PREFIX))) {
    console.log('No golden fixture changes; update gate passed.');
    return;
  }

  const commits = lineSeparated(
    git(['rev-list', '--reverse', `${base}..${head}`]),
  ).map((hash) => ({
    hash,
    message: git(['show', '-s', '--format=%B', hash]),
    files: nulSeparated(
      git([
        'diff-tree',
        '--root',
        '-m',
        '--no-commit-id',
        '--name-only',
        '-r',
        '-z',
        hash,
      ]),
    ),
  }));
  const changelog = git(['show', `${head}:CHANGELOG.md`]);
  const issues = validateGoldenUpdate({
    changedPaths,
    commits,
    unreleasedChangelog: changelog,
  });
  if (issues.length > 0) {
    for (const issue of issues) {
      console.error(`Golden update gate: ${issue}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log('Golden update gate passed.');
}

if (import.meta.main) {
  main();
}
