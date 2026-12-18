/** Static result-code inventory: every code emitted under tools/ is registered. */
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import {
  isKnownToolCode,
  TOOL_RESULT_CODES,
} from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-tools#Tool unit tests#result-code inventory]]
const TOOLS_ROOT = resolve(import.meta.dir, '../../../src/farmbench/tools');
const CODE_SHAPE = /^[A-Z][A-Z0-9_]+$/;

function toolSourceFiles(): string[] {
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (path.endsWith('.ts') && !path.endsWith('.test.ts')) {
        files.push(path);
      }
    }
  };
  walk(TOOLS_ROOT);
  return files.sort();
}

/** Extracts code-position literals, following local constants, imports, and
 * object members so a ternary or named constant cannot hide an unregistered code. */
function emittedToolCodes(): string[] {
  const sources = new Map<string, ts.SourceFile>();
  const emitted = new Set<string>();
  const visiting = new Set<string>();

  const parse = (file: string): ts.SourceFile => {
    const cached = sources.get(file);
    if (cached !== undefined) return cached;
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    sources.set(file, source);
    return source;
  };

  const record = (text: string): void => {
    if (CODE_SHAPE.test(text)) emitted.add(text);
  };

  const findConst = (file: string, name: string): ts.Expression | undefined => {
    let found: ts.Expression | undefined;
    const visit = (node: ts.Node): void => {
      if (found !== undefined) return;
      if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.name.text === name &&
        node.initializer !== undefined
      ) {
        found = node.initializer;
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(parse(file));
    return found;
  };

  const resolveImport = (
    file: string,
    name: string,
  ): { file: string; exported: string } | undefined => {
    for (const statement of parse(file).statements) {
      if (
        !ts.isImportDeclaration(statement) ||
        statement.importClause === undefined
      ) {
        continue;
      }
      const bindings = statement.importClause.namedBindings;
      if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
      const element = bindings.elements.find(
        (candidate) => candidate.name.text === name,
      );
      if (element === undefined) continue;
      const specifier = statement.moduleSpecifier;
      if (!ts.isStringLiteral(specifier) || !specifier.text.startsWith('.')) {
        return undefined;
      }
      const target = resolve(dirname(file), specifier.text);
      const resolved = [target, `${target}.ts`, join(target, 'index.ts')].find(
        (candidate) => candidate.endsWith('.ts') && existsSync(candidate),
      );
      if (resolved === undefined) return undefined;
      return { file: resolved, exported: element.propertyName?.text ?? name };
    }
    return undefined;
  };

  const literals = (file: string, node: ts.Node): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      record(node.text);
      return;
    }
    if (ts.isConditionalExpression(node)) {
      literals(file, node.whenTrue);
      literals(file, node.whenFalse);
      return;
    }
    if (ts.isBinaryExpression(node)) {
      literals(file, node.left);
      literals(file, node.right);
      return;
    }
    if (
      ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isNonNullExpression(node)
    ) {
      literals(file, node.expression);
      return;
    }
    if (ts.isIdentifier(node)) {
      resolveIdentifier(file, node.text);
      return;
    }
    if (ts.isPropertyAccessExpression(node)) {
      resolveMember(file, node);
      return;
    }
    if (ts.isCallExpression(node)) {
      for (const argument of node.arguments) literals(file, argument);
    }
  };

  const resolveIdentifier = (file: string, name: string): void => {
    const key = `${file}:${name}`;
    if (visiting.has(key)) return;
    visiting.add(key);
    try {
      const local = findConst(file, name);
      if (local !== undefined) {
        literals(file, local);
        return;
      }
      const imported = resolveImport(file, name);
      if (imported === undefined) return;
      const declaration = findConst(imported.file, imported.exported);
      if (declaration !== undefined) literals(imported.file, declaration);
    } finally {
      visiting.delete(key);
    }
  };

  const resolveMember = (
    file: string,
    node: ts.PropertyAccessExpression,
  ): void => {
    if (!ts.isIdentifier(node.expression) || !ts.isIdentifier(node.name)) {
      literals(file, node.expression);
      return;
    }
    const key = `${file}:${node.getText()}`;
    if (visiting.has(key)) return;
    visiting.add(key);
    try {
      const property = node.name.text;
      let ownerFile = file;
      let declaration = findConst(file, node.expression.text);
      if (declaration === undefined) {
        const imported = resolveImport(file, node.expression.text);
        if (imported !== undefined) {
          ownerFile = imported.file;
          declaration = findConst(ownerFile, imported.exported);
        }
      }
      if (
        declaration === undefined ||
        !ts.isObjectLiteralExpression(declaration)
      ) {
        return;
      }
      for (const entry of declaration.properties) {
        if (
          ts.isPropertyAssignment(entry) &&
          ts.isIdentifier(entry.name) &&
          entry.name.text === property
        ) {
          literals(ownerFile, entry.initializer);
          return;
        }
      }
    } finally {
      visiting.delete(key);
    }
  };

  const isCodeName = (name: string): boolean =>
    name === 'code' || /(CODE|TAG)$/.test(name) || /Code$/.test(name);

  for (const file of toolSourceFiles()) {
    if (file.endsWith('tool-codes.ts')) continue;
    const visit = (node: ts.Node): void => {
      if (
        ts.isPropertyAssignment(node) &&
        ts.isIdentifier(node.name) &&
        node.name.text === 'code'
      ) {
        literals(file, node.initializer);
      } else if (
        ts.isVariableDeclaration(node) &&
        ts.isIdentifier(node.name) &&
        node.initializer !== undefined &&
        isCodeName(node.name.text)
      ) {
        literals(file, node.initializer);
      } else if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isIdentifier(node.left) &&
        /Code$/.test(node.left.text)
      ) {
        literals(file, node.right);
      }
      ts.forEachChild(node, visit);
    };
    visit(parse(file));
  }

  return [...emitted].sort();
}

describe('static result-code inventory', () => {
  test('every emitted handler code is registered in the taxonomy', () => {
    const emitted = emittedToolCodes();
    expect(emitted.length).toBeGreaterThan(300);
    for (const code of [
      'RATE_ABOVE_MAX',
      'LIME_AGRONOMIC_WINDOW_CLOSED',
      'NOT_ELIGIBLE',
      'SESSION_NOT_OPEN',
    ]) {
      expect(emitted, code).toContain(code);
    }
    expect(emitted.filter((code) => !isKnownToolCode(code))).toEqual([]);
  });

  test('the accepted handler union is sorted and unique', () => {
    expect(new Set(TOOL_RESULT_CODES).size).toBe(TOOL_RESULT_CODES.length);
    expect([...TOOL_RESULT_CODES]).toEqual([...TOOL_RESULT_CODES].sort());
  });
});
