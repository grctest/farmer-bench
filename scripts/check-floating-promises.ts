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

/** APIs that invoke a callback but drop its return value. */
const PROMISE_IGNORING_METHODS = new Set(['forEach']);

/** Collection receivers whose `forEach` is known to ignore callback results. */
const FOR_EACH_RECEIVERS = new Set([
  'Array',
  'ReadonlyArray',
  'Map',
  'ReadonlyMap',
  'Set',
  'ReadonlySet',
]);

function isAsyncCallback(expression: ts.Expression): boolean {
  if (!ts.isArrowFunction(expression) && !ts.isFunctionExpression(expression)) {
    return false;
  }
  return (
    ts
      .getModifiers(expression)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword) ??
    false
  );
}

function isKnownPromiseIgnoringCall(node: ts.CallExpression): boolean {
  if (!ts.isPropertyAccessExpression(node.expression)) return false;
  if (!PROMISE_IGNORING_METHODS.has(node.expression.name.text)) return false;
  const receiver = checker.getTypeAtLocation(node.expression.expression);
  return FOR_EACH_RECEIVERS.has(receiver.symbol?.name ?? '');
}

function isPromiseExecutor(node: ts.CallExpression): boolean {
  const parent = node.parent;
  return (
    ts.isNewExpression(parent) &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === 'Promise'
  );
}

function isExplicitlyVoided(node: ts.CallExpression): boolean {
  let current: ts.Node = node;
  while (ts.isParenthesizedExpression(current.parent)) current = current.parent;
  return ts.isVoidExpression(current.parent);
}

for (const source of program.getSourceFiles()) {
  if (source.isDeclarationFile) continue;
  if (!source.fileName.startsWith(`${ROOT}/`)) continue;
  if (source.fileName.includes('node_modules')) continue;

  const report = (node: ts.Node): void => {
    const { line, character } = source.getLineAndCharacterOfPosition(
      node.getStart(source),
    );
    floating.push(
      `${source.fileName.slice(ROOT.length + 1)}:${line + 1}:${character + 1}`,
    );
  };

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
      if (isPromise) report(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);

  const visitAsyncCallbacks = (node: ts.Node): void => {
    if (
      ts.isCallExpression(node) &&
      isKnownPromiseIgnoringCall(node) &&
      !isPromiseExecutor(node) &&
      !isExplicitlyVoided(node) &&
      node.arguments.some(isAsyncCallback)
    ) {
      report(node);
    }
    ts.forEachChild(node, visitAsyncCallbacks);
  };
  visitAsyncCallbacks(source);
}

if (floating.length > 0) {
  for (const entry of floating) console.error(`floating promise: ${entry}`);
  process.exitCode = 1;
} else {
  console.log('No floating promises found');
}
