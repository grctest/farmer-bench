export const LAYER_ORDER = Object.freeze([
  'core',
  'catalog',
  'engine',
  'tools',
  'runner',
  'providers',
  'season',
  'cli',
  'public',
] as const);

export type Layer = (typeof LAYER_ORDER)[number];

export const LAYER_RANKS: Readonly<Record<Layer, number>> = Object.freeze({
  core: 0,
  catalog: 1,
  engine: 2,
  tools: 3,
  runner: 3,
  providers: 4,
  season: 4,
  cli: 5,
  public: 5,
});

const ENGINE_FORBIDDEN_SEGMENTS: readonly string[] = Object.freeze([
  'tools',
  'providers',
  'runner',
  'observe',
  'persistence',
  'season',
  'validity',
  'cli',
]);

function isLayer(value: string): value is Layer {
  return (LAYER_ORDER as readonly string[]).includes(value);
}

export function forbiddenSegmentsFor(layer: string): readonly string[] {
  if (!isLayer(layer)) return [];
  if (layer === 'engine') return ENGINE_FORBIDDEN_SEGMENTS;
  const rank = LAYER_RANKS[layer];
  return LAYER_ORDER.filter((segment) => LAYER_RANKS[segment] > rank).sort();
}

export function isForbiddenImport(
  fromLayer: string,
  importPath: string,
): boolean {
  if (importPath.startsWith('node:') || importPath.startsWith('bun:'))
    return false;
  const forbidden = forbiddenSegmentsFor(fromLayer);
  if (forbidden.length === 0) return false;
  const pattern = new RegExp(`(?:^|/)(?:${forbidden.join('|')})(?:/|$)`);
  return pattern.test(importPath);
}

export function isForbiddenImportStrict(
  fromLayer: string,
  importPath: string,
): boolean {
  if (!isLayer(fromLayer)) return true;
  if (importPath.startsWith('node:') || importPath.startsWith('bun:'))
    return false;
  const rank = LAYER_RANKS[fromLayer];
  const peers = LAYER_ORDER.filter(
    (segment) => segment !== fromLayer && LAYER_RANKS[segment] === rank,
  );
  const segments = [...new Set([...forbiddenSegmentsFor(fromLayer), ...peers])];
  const pattern = new RegExp(`(?:^|/)(?:${segments.join('|')})(?:/|$)`);
  return pattern.test(importPath);
}

export function layerTableCheck(
  imports: readonly { readonly from: string; readonly to: string }[],
): {
  readonly total: number;
  readonly violations: readonly {
    readonly from: string;
    readonly to: string;
  }[];
} {
  return {
    total: imports.length,
    violations: imports.filter((edge) => isForbiddenImport(edge.from, edge.to)),
  };
}
