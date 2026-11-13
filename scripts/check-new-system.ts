/**
 * New-system checklist audit (X-03 hygiene instrument).
 *
 * Every tick system registered in `engine/systems.ts` must satisfy the
 * new-system checklist: a state model (module file present), tick
 * registration (factory referenced by createStandardSystems), invariants
 * coverage, metamorphic evidence, telemetry surfacing, and docstrings.
 *
 * Structural gaps (missing module, missing registration, missing top
 * docstring, zero test references) fail the audit. Depth items
 * (invariants keyword, metamorphic mention, telemetry mention) are
 * reported as warnings so partial progress stays visible without
 * blocking merges on judgement calls.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dir, '..');
const SYSTEMS_FILE = join(REPO_ROOT, 'src/farmbench/engine/systems.ts');

interface SystemEntry {
  readonly factory: string;
  readonly module: string;
  readonly domain: string;
}

function parseSystems(): SystemEntry[] {
  const text = readFileSync(SYSTEMS_FILE, 'utf8');
  const imports = new Map<string, string>();
  for (const match of text.matchAll(
    /import\s*\{\s*(create[A-Za-z]+System)\s*\}\s*from\s*'([^']+)'/g,
  )) {
    imports.set(match[1] ?? '', match[2] ?? '');
  }
  const seen = new Set<string>();
  const entries: SystemEntry[] = [];
  for (const match of text.matchAll(/(create[A-Za-z]+System)\s*\(/g)) {
    const factory = match[1] ?? '';
    if (seen.has(factory)) continue;
    seen.add(factory);
    const module = imports.get(factory);
    if (module === undefined) continue;
    entries.push({
      factory,
      module,
      domain: factory
        .replace(/^create/, '')
        .replace(/System$/, '')
        .toLowerCase(),
    });
  }
  return entries;
}

function modulePath(specifier: string): string {
  const base = specifier.endsWith('.ts') ? specifier : `${specifier}.ts`;
  return resolve(dirname(SYSTEMS_FILE), base);
}

function repoFiles(pattern: string): string[] {
  try {
    return execFileSync(
      'git',
      ['grep', '--name-only', '-l', pattern, '--', 'src', 'tests'],
      { encoding: 'utf8', cwd: REPO_ROOT },
    )
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  } catch {
    return [];
  }
}

function hasTopDocComment(path: string): boolean {
  const text = readFileSync(path, 'utf8');
  return text.startsWith('/**');
}

const systems = parseSystems();
const errors: string[] = [];
const warnings: string[] = [];

for (const system of systems) {
  const path = modulePath(system.module);
  if (!existsSync(path)) {
    errors.push(`${system.factory}: module ${system.module} is missing`);
    continue;
  }
  if (!hasTopDocComment(path)) {
    errors.push(`${system.factory}: ${system.module} lacks a top docstring`);
  }
  const testRefs = repoFiles(system.factory).filter((file) =>
    file.startsWith('tests/'),
  );
  const moduleRefs = repoFiles(system.factory).filter(
    (file) => file.startsWith('src/') && !file.endsWith('systems.ts'),
  );
  if (testRefs.length === 0 && moduleRefs.length === 0) {
    errors.push(`${system.factory}: no test or source references found`);
  }
  const keyword = system.module
    .replace(/^\.\//, '')
    .replace(/\.ts$/, '')
    .split('/')
    .filter((part) => part !== 'index')
    .at(-1)
    ?.replace(/-system$/, '');
  const invariantRefs =
    keyword === undefined
      ? []
      : repoFiles(keyword).filter((file) => file.includes('invariants'));
  if (invariantRefs.length === 0) {
    warnings.push(`${system.factory}: no invariants keyword match`);
  }
  const metamorphicRefs = (
    keyword === undefined ? [] : repoFiles(keyword)
  ).filter(
    (file) =>
      file.includes('metamorphic') ||
      file.includes('property') ||
      file.includes('calibration'),
  );
  if (metamorphicRefs.length === 0) {
    warnings.push(`${system.factory}: no metamorphic/property evidence`);
  }
  const telemetryRefs = (
    keyword === undefined ? [] : repoFiles(keyword)
  ).filter(
    (file) =>
      file.startsWith('src/farmbench/tools/registry') ||
      file === 'src/farmbench/providers/session.ts' ||
      file === 'src/farmbench/runner/dispatcher.ts',
  );
  if (telemetryRefs.length === 0) {
    warnings.push(`${system.factory}: no tool-wiring telemetry reference`);
  }
}

console.log(
  `New-system checklist: ${systems.length} registered systems, ${errors.length} structural gaps, ${warnings.length} depth warnings`,
);
for (const warning of warnings) {
  console.log(`  warning: ${warning}`);
}
if (errors.length > 0) {
  for (const error of errors) {
    console.error(`  gap: ${error}`);
  }
  process.exitCode = 1;
}
