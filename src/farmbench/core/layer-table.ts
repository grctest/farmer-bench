import { canonicalHash } from './canonical.ts';

// @lat: [[architecture#Architecture#Module layers]]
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

export interface AllowedPeerImport {
  readonly from: Layer;
  readonly to: Layer;
}

export const PEER_IMPORTS_ALLOWED: readonly AllowedPeerImport[] = Object.freeze(
  [
    { from: 'runner', to: 'tools' },
    { from: 'season', to: 'providers' },
  ],
);

export interface ArchitectureTableSnapshot {
  readonly layerOrder: readonly Layer[];
  readonly layerRanks: Readonly<Record<Layer, number>>;
  readonly forbiddenSegments: Readonly<Record<Layer, readonly string[]>>;
  readonly engineForbiddenSegments: readonly string[];
  readonly peerImportsAllowed: readonly AllowedPeerImport[];
  readonly ruleSemantics: {
    readonly builtinImportsAllowed: boolean;
    readonly unknownLayerLenient: 'allow';
    readonly unknownLayerStrict: 'forbid';
    readonly strictForbidsUndeclaredPeers: boolean;
  };
}

export function architectureTableSnapshot(): ArchitectureTableSnapshot {
  const forbiddenSegments = Object.fromEntries(
    LAYER_ORDER.map((layer) => [layer, forbiddenSegmentsFor(layer)]),
  ) as Readonly<Record<Layer, readonly string[]>>;
  return {
    layerOrder: [...LAYER_ORDER],
    layerRanks: { ...LAYER_RANKS },
    forbiddenSegments,
    engineForbiddenSegments: [...ENGINE_FORBIDDEN_SEGMENTS],
    peerImportsAllowed: PEER_IMPORTS_ALLOWED.map((edge) => ({ ...edge })),
    ruleSemantics: {
      builtinImportsAllowed: true,
      unknownLayerLenient: 'allow',
      unknownLayerStrict: 'forbid',
      strictForbidsUndeclaredPeers: true,
    },
  };
}

export const ARCHITECTURE_TABLE_FINGERPRINT_V1 =
  'de2c12e3f4f7f56ed35a90b0ffffcbb80929dde7cf0b7074c58bbc7dab9748b7';

export function architectureTableFingerprint(): string {
  return canonicalHash(architectureTableSnapshot());
}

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
  const allowedPeers = PEER_IMPORTS_ALLOWED.filter(
    (edge) => edge.from === fromLayer,
  ).map((edge) => edge.to);
  const peers = LAYER_ORDER.filter(
    (segment) =>
      segment !== fromLayer &&
      LAYER_RANKS[segment] === rank &&
      !allowedPeers.includes(segment),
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
