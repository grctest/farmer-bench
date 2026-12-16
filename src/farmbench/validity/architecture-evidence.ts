import { canonicalHash } from '../core/canonical.ts';
import {
  ARCHITECTURE_TABLE_FINGERPRINT_V1,
  type ArchitectureTableSnapshot,
  architectureTableFingerprint,
  architectureTableSnapshot,
  forbiddenSegmentsFor,
  isForbiddenImportStrict,
  LAYER_ORDER,
  LAYER_RANKS,
  layerTableCheck,
} from '../core/layer-table.ts';

// @lat: [[validity-evidence#Validity evidence#Capabilities and disclosure#Architecture table evidence]]
export interface ArchitectureTableParity {
  readonly expectedFingerprint: string;
  readonly observedFingerprint: string;
  readonly matches: boolean;
}

export function architectureTableParity(
  snapshot: ArchitectureTableSnapshot,
  expectedFingerprint: string = ARCHITECTURE_TABLE_FINGERPRINT_V1,
): ArchitectureTableParity {
  const observedFingerprint = canonicalHash(snapshot);
  const liveFingerprint = architectureTableFingerprint();
  return {
    expectedFingerprint,
    observedFingerprint,
    matches:
      expectedFingerprint === liveFingerprint &&
      expectedFingerprint === observedFingerprint,
  };
}

export function assertArchitectureTableParity(
  snapshot: ArchitectureTableSnapshot,
  expectedFingerprint: string = ARCHITECTURE_TABLE_FINGERPRINT_V1,
): ArchitectureTableParity {
  const parity = architectureTableParity(snapshot, expectedFingerprint);
  if (!parity.matches) {
    throw new RangeError(
      `architecture table parity mismatch: expected ${parity.expectedFingerprint}, observed ${parity.observedFingerprint}`,
    );
  }
  return parity;
}

export function architectureLayerEvidence(
  imports: readonly { readonly from: string; readonly to: string }[],
): {
  readonly total: number;
  readonly violations: readonly {
    readonly from: string;
    readonly to: string;
  }[];
  readonly semantics: 'lenient';
  readonly tableFingerprint: string;
  readonly parity: ArchitectureTableParity;
} {
  const parity = assertArchitectureTableParity(architectureTableSnapshot());
  return {
    ...layerTableCheck(imports),
    semantics: 'lenient',
    tableFingerprint: architectureTableFingerprint(),
    parity,
  };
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
  readonly semantics: 'strict';
  readonly tableFingerprint: string;
  readonly parity: ArchitectureTableParity;
} {
  const violations = imports.filter((edge) =>
    isForbiddenImportStrict(edge.from, edge.to),
  );
  const parity = assertArchitectureTableParity(architectureTableSnapshot());
  return {
    total: imports.length,
    violations,
    pass: imports.length > 0 && violations.length === 0,
    semantics: 'strict',
    tableFingerprint: architectureTableFingerprint(),
    parity,
  };
}

export function describeArchitectureTable(): readonly string[] {
  return LAYER_ORDER.map((layer) => {
    const forbidden = forbiddenSegmentsFor(layer);
    const segments = forbidden.length === 0 ? 'none' : forbidden.join(', ');
    return `${layer} (rank ${String(LAYER_RANKS[layer])}): ${segments}`;
  });
}
