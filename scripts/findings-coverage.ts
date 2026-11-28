/** Reports findings-and-fixes dispositions as a ledger grouped by family. */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildFindingCoverageLedger,
  type FindingDocument,
  formatFindingCoverageReport,
} from '../src/farmbench/validity/finding-coverage.ts';

const FILE_NAME = 'findings-and-fixes.md';

/** Collects findings-and-fixes documents under the prompt-results tree. */
function collectDocuments(rootDir: string): FindingDocument[] {
  const documents: FindingDocument[] = [];
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && entry.name === FILE_NAME) {
        const segments = relative(rootDir, path).split(sep);
        documents.push({
          family: segments[0] ?? 'unknown',
          scenario: segments[1] ?? 'unknown',
          markdown: readFileSync(path, 'utf8'),
        });
      }
    }
  };
  visit(root);
  return documents.sort(
    (left, right) =>
      left.family.localeCompare(right.family) ||
      left.scenario.localeCompare(right.scenario),
  );
}

const root = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  process.argv[2] ?? 'prompt_results',
);
if (!isAbsolute(root)) {
  throw new Error('findings root must resolve to an absolute path');
}
const documents = collectDocuments(root);
if (documents.length === 0) {
  throw new Error(`no ${FILE_NAME} documents found under ${root}`);
}
console.log(formatFindingCoverageReport(buildFindingCoverageLedger(documents)));
