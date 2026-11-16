/**
 * File-length gate: keeps tracked files splittable for review and tooling.
 *
 * Files grow for legitimate reasons (documentation, descriptive names), so the
 * cap is set at 1500 lines — high enough to avoid blocking clarity
 * improvements, low enough to flag modules that should be split. Counts every
 * tracked text file the same way editors do (trailing newline not counted).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MAX_LINES = 1_500;
const fileList = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter((filePath) => filePath.length > 0 && existsSync(resolve(filePath)));

const oversizedFiles: { readonly path: string; readonly lines: number }[] = [];
for (const filePath of fileList) {
  // The knowledge graph is prose, not code: long test specs are legitimate and
  // must not force artificial splits of source modules.
  if (filePath.startsWith('lat.md/')) continue;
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

if (oversizedFiles.length > 0) {
  for (const file of oversizedFiles) {
    console.error(
      `${file.path} has ${file.lines} lines; maximum is ${MAX_LINES}`,
    );
  }
  process.exitCode = 1;
} else {
  console.log(
    `Checked ${fileList.length} files against the ${MAX_LINES}-line limit`,
  );
}
