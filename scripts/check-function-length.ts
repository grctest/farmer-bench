/** Function-length/complexity gate (CS-01) with an explicit exception ratchet. */
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const MAX_FUNCTION_LINES = 800;
const EXCEPTIONS = new Map<string, number>([
  ['src/farmbench/providers/session.ts:runProviderDay', 650],
  ['src/farmbench/persistence/run-store.ts:openRunStore', 520],
  ['src/farmbench/tools/livestock/registry-livestock.ts:manageLivestock', 1150],
  [
    'src/farmbench/tools/livestock/registry-livestock-husbandry.ts:manageLivestockHusbandry',
    1100,
  ],
  [
    'src/farmbench/tools/livestock/registry-livestock-followups.ts:manageLivestockFollowups',
    950,
  ],
]);

/** File-level ratchet for nested functions whose names are not stable. */
const FILE_EXCEPTIONS = new Map<string, number>();

const files = [...new Bun.Glob('src/**/*.ts').scanSync('.')].sort();
const violations: string[] = [];
for (const file of files) {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const visit = (node: ts.Node): void => {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isMethodDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node)
    ) {
      const start = source.getLineAndCharacterOfPosition(node.getStart()).line;
      const end = source.getLineAndCharacterOfPosition(node.getEnd()).line;
      const length = end - start + 1;
      const name =
        node.name !== undefined && ts.isIdentifier(node.name)
          ? node.name.text
          : '<anonymous>';
      const key = `${file}:${name}`;
      const allowed =
        EXCEPTIONS.get(key) ?? FILE_EXCEPTIONS.get(file) ?? MAX_FUNCTION_LINES;
      if (length > allowed) {
        violations.push(`${key} has ${length} lines; allowed ${allowed}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}
if (violations.length > 0) {
  for (const violation of violations) console.error(violation);
  process.exitCode = 1;
} else {
  console.log(
    `Function-length gate passed (${files.length} files, ${EXCEPTIONS.size} ratcheted exceptions).`,
  );
}
