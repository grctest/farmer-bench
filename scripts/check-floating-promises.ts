/**
 * Floating-promise gate: rejects promise-valued expression statements.
 *
 * Biome's nursery `noFloatingPromises` misclassifies the synchronous
 * `fast-check` `fc.assert` overload because it resolves the async overload
 * first. This check uses the repository's own TypeScript program, so the
 * reported type is exactly the one `tsc` would resolve.
 *
 * `void promise` is the explicit, accepted fire-and-forget form.
 */
import { resolve } from 'node:path';
import ts from 'typescript';

const ROOT = resolve(import.meta.dir, '..');
const configFile = ts.readConfigFile(
  resolve(ROOT, 'tsconfig.json'),
  ts.sys.readFile,
);
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, ROOT);
const program = ts.createProgram(parsed.fileNames, parsed.options);
const checker = program.getTypeChecker();

const floating: string[] = [];
for (const source of program.getSourceFiles()) {
  if (source.isDeclarationFile) continue;
  if (!source.fileName.startsWith(`${ROOT}/`)) continue;
  if (source.fileName.includes('node_modules')) continue;
  const visit = (node: ts.Node): void => {
    if (
      ts.isExpressionStatement(node) &&
      !ts.isVoidExpression(node.expression)
    ) {
      const type = checker.getTypeAtLocation(node.expression);
      const isPromise =
        type.symbol?.name === 'Promise' ||
        type.aliasSymbol?.name === 'Promise' ||
        type.getProperty('then') !== undefined;
      if (isPromise) {
        const { line, character } = source.getLineAndCharacterOfPosition(
          node.getStart(source),
        );
        floating.push(
          `${source.fileName.slice(ROOT.length + 1)}:${line + 1}:${character + 1}`,
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (floating.length > 0) {
  for (const entry of floating) console.error(`floating promise: ${entry}`);
  process.exitCode = 1;
} else {
  console.log('No floating promises found');
}
