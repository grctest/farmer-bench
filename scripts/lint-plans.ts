const plansGlob = new Bun.Glob('plans/*.md');
const todoGlob = new Bun.Glob('todo/*.md');

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const violations: string[] = [];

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

  let todoFiles = 0;
  for await (const path of todoGlob.scan({ cwd: '.' })) {
    if (path.endsWith('/README.md')) continue;
    todoFiles += 1;
    const markdown = await Bun.file(path).text();
    for (const match of markdown.matchAll(/\bM\d{1,2}-\d{2}\b/g)) {
      const id = match[0];
      if (!plannedIds.has(id)) {
        violations.push(`${path}: task ID ${id} is missing from the plan`);
      }
    }
    for (const match of markdown.matchAll(
      /\*\*Audit:\*\*\s+\*\*([^*]+)\*\*/g,
    )) {
      const status = match[1]?.trim();
      if (
        status !== 'Complete' &&
        status !== 'Partial' &&
        status !== 'Missing' &&
        status !== 'Blocked'
      ) {
        violations.push(`${path}: invalid audit status **${status ?? ''}**`);
      }
    }
  }
  if (todoFiles === 0) {
    violations.push('todo/: no area reports found');
  }
}

await lintPlans();
if (violations.length > 0) {
  for (const violation of violations) {
    console.error(violation);
  }
  throw new Error(`Plans lint found ${violations.length} violation(s)`);
}

console.log('Plans lint passed.');
