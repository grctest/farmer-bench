/**
 * Enabling-tool gate: every tool refusal that has a next step must name it.
 *
 * A refusal the agent cannot act on is a dead end for a fuzz walk: the
 * envelope says no but not what to call instead. This check parses every
 * handler file under `src/farmbench/tools/**` and inspects object literals
 * with the tool-result shape (`state` plus `code`). A literal is a refusal
 * when any of its code values is not an accepted/informational result
 * (`toolStatusForCode` yields `rejected` or `error`), and it is covered when
 * its `data` exposes `enablingTool`/`enablingTools`.
 *
 * Two allowlists keep the gate honest:
 * - `ALLOWLISTED_REFUSAL_CODES` covers refusals that genuinely have no next
 *   tool: malformed input the caller must correct itself, unknown ids,
 *   terminal run limits and harness faults.
 * - `scripts/enabling-tools-baseline.json` is the ratchet for accepted debt
 *   (actionable refusals not yet annotated). It may shrink, never grow; run
 *   with `--update` to commit a smaller baseline after fixing sites.
 *
 * Every literal enabling tool is also validated against the live registry
 * (`findTool` after `resolveEnablingTool` and embedded-action parsing), so a
 * hint can never point at a phantom tool. Refusals whose `data` is an opaque
 * expression (identifier, call, spread) are counted as `unverified` rather
 * than silently treated as covered or flagged: a structural scan cannot see
 * through them, and a runtime fuzz walk is what verifies those.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as ts from 'typescript';
import { resolveEnablingTool } from '../src/farmbench/engine/enabling-tool-aliases.ts';
import { parseToolReference } from '../src/farmbench/engine/enabling-tool-integrity.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../src/farmbench/tools/registry-types.ts';

const ROOT = resolve(import.meta.dir, '..');
const BASELINE = resolve(import.meta.dir, 'enabling-tools-baseline.json');
const TOOL_SOURCE_GLOB = 'src/farmbench/tools/**/*.ts';

/** Accepted/informational statuses; anything else is an agent-visible refusal. */
const ACCEPTED_STATUSES: ReadonlySet<string> = new Set([
  'ok',
  'queued',
  'partial',
]);

/** Refusal codes that genuinely have no next tool, with the reason why. */
export const ALLOWLISTED_REFUSAL_CODES: readonly {
  readonly pattern: RegExp;
  readonly reason: string;
}[] = [
  {
    pattern: /^HARNESS_ERROR$/,
    reason: 'harness fault: an internal defect the agent cannot cure',
  },
  {
    pattern: /^VALIDATION_ERROR$/,
    reason: 'malformed arguments: the caller corrects the call itself',
  },
  {
    pattern: /^(?:UNKNOWN_.*|.*_NOT_FOUND|NOT_FOUND|NO_SUCH_.*)$/,
    reason: 'unresolvable identifier: correct the argument from a status read',
  },
  {
    pattern: /^(?:INVALID_.*|MISSING_.*|DUPLICATE_.*|ALREADY_.*)$/,
    reason: 'malformed or repeated input: no single enabling tool applies',
  },
  {
    pattern: /^(?:BATCH_TOO_LARGE|PAYLOAD_TOO_LARGE)$/,
    reason: 'input shape limit: split the request and retry',
  },
  {
    pattern: /^(?:PHASE_NOT_ALLOWED|TOOL_NOT_AVAILABLE)$/,
    reason: 'phase gate: the dispatcher already names advance_one_day',
  },
  {
    pattern: /^(?:LIMIT_REACHED|BANKRUPT|ROUND_BUDGET_EXHAUSTED)$/,
    reason: 'terminal run limit: no tool reopens the run',
  },
];

/** Why a refusal code is allowlisted, or undefined when it must name a tool. */
export function allowlistReasonFor(code: string): string | undefined {
  return ALLOWLISTED_REFUSAL_CODES.find((entry) => entry.pattern.test(code))
    ?.reason;
}

/** One scanned refusal that neither carries a hint nor is allowlisted. */
export interface EnablingToolRefusal {
  readonly file: string;
  readonly line: number;
  readonly codes: readonly string[];
}

/** One literal enabling-tool hint that does not resolve in the registry. */
export interface InvalidEnablingToolHint {
  readonly file: string;
  readonly line: number;
  readonly hint: string;
}

/**
 * Tools whose refusal hint is only actionable inside an open reflection window.
 * A tool handler that names one outside reflection sends the agent to a call
 * the dispatcher rejects with `NOT_IN_REFLECTION`; the reflection-only dispatch
 * path (`runner/dispatcher.ts`) owns the one legitimate `end_day` hint.
 */
export const REFLECTION_ONLY_ENABLING_TOOLS: ReadonlySet<string> = new Set([
  'end_day',
]);

/** One literal hint naming a reflection-only tool from outside reflection. */
export interface ReflectionOnlyEnablingHint {
  readonly file: string;
  readonly line: number;
  readonly hint: string;
}

/** Full outcome of one structural scan over the tool handler source. */
export interface EnablingToolScan {
  readonly filesScanned: number;
  readonly refusals: number;
  readonly hinted: number;
  readonly allowlisted: number;
  /** Refusals whose `data` is opaque to a structural scan (identifier/spread). */
  readonly unverified: number;
  readonly flagged: readonly EnablingToolRefusal[];
  readonly hintCount: number;
  readonly invalidHints: readonly InvalidEnablingToolHint[];
  readonly reflectionOnlyHints: readonly ReflectionOnlyEnablingHint[];
}

/** Accepted-debt baseline; counts are maxima that only ever shrink. */
export interface EnablingToolBaseline {
  readonly refusals: Readonly<Record<string, number>>;
  readonly invalidHints: Readonly<Record<string, number>>;
}

/** Comparison of a scan against the baseline. */
export interface EnablingToolEvaluation {
  readonly baselinedRefusals: number;
  readonly newRefusals: readonly EnablingToolRefusal[];
  readonly baselinedInvalidHints: number;
  readonly newInvalidHints: readonly InvalidEnablingToolHint[];
  readonly reflectionOnlyHints: readonly ReflectionOnlyEnablingHint[];
}

function toolSourceFiles(root: string): string[] {
  return [...new Bun.Glob(TOOL_SOURCE_GLOB).scanSync({ cwd: root })].sort();
}

function propertyNamed(
  node: ts.ObjectLiteralExpression,
  name: string,
): ts.ObjectLiteralElementLike | undefined {
  return node.properties.find(
    (property) =>
      (ts.isPropertyAssignment(property) ||
        ts.isShorthandPropertyAssignment(property)) &&
      ((ts.isIdentifier(property.name) && property.name.text === name) ||
        (ts.isStringLiteral(property.name) && property.name.text === name)),
  );
}

function stringLiterals(node: ts.Node): string[] {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return [node.text];
  }
  if (ts.isConditionalExpression(node)) {
    return [
      ...stringLiterals(node.whenTrue),
      ...stringLiterals(node.whenFalse),
    ];
  }
  if (ts.isParenthesizedExpression(node)) {
    return stringLiterals(node.expression);
  }
  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.flatMap(stringLiterals);
  }
  return [];
}

function hintValues(
  node: ts.ObjectLiteralExpression,
  source: ts.SourceFile,
): { readonly hint: string; readonly line: number }[] {
  const values: { readonly hint: string; readonly line: number }[] = [];
  for (const name of ['enablingTool', 'enablingTools'] as const) {
    const property = propertyNamed(node, name);
    if (property === undefined || !ts.isPropertyAssignment(property)) {
      continue;
    }
    for (const hint of stringLiterals(property.initializer)) {
      values.push({
        hint,
        line:
          source.getLineAndCharacterOfPosition(property.getStart(source)).line +
          1,
      });
    }
  }
  return values;
}

function isRefusal(codes: readonly string[]): boolean {
  if (codes.length === 0) return true;
  return codes.some((code) => !ACCEPTED_STATUSES.has(toolStatusForCode(code)));
}

function isAllowlisted(codes: readonly string[]): boolean {
  return (
    codes.length > 0 &&
    codes.every((code) => allowlistReasonFor(code) !== undefined)
  );
}

/**
 * Scans `root`'s tool handler source for refusal envelopes without an
 * enabling-tool hint. Structural only: no type checker, so it stays fast
 * enough to run in a unit test.
 */
export function scanEnablingToolRefusals(
  root: string = ROOT,
): EnablingToolScan {
  const files = toolSourceFiles(root);
  const flagged: EnablingToolRefusal[] = [];
  const invalidHints: InvalidEnablingToolHint[] = [];
  const reflectionOnlyHints: ReflectionOnlyEnablingHint[] = [];
  let refusals = 0;
  let hinted = 0;
  let allowlisted = 0;
  let unverified = 0;
  let hintCount = 0;

  for (const file of files) {
    const source = ts.createSourceFile(
      join(root, file),
      readFileSync(join(root, file), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    const visit = (node: ts.Node): void => {
      if (ts.isObjectLiteralExpression(node)) {
        const codeProperty = propertyNamed(node, 'code');
        const hasState = propertyNamed(node, 'state') !== undefined;
        if (
          hasState &&
          codeProperty !== undefined &&
          ts.isPropertyAssignment(codeProperty)
        ) {
          const codes = stringLiterals(codeProperty.initializer);
          if (isRefusal(codes)) {
            refusals += 1;
            const line =
              source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
            const dataProperty = propertyNamed(node, 'data');
            const hintSources = [hintValues(node, source)];
            let dataOpaque = false;
            if (
              dataProperty !== undefined &&
              ts.isPropertyAssignment(dataProperty)
            ) {
              const data = dataProperty.initializer;
              if (ts.isObjectLiteralExpression(data)) {
                hintSources.push(hintValues(data, source));
                dataOpaque = data.properties.some((property) =>
                  ts.isSpreadAssignment(property),
                );
              } else {
                dataOpaque = true;
              }
            }
            const hints = hintSources.flat();
            hintCount += hints.length;
            for (const { hint } of hints) {
              const parsed = parseToolReference(hint);
              if (REFLECTION_ONLY_ENABLING_TOOLS.has(parsed.tool)) {
                reflectionOnlyHints.push({ file, line, hint });
              }
              if (findTool(resolveEnablingTool(parsed.tool)) === undefined) {
                invalidHints.push({ file, line, hint });
              }
            }
            if (hints.length > 0) {
              hinted += 1;
            } else if (dataOpaque) {
              unverified += 1;
            } else if (isAllowlisted(codes)) {
              allowlisted += 1;
            } else {
              flagged.push({ file, line, codes });
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }

  return {
    filesScanned: files.length,
    refusals,
    hinted,
    allowlisted,
    unverified,
    flagged,
    hintCount,
    invalidHints,
    reflectionOnlyHints,
  };
}

/** Stable baseline key for a refusal site: file plus the literal code set. */
export function refusalKey(refusal: EnablingToolRefusal): string {
  return `${refusal.file}#${refusal.codes.join('|') || '<dynamic>'}`;
}

function countKeys(keys: readonly string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const key of keys) counts[key] = (counts[key] ?? 0) + 1;
  return counts;
}

/** Baseline accepted debt derived from one scan (used by `--update`). */
export function baselineFromScan(scan: EnablingToolScan): EnablingToolBaseline {
  return {
    refusals: countKeys(scan.flagged.map(refusalKey)),
    invalidHints: countKeys(
      scan.invalidHints.map((entry) => `${entry.file}#${entry.hint}`),
    ),
  };
}

/** Reads the committed baseline file. */
export function loadEnablingToolBaseline(
  path: string = BASELINE,
): EnablingToolBaseline {
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as {
    readonly refusals?: Readonly<Record<string, number>>;
    readonly invalidHints?: Readonly<Record<string, number>>;
  };
  return {
    refusals: parsed.refusals ?? {},
    invalidHints: parsed.invalidHints ?? {},
  };
}

/**
 * Compares a scan to the baseline. A key is accepted while its current count
 * does not exceed the recorded count, so fixing sites can only shrink the
 * baseline; a new key, or growth of an existing one, is a violation.
 */
export function evaluateEnablingToolScan(
  scan: EnablingToolScan,
  baseline: EnablingToolBaseline,
): EnablingToolEvaluation {
  const allowedRefusals = new Map<string, number>();
  const newRefusals: EnablingToolRefusal[] = [];
  let baselinedRefusals = 0;
  for (const refusal of scan.flagged) {
    const key = refusalKey(refusal);
    const allowed = allowedRefusals.get(key) ?? 0;
    if (allowed < (baseline.refusals[key] ?? 0)) {
      allowedRefusals.set(key, allowed + 1);
      baselinedRefusals += 1;
    } else {
      newRefusals.push(refusal);
    }
  }
  const allowedHints = new Map<string, number>();
  const newInvalidHints: InvalidEnablingToolHint[] = [];
  let baselinedInvalidHints = 0;
  for (const entry of scan.invalidHints) {
    const key = `${entry.file}#${entry.hint}`;
    const allowed = allowedHints.get(key) ?? 0;
    if (allowed < (baseline.invalidHints[key] ?? 0)) {
      allowedHints.set(key, allowed + 1);
      baselinedInvalidHints += 1;
    } else {
      newInvalidHints.push(entry);
    }
  }
  return {
    baselinedRefusals,
    newRefusals,
    baselinedInvalidHints,
    newInvalidHints,
    reflectionOnlyHints: scan.reflectionOnlyHints,
  };
}

function printReport(scan: EnablingToolScan): void {
  console.log(
    [
      `Enabling-tool coverage: ${scan.filesScanned} file(s),`,
      `${scan.refusals} refusal(s):`,
      `${scan.hinted} hinted,`,
      `${scan.allowlisted} allowlisted,`,
      `${scan.unverified} unverified,`,
      `${scan.flagged.length} flagged.`,
    ].join(' '),
  );
  const byCode = new Map<string, number>();
  for (const refusal of scan.flagged) {
    for (const code of refusal.codes.length > 0
      ? refusal.codes
      : ['<dynamic>']) {
      byCode.set(code, (byCode.get(code) ?? 0) + 1);
    }
  }
  for (const [code, count] of [...byCode.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 15)) {
    console.log(`  flagged ${count} x ${code}`);
  }
  console.log(
    `Invalid enabling-tool hint(s): ${scan.invalidHints.length} of ${scan.hintCount}.`,
  );
  console.log(
    `Reflection-only hints outside reflection: ${scan.reflectionOnlyHints.length}.`,
  );
}

if (import.meta.main) {
  const scan = scanEnablingToolRefusals();
  if (process.argv.includes('--update')) {
    const baseline = baselineFromScan(scan);
    writeFileSync(BASELINE, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(
      `wrote baseline with ${Object.keys(baseline.refusals).length} refusal key(s) and ${Object.keys(baseline.invalidHints).length} invalid hint key(s)`,
    );
  } else {
    printReport(scan);
    const evaluation = evaluateEnablingToolScan(
      scan,
      loadEnablingToolBaseline(),
    );
    const violations =
      evaluation.newRefusals.length +
      evaluation.newInvalidHints.length +
      evaluation.reflectionOnlyHints.length;
    console.log(
      `Baseline: ${evaluation.baselinedRefusals} refusal(s), ${evaluation.baselinedInvalidHints} invalid hint(s) accepted; ${violations} new.`,
    );
    for (const refusal of evaluation.newRefusals.slice(0, 20)) {
      console.error(
        `new refusal without enablingTool: ${refusal.file}:${refusal.line} ${refusal.codes.join('|') || '<dynamic>'}`,
      );
    }
    for (const entry of evaluation.newInvalidHints.slice(0, 20)) {
      console.error(
        `new invalid enablingTool: ${entry.file}:${entry.line} ${entry.hint}`,
      );
    }
    for (const entry of evaluation.reflectionOnlyHints.slice(0, 20)) {
      console.error(
        `reflection-only enablingTool outside reflection: ${entry.file}:${entry.line} ${entry.hint} (use advance_one_day)`,
      );
    }
    if (violations > 0) process.exitCode = 1;
  }
}
