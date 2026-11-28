import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src', 'farmbench');
const ADVISORY_DORMANT: ReadonlySet<string> = new Set<string>();

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(path));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(path);
    }
  }
  return files;
}

const productionFiles = [...walk(SRC), ...walk(join(ROOT, 'scripts'))];
const helperFiles = productionFiles.filter((file) =>
  /helper/i.test(file.slice(file.lastIndexOf('/') + 1)),
);
const tokens = new Map(
  productionFiles.map((file) => [
    file,
    new Set(
      readFileSync(file, 'utf8').match(/[A-Za-z_$][A-Za-z0-9_$]*/g) ?? [],
    ),
  ]),
);

interface DormantHelper {
  readonly key: string;
  readonly advisory: boolean;
}

const dormant: DormantHelper[] = [];
for (const file of helperFiles) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const visit = (node: ts.Node): void => {
    const modifiers = ts.canHaveModifiers(node)
      ? ts.getModifiers(node)
      : undefined;
    const exported = modifiers?.some(
      (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
    );
    if (
      exported === true &&
      ts.isFunctionDeclaration(node) &&
      node.name !== undefined &&
      ts.isIdentifier(node.name)
    ) {
      const name = node.name.text;
      const called = productionFiles.some(
        (candidate) =>
          candidate !== file && tokens.get(candidate)?.has(name) === true,
      );
      if (!called) {
        const key = `${relative(ROOT, file).replaceAll('\\', '/')}:${name}`;
        dormant.push({ key, advisory: ADVISORY_DORMANT.has(key) });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (dormant.length === 0) {
  console.log(
    `Helper-caller check passed (${helperFiles.length} helper modules).`,
  );
} else {
  for (const entry of dormant) {
    console.error(
      `${entry.advisory ? 'advisory' : 'dormant'} helper has no production caller: ${entry.key}`,
    );
  }
  if (dormant.some((entry) => !entry.advisory)) {
    console.error(
      'Wire the helper into a production caller or add it to the advisory allowlist.',
    );
    process.exit(1);
  }
}
