/**
 * Unused-export gate: flags exported values that no other file references.
 *
 * The project keeps a large intentional public/test contract, so the gate is a
 * ratchet: `scripts/unused-exports-baseline.json` records today's accepted set
 * and the check fails only when a NEW unreferenced export appears. Deleting a
 * dead export shrinks the set and is always accepted; run with `--update` to
 * commit the smaller baseline deliberately.
 *
 * Type-only exports (interfaces, type aliases) are excluded: they are part of
 * the published type surface and often consumed only by external packages.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(import.meta.dir, '..');
const BASELINE = resolve(import.meta.dir, 'unused-exports-baseline.json');

function collectUnused(): string[] {
  const configFile = ts.readConfigFile(
    resolve(ROOT, 'tsconfig.json'),
    ts.sys.readFile,
  );
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, ROOT);
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const files = parsed.fileNames.filter(
    (file) => file.startsWith(`${ROOT}/`) && !file.includes('node_modules'),
  );
  const tokens = new Map<string, Set<string>>();
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    tokens.set(file, new Set(text.match(/[A-Za-z_$][A-Za-z0-9_$]*/g) ?? []));
  }

  const unused: string[] = [];
  for (const source of program.getSourceFiles()) {
    if (!files.includes(source.fileName) || source.isDeclarationFile) continue;
    const visit = (node: ts.Node): void => {
      const modifiers = ts.canHaveModifiers(node)
        ? ts.getModifiers(node)
        : undefined;
      const exported = modifiers?.some(
        (modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword,
      );
      const named = node as ts.Node & { readonly name?: ts.Node };
      if (
        exported &&
        named.name !== undefined &&
        ts.isIdentifier(named.name) &&
        !ts.isTypeAliasDeclaration(node) &&
        !ts.isInterfaceDeclaration(node)
      ) {
        const name = named.name.text;
        const referencedElsewhere = files.some(
          (file) =>
            file !== source.fileName && tokens.get(file)?.has(name) === true,
        );
        if (!referencedElsewhere) {
          unused.push(`${source.fileName.slice(ROOT.length + 1)}:${name}`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return unused.sort();
}

const current = collectUnused();
if (process.argv.includes('--update')) {
  writeFileSync(BASELINE, `${JSON.stringify(current, null, 2)}\n`);
  console.log(`wrote baseline with ${current.length} accepted unused exports`);
} else {
  const baseline: string[] = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const baselineSet = new Set(baseline);
  const added = current.filter((entry) => !baselineSet.has(entry));
  const removed = baseline.filter((entry) => !current.includes(entry));
  if (added.length > 0) {
    for (const entry of added) console.error(`new unused export: ${entry}`);
    process.exitCode = 1;
  } else {
    console.log(
      `Checked ${current.length} accepted unused exports${removed.length > 0 ? ` (${removed.length} removed; run --update)` : ''}`,
    );
  }
}
