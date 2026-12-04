import {
  architectureTableSnapshot,
  forbiddenSegmentsFor as canonicalForbiddenSegmentsFor,
  isForbiddenImport as canonicalIsForbiddenImport,
  LAYER_ORDER as canonicalLayerOrder,
  LAYER_RANKS as canonicalLayerRanks,
  type Layer,
} from '../src/farmbench/core/layer-table.ts';
import { assertArchitectureTableParity } from '../src/farmbench/validity/architecture-evidence.ts';

export type { Layer } from '../src/farmbench/core/layer-table.ts';

export const LAYER_ORDER = canonicalLayerOrder;
export const LAYER_RANKS = canonicalLayerRanks;
export const forbiddenSegmentsFor = canonicalForbiddenSegmentsFor;
export const isForbiddenImport = canonicalIsForbiddenImport;

export const CROSS_CUTTING_LEAVES = ['persistence', 'validity'] as const;

export interface GrandfatheredImport {
  readonly file: string;
  readonly specifier: string;
}

export const GRANDFATHERED_IMPORTS: readonly GrandfatheredImport[] = [
  {
    file: 'src/farmbench/engine/state/invariants-standing-reload.ts',
    specifier: '../../persistence/persisted-json.ts',
  },
  {
    file: 'src/farmbench/tools/registry/foundation.ts',
    specifier: '../../season/manifests.ts',
  },
  {
    file: 'src/farmbench/runner/failure-classification.ts',
    specifier: '../providers/types.ts',
  },
  {
    file: 'src/farmbench/runner/narrative.ts',
    specifier: '../providers/session.ts',
  },
  {
    file: 'src/farmbench/runner/play.ts',
    specifier: '../providers/prompt.ts',
  },
  {
    file: 'src/farmbench/runner/rankability.ts',
    specifier: '../season/orchestration.ts',
  },
  {
    file: 'src/farmbench/runner/results.ts',
    specifier: '../providers/types.ts',
  },
  {
    file: 'src/farmbench/runner/results.ts',
    specifier: '../season/manifests.ts',
  },
  {
    file: 'src/farmbench/runner/results.ts',
    specifier: '../season/orchestration.ts',
  },
  {
    file: 'src/farmbench/providers/cli.ts',
    specifier: '../cli/args.ts',
  },
  {
    file: 'src/farmbench/season/cli.ts',
    specifier: '../cli/args.ts',
  },
];

const IMPORT_PATTERN = /(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g;

function isGrandfathered(filePath: string, specifier: string): boolean {
  const normalizedFile = filePath.replaceAll('\\', '/');
  return GRANDFATHERED_IMPORTS.some(
    (edge) =>
      edge.file === normalizedFile &&
      edge.specifier.replaceAll('\\', '/') ===
        specifier.replaceAll('\\', '/'),
  );
}

export function layerFor(filePath: string): Layer | undefined {
  const normalized = filePath.replaceAll('\\', '/');
  return LAYER_ORDER.find(
    (layer) =>
      normalized === `src/farmbench/${layer}` ||
      normalized.startsWith(`src/farmbench/${layer}/`),
  );
}

export function forbiddenImportInFile(
  filePath: string,
  specifier: string,
): boolean {
  const layer = layerFor(filePath);
  if (layer === undefined) return false;
  return (
    isForbiddenImport(layer, specifier) && !isGrandfathered(filePath, specifier)
  );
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
  assertArchitectureTableParity(architectureTableSnapshot());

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

  const globs = [
    ...LAYER_ORDER.map(
      (layer) => new Bun.Glob(`src/farmbench/${layer}/**/*.ts`),
    ),
    new Bun.Glob('src/farmbench/*.ts'),
  ];
  const paths = new Set<string>();
  for (const glob of globs) {
    for await (const path of glob.scan({ cwd: '.' })) paths.add(path);
  }

  const violations: string[] = [];
  for (const path of paths) {
    const source = await Bun.file(path).text();
    for (const specifier of importSpecifiers(source)) {
      if (forbiddenImportInFile(path, specifier)) {
        violations.push(`${path}: ${specifier}`);
      }
    }
  }

  if (paths.size === 0) {
    throw new Error('Architecture check found no layer source files');
  }
  if (violations.length > 0) {
    throw new Error(`Forbidden upward dependency in ${violations.join('; ')}`);
  }

  console.log(
    `Architecture boundaries passed (${paths.size} layer source file(s)).`,
  );
}

if (import.meta.main) void runGate();
