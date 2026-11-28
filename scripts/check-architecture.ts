/**
 * Architecture boundary check: rejects imports that point up the layer graph.
 *
 * Layer order, lowest to highest:
 *   core < catalog < engine < {tools, runner} < {providers, season} < cli/public
 *
 * `persistence` and `validity` are cross-cutting leaf-only consumers: they may
 * consume from any layer but nothing should depend on their concrete shape.
 * The table below and `forbiddenSegmentsFor` are shared with the unit test so
 * the gate and the test cannot drift into two different definitions of an
 * "upward" import.
 *
 * TODO(F-01/F-02/F-03/F-04/F-05): only the `engine` hop is enforced today.
 * Several known upward edges (settings -> runner, tools -> runner/season,
 * providers/season -> cli, persistence -> runner/engine) still exist in the
 * tree and are owned by separate source refactors. Enforce the full table once
 * those edges are removed; the helper already returns the per-layer rule.
 */
export const LAYER_ORDER = [
  'core',
  'catalog',
  'engine',
  'tools',
  'runner',
  'providers',
  'season',
  'cli',
  'public',
] as const;

export type Layer = (typeof LAYER_ORDER)[number];

export const LAYER_RANKS: Readonly<Record<Layer, number>> = {
  core: 0,
  catalog: 1,
  engine: 2,
  tools: 3,
  runner: 3,
  providers: 4,
  season: 4,
  cli: 5,
  public: 5,
};

export const CROSS_CUTTING_LEAVES = ['persistence', 'validity'] as const;

const IMPORT_PATTERN = /(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g;

/** Engine sources additionally forbid `observe`, `persistence`, `validity`, `season`, `cli`. */
const ENGINE_FORBIDDEN_SEGMENTS = [
  'tools',
  'providers',
  'runner',
  'observe',
  'persistence',
  'season',
  'validity',
  'cli',
] as const;

/** Resolve the layer a repository path belongs to, if it names a known layer. */
function layerFor(filePath: string): Layer | undefined {
  const normalized = filePath.replaceAll('\\', '/');
  for (const layer of LAYER_ORDER) {
    if (
      normalized === `src/farmbench/${layer}` ||
      normalized.startsWith(`src/farmbench/${layer}/`) ||
      normalized === `${layer}` ||
      normalized.startsWith(`${layer}/`)
    ) {
      return layer;
    }
  }
  return undefined;
}

/**
 * Return the path segments that are forbidden as import targets from `filePath`.
 *
 * For engine sources this is the enforced rule (the five legacy segments plus
 * `season`, `validity`, `cli`). For other layers it is the table-derived rule,
 * exposed for callers and tests but not yet enforced by the gate (see TODO).
 */
export function forbiddenSegmentsFor(filePath: string): readonly string[] {
  const layer = layerFor(filePath);
  if (layer === undefined) return [];
  if (layer === 'engine') return ENGINE_FORBIDDEN_SEGMENTS;
  const rank = LAYER_RANKS[layer];
  return LAYER_ORDER.filter((segment) => LAYER_RANKS[segment] > rank).sort();
}

/** True when `specifier` is a forbidden upward import from `filePath`. */
export function isForbiddenImport(
  filePath: string,
  specifier: string,
): boolean {
  if (specifier.startsWith('node:') || specifier.startsWith('bun:'))
    return false;
  const forbidden = forbiddenSegmentsFor(filePath);
  if (forbidden.length === 0) return false;
  const pattern = new RegExp(`(?:^|/)(?:${forbidden.join('|')})(?:/|$)`);
  return pattern.test(specifier);
}

/** All import statements in `source`, yielding their raw specifiers. */
export function importSpecifiers(source: string): string[] {
  const specifiers: string[] = [];
  for (const match of source.matchAll(IMPORT_PATTERN)) {
    if (match[1] !== undefined) specifiers.push(match[1]);
  }
  return specifiers;
}

async function runGate(): Promise<void> {
  const engineFiles = new Bun.Glob('src/farmbench/engine/**/*.ts');
  let checkedFiles = 0;

  const BACKUP_ARTIFACT_GLOB = /(?:\.new|\.bak|\.orig|\.save|\.tmp|-tmp|~)$/;
  const KNOWN_STALE_COPIES = new Set(['src/farmbench/engine/agronomy.ts.new']);
  for (const tree of ['src/**/*', 'tests/**/*', 'scripts/**/*'] as const) {
    const backupArtifacts = new Bun.Glob(tree);
    for await (const path of backupArtifacts.scan({ cwd: '.' })) {
      if (!BACKUP_ARTIFACT_GLOB.test(path)) continue;
      if (KNOWN_STALE_COPIES.has(path)) continue;
      throw new Error(
        `Backup or unfinished source artifact committed: ${path}`,
      );
    }
  }

  for await (const path of engineFiles.scan({ cwd: '.' })) {
    checkedFiles += 1;
    const source = await Bun.file(path).text();
    for (const specifier of importSpecifiers(source)) {
      if (isForbiddenImport(path, specifier)) {
        throw new Error(`Forbidden engine dependency in ${path}: ${specifier}`);
      }
    }
  }

  if (checkedFiles === 0) {
    throw new Error('Architecture check found no engine files');
  }

  console.log(
    `Architecture boundaries passed (${checkedFiles} engine file(s)).`,
  );
}

if (import.meta.main) void runGate();
