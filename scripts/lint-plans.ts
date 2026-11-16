/**
 * Lints plan documents for dead cross-references and task-ID coverage.
 *
 * The legacy `docs/implementation-holes.md` remaining-work table was retired
 * during the plans consolidation, so it is checked only when present; its
 * absence is a warning, not a failure.
 */
const plansGlob = new Bun.Glob('plans/*.md');
const holesFile = 'docs/implementation-holes.md';

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const violations: string[] = [];
const warnings: string[] = [];

/** Collects markdown link targets from a document. */
function linkTargets(markdown: string): string[] {
  const targets: string[] = [];
  for (const match of markdown.matchAll(/\[[^\]]*\]\(([^)#\s][^)\s]*)\)/g)) {
    const target = match[1];
    if (target !== undefined) targets.push(target.split('#')[0] as string);
  }
  return targets;
}

/** Checks plan cross-references, task IDs, and todo audit statuses. */
async function lintPlans(): Promise<void> {
  const planFiles: string[] = [];
  for await (const path of plansGlob.scan({ cwd: '.' })) {
    planFiles.push(path);
  }
  if (planFiles.length === 0) {
    throw new Error('Plans lint found no plan files');
  }

  for (const path of planFiles) {
    const markdown = await Bun.file(path).text();
    const base = path.slice(0, path.lastIndexOf('/') + 1);
    for (const target of linkTargets(markdown)) {
      if (/^https?:\/\//.test(target) || target.length === 0) continue;
      const resolved = target.startsWith('/')
        ? target.slice(1)
        : `${base}${target}`;
      if (!existsSync(resolve(resolved))) {
        violations.push(`${path}: dead reference ${target}`);
      }
    }
  }

  const planIndex = await Bun.file('plans/18-programming-todo-plan.md').text();
  const plannedIds = new Set<string>();
  for (const match of planIndex.matchAll(/^\|\s*(M\d{1,2}-\d{2})\s*\|/gm)) {
    const id = match[1];
    if (id !== undefined) plannedIds.add(id);
  }
  if (plannedIds.size === 0) {
    violations.push('plans/18-programming-todo-plan.md: no task IDs found');
  }

  if (existsSync(holesFile)) {
    const holes = await Bun.file(holesFile).text();
    for (const match of holes.matchAll(/\bM\d{1,2}-\d{2}\b/g)) {
      const id = match[0];
      if (!plannedIds.has(id)) {
        violations.push(`${holesFile}: task ID ${id} is missing from the plan`);
      }
    }
    const holeRows = holes.matchAll(
      /\|\s*M\d{1,2}-\d{2}\s*\|\s*(Partial|Missing|Blocked|Complete)\s*\|/g,
    );
    let count = 0;
    for (const _ of holeRows) count += 1;
    if (count === 0) {
      violations.push(`${holesFile}: no remaining-work rows found`);
    }
  } else {
    warnings.push(
      `${holesFile} is absent; skipping the remaining-work table check`,
    );
  }
}

await lintPlans();
for (const warning of warnings) console.warn(warning);
if (violations.length > 0) {
  for (const violation of violations) {
    console.error(violation);
  }
  throw new Error(`Plans lint found ${violations.length} violation(s)`);
}

console.log('Plans lint passed.');
