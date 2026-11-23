/**
 * Import-cycle gate: rejects runtime (value) import cycles in `src/`.
 *
 * `import type` and type-only `export { type X }` edges are erased at emit and
 * are excluded, as are type-position `import('…').T` queries. A cycle in the
 * value graph can observe partially initialized bindings under ESM, so the
 * graph must remain acyclic.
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
const files = new Set(
  parsed.fileNames.filter(
    (file) => file.startsWith(`${ROOT}/`) && !file.includes('node_modules'),
  ),
);

const edges = new Map<string, Set<string>>();
for (const file of files) edges.set(file, new Set());

function addEdge(
  source: ts.SourceFile,
  specifier: string | undefined,
  typeOnly: boolean,
): void {
  if (typeof specifier !== 'string' || !specifier.startsWith('.') || typeOnly) {
    return;
  }
  const resolved = ts.resolveModuleName(
    specifier,
    source.fileName,
    parsed.options,
    ts.sys,
  ).resolvedModule?.resolvedFileName;
  if (resolved !== undefined && files.has(resolved)) {
    edges.get(source.fileName)?.add(resolved);
  }
}

for (const source of program.getSourceFiles()) {
  if (!files.has(source.fileName)) continue;
  for (const statement of source.statements) {
    let specifier: string | undefined;
    let typeOnly = false;
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      specifier = statement.moduleSpecifier.text;
      typeOnly = statement.importClause?.isTypeOnly === true;
      const bindings = statement.importClause?.namedBindings;
      if (
        !typeOnly &&
        bindings !== undefined &&
        ts.isNamedImports(bindings) &&
        bindings.elements.every((element) => element.isTypeOnly === true)
      ) {
        typeOnly = true;
      }
    } else if (
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier !== undefined &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      specifier = statement.moduleSpecifier.text;
      typeOnly = statement.isTypeOnly === true;
      const clause = statement.exportClause;
      if (
        !typeOnly &&
        clause !== undefined &&
        ts.isNamedExports(clause) &&
        clause.elements.every((element) => element.isTypeOnly === true)
      ) {
        typeOnly = true;
      }
    }
    addEdge(source, specifier, typeOnly);
  }

  const visitCall = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      let specifier: string | undefined;
      const argument = node.arguments[0];
      if (argument !== undefined && ts.isStringLiteralLike(argument)) {
        if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
          specifier = argument.text;
        } else if (
          ts.isIdentifier(node.expression) &&
          node.expression.text === 'require'
        ) {
          specifier = argument.text;
        }
      }
      addEdge(source, specifier, false);
    }
    ts.forEachChild(node, visitCall);
  };
  visitCall(source);
}

let index = 0;
const indices = new Map<string, number>();
const lows = new Map<string, number>();
const onStack = new Set<string>();
const stack: string[] = [];
const cycles: string[][] = [];

function visit(node: string): void {
  indices.set(node, index);
  lows.set(node, index);
  index += 1;
  stack.push(node);
  onStack.add(node);
  for (const next of edges.get(node) ?? []) {
    if (!indices.has(next)) {
      visit(next);
      lows.set(node, Math.min(lows.get(node) ?? 0, lows.get(next) ?? 0));
    } else if (onStack.has(next)) {
      lows.set(node, Math.min(lows.get(node) ?? 0, indices.get(next) ?? 0));
    }
  }
  if (lows.get(node) === indices.get(node)) {
    const component: string[] = [];
    let member: string;
    do {
      member = stack.pop() as string;
      onStack.delete(member);
      component.push(member);
    } while (member !== node);
    if (component.length > 1) cycles.push(component);
  }
}

for (const file of files) {
  if (!indices.has(file)) visit(file);
}

if (cycles.length > 0) {
  for (const cycle of cycles) {
    console.error(`import cycle (${cycle.length} modules):`);
    for (const file of cycle.sort()) {
      console.error(`  ${file.slice(ROOT.length + 1)}`);
    }
  }
  process.exitCode = 1;
} else {
  console.log('No runtime import cycles found');
}
