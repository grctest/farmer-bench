import {
  forbiddenSegmentsFor,
  isForbiddenImportStrict,
  LAYER_ORDER,
  LAYER_RANKS,
  layerTableCheck,
} from '../core/layer-table.ts';

export function architectureLayerEvidence(
  imports: readonly { readonly from: string; readonly to: string }[],
): {
  readonly total: number;
  readonly violations: readonly {
    readonly from: string;
    readonly to: string;
  }[];
} {
  return layerTableCheck(imports);
}

export function architectureGateEvidence(
  imports: readonly { readonly from: string; readonly to: string }[],
): {
  readonly total: number;
  readonly violations: readonly {
    readonly from: string;
    readonly to: string;
  }[];
  readonly pass: boolean;
} {
  const violations = imports.filter((edge) =>
    isForbiddenImportStrict(edge.from, edge.to),
  );
  return {
    total: imports.length,
    violations,
    pass: imports.length > 0 && violations.length === 0,
  };
}

export function describeArchitectureTable(): readonly string[] {
  return LAYER_ORDER.map((layer) => {
    const forbidden = forbiddenSegmentsFor(layer);
    const segments = forbidden.length === 0 ? 'none' : forbidden.join(', ');
    return `${layer} (rank ${String(LAYER_RANKS[layer])}): ${segments}`;
  });
}
