/** Checks tracked TypeScript files against the project line-length limit. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MAX_LINES = 1_250;
const fileList = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter((filePath) => filePath.length > 0 && existsSync(resolve(filePath)));

const oversizedFiles: { readonly path: string; readonly lines: number }[] = [];
for (const filePath of fileList) {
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
