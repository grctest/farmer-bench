/**
 * File-length gate: keeps tracked files splittable for review and tooling.
 *
 * Files grow for legitimate reasons (documentation, descriptive names), so the
 * cap is set at 1500 lines — high enough to avoid blocking clarity
 * improvements, low enough to flag modules that should be split. Counts every
 * tracked text file the same way editors do (trailing newline not counted).
 *
 * The gate is a ratchet: `scripts/file-size-baseline.json` records today's
 * accepted oversized paths and their line counts. It fails only when a NEW file
 * exceeds the cap or a baselined file grows beyond its recorded size. Shrinking
 * or removing debt is always accepted; run with `--update` to commit a smaller
 * baseline deliberately.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MAX_LINES = 1_500;
const BASELINE = resolve(import.meta.dir, 'file-size-baseline.json');

/** Prompt/agent audit output is generated analysis, not shippable source. */
const AUDIT_OUTPUT_PREFIXES = [
  'prompt_results/',
  'agent-readiness/',
  'agent-readiness-v2/',
  'agent-readiness-v3/',
  'agent-sales-readiness/',
  'agent-environmental-readiness/',
  'agent-extra-readiness/',
  'testing-readiness/',
] as const;
const fileList = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
)
  .split('\0')
  .filter((filePath) => filePath.length > 0 && existsSync(resolve(filePath)));

function collectOversized(): {
  readonly path: string;
  readonly lines: number;
}[] {
  const oversizedFiles: { readonly path: string; readonly lines: number }[] =
    [];
  for (const filePath of fileList) {
    // The knowledge graph is prose, not code: long test specs are legitimate and
    // must not force artificial splits of source modules.
    if (filePath.startsWith('lat.md/')) continue;
    if (AUDIT_OUTPUT_PREFIXES.some((prefix) => filePath.startsWith(prefix))) {
      continue;
    }
    const contents = readFileSync(resolve(filePath));
    if (contents.includes(0)) continue;
    const text = contents.toString('utf8');
    const lines =
      text.length === 0
        ? 0
        : text.split(/\r\n|\r|\n/).length - (/[\r\n]$/.test(text) ? 1 : 0);
    if (lines > MAX_LINES) {
      oversizedFiles.push({ path: filePath, lines });
    }
  }
  return oversizedFiles.sort((a, b) => a.path.localeCompare(b.path));
}

const current = collectOversized();
if (process.argv.includes('--update')) {
  const baseline: Record<string, number> = {};
  for (const file of current) baseline[file.path] = file.lines;
  writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`);
  console.log(`wrote baseline with ${current.length} accepted oversized files`);
} else {
  const baseline: Record<string, number> = JSON.parse(
    readFileSync(BASELINE, 'utf8'),
  );
  const violations: string[] = [];
  const currentByPath = new Map(current.map((file) => [file.path, file.lines]));
  for (const file of current) {
    const allowed = baseline[file.path];
    if (allowed === undefined) {
      violations.push(
        `${file.path} has ${file.lines} lines; maximum is ${MAX_LINES} (new oversized file)`,
      );
    } else if (file.lines > allowed) {
      violations.push(
        `${file.path} grew to ${file.lines} lines; baseline is ${allowed}`,
      );
    }
  }
  const removed = Object.keys(baseline).filter(
    (path) => !currentByPath.has(path),
  );
  if (violations.length > 0) {
    for (const violation of violations) console.error(violation);
    process.exitCode = 1;
  } else {
    console.log(
      `Checked ${fileList.length} files against the ${MAX_LINES}-line limit (${current.length} baselined oversized files${removed.length > 0 ? `, ${removed.length} removed; run --update` : ''})`,
    );
  }
}
