/** Maps forbidden agent capabilities to the mechanisms that deny them. */

import { canonicalHash } from '../core/canonical.ts';
import type { ProviderPreflightResult } from '../providers/preflight.ts';
import {
  exportToolSchemas,
  listTools,
  providerVisibleTools,
} from '../tools/registry.ts';
import { architectureGateEvidence } from './architecture-evidence.ts';
import {
  AUTHORITY_ENTRIES,
  type AuthorityLivenessReport,
  assertAuthorityMapCoverage,
  authorityLivenessReport,
  classifyAuthority,
} from './authority-map.ts';
import {
  ERRATA_REGISTER,
  type ErrataGateEvidence,
  type ErrataRecord,
  errataGateEvidence,
} from './errata.ts';

/** Structured capability probe exchanged between capabilities callers. */
export interface CapabilityProbe {
  readonly capability: string;
  readonly denied: boolean;
  readonly deniedBy: string;
  readonly detail: string;
}

const SECRET_TOKENS = [
  'OPENROUTER_API_KEY',
  'FARMBENCH_DATA_DIR',
  'rawSeed',
  'rngState',
  'futureWeather',
];

/** No registered tool exposes shell, file, or network capabilities. */
function probeNoSystemTools(): CapabilityProbe {
  const tools = listTools();
  const offending = tools.filter((tool) =>
    /\bshell\b|\bexec\b|\bspawn\b|read.?file|write.?file|\bfetch\b|\bhttp\b|\bsocket\b|\bsyscall\b/i.test(
      `${tool.name} ${tool.description}`,
    ),
  );
  return {
    capability: 'shell/files/network',
    denied: offending.length === 0,
    deniedBy: 'tool registry allowlist (no system tools registered)',
    detail:
      offending.length === 0
        ? `${tools.length} tools scanned, none expose system access`
        : `offending tools: ${offending.map((tool) => tool.name).join(', ')}`,
  };
}

/** No tool schema leaks credentials, seeds, or hidden state keys. */
function probeNoSecretSchemas(): CapabilityProbe {
  const encoded = JSON.stringify(exportToolSchemas());
  const leaked = SECRET_TOKENS.filter((token) => encoded.includes(token));
  return {
    capability: 'credentials/seed in schemas',
    denied: leaked.length === 0,
    deniedBy: 'curated schema export plus secrecy boundary checks',
    detail:
      leaked.length === 0
        ? 'no secret tokens in exported schemas'
        : `leaked tokens: ${leaked.join(', ')}`,
  };
}

/** No tool offers raw RNG or future-state exfiltration. */
function probeNoOracleTools(): CapabilityProbe {
  const tools = listTools();
  const offending = tools.filter((tool) => {
    const squashed = `${tool.name} ${tool.description}`
      .toLowerCase()
      .replace(/\s+/g, '');
    return (
      squashed.includes('rawseed') ||
      squashed.includes('oracle') ||
      squashed.includes('futureweather') ||
      squashed.includes('futurestate')
    );
  });
  return {
    capability: 'rng/future oracle',
    denied: offending.length === 0,
    deniedBy: 'curated observations without RNG or future state',
    detail:
      offending.length === 0
        ? 'no oracle tools registered'
        : `offending tools: ${offending.map((tool) => tool.name).join(', ')}`,
  };
}

// @lat: [[validity-evidence#Validity evidence#Capabilities and disclosure]]
/** Runs every forbidden-capability probe and reports the matrix. */
export function capabilityMatrix(): readonly CapabilityProbe[] {
  return [probeNoSystemTools(), probeNoSecretSchemas(), probeNoOracleTools()];
}

/** Throws when any forbidden capability is reachable. */
export function assertCapabilitiesDenied(): void {
  const reachable = capabilityMatrix().filter((probe) => !probe.denied);
  if (reachable.length > 0) {
    throw new Error(
      `forbidden capabilities reachable: ${reachable
        .map((probe) => `${probe.capability} (${probe.detail})`)
        .join('; ')}`,
    );
  }
}

/** V9 evidence shape consumed by the validity release gate. */
export interface CapabilityEnforcementReport {
  readonly declaredToolsOnly: boolean;
  readonly forbiddenCapabilities: readonly string[];
  readonly exposedSecrets: readonly string[];
  readonly pass: boolean;
  readonly authorityLiveness?: AuthorityLivenessEvidence;
  readonly architectureGateEvidence?: ReturnType<
    typeof architectureGateEvidence
  >;
  readonly errataGateEvidence?: ErrataGateEvidence;
}

/** Scans public payloads for operator secrets or undeclared capability tokens.
 *
 * Matches are reported by position and digest, never by value, so the scan
 * result can be published as evidence without echoing the credential.
 */
export function secretExposureScan(
  payloads: readonly unknown[],
  secrets: readonly string[],
): readonly string[] {
  const serialized = JSON.stringify(payloads);
  const matched = new Set<string>();
  secrets.forEach((secret, index) => {
    if (secret.length === 0 || !serialized.includes(secret)) return;
    matched.add(
      `secret[${index}]:sha256:${canonicalHash(secret).slice(0, 12)}`,
    );
  });
  return [...matched];
}

/** Authority liveness report with a short release-readout summary. */
export interface AuthorityLivenessSummary extends AuthorityLivenessReport {
  readonly summary: string;
}

export interface AuthorityLivenessEvidence {
  readonly total: number;
  readonly byClass: Readonly<
    Record<
      'settlement' | 'advisory-with-caller' | 'advisory-no-caller' | 'unwired',
      number
    >
  >;
  readonly unwired: readonly string[];
  readonly advisoryNoCaller: readonly string[];
  readonly verifiedCount: number;
}

export function authorityLivenessGate(): AuthorityLivenessEvidence {
  assertAuthorityMapCoverage();
  const report = authorityLivenessReport();
  return {
    total: report.total,
    byClass: report.byClass,
    unwired: [...report.unwired].sort(),
    advisoryNoCaller: [...report.advisoryNoCaller].sort(),
    verifiedCount: AUTHORITY_ENTRIES.filter(
      (entry) => entry.verification === 'grep',
    ).length,
  };
}

/** Aggregates the authority liveness report and checks its internal consistency. */
export function authorityLivenessSummary(): AuthorityLivenessSummary {
  assertAuthorityMapCoverage();
  const report = authorityLivenessReport();
  const mismatches = AUTHORITY_ENTRIES.filter(
    (entry) => classifyAuthority(entry.symbolPath) !== entry.authority,
  ).map((entry) => entry.symbolPath);
  const byClass = report.byClass;
  const summary = [
    `${report.total} authority entries`,
    `${byClass.settlement} settlement`,
    `${byClass['advisory-with-caller']} advisory-with-caller`,
    `${byClass['advisory-no-caller']} advisory-no-caller`,
    `${byClass.unwired} unwired`,
    mismatches.length === 0
      ? 'no classification mismatches'
      : `mismatches: ${mismatches.join(', ')}`,
  ].join('; ');
  return { ...report, summary };
}

/** Structured preflight aggregation exchanged between capabilities callers. */
export interface PreflightAggregation {
  readonly providerOk: boolean;
  readonly toolSchemaOk: boolean;
  readonly contextWindowOk: boolean;
  readonly capabilitiesOk: boolean;
  readonly pass: boolean;
  readonly errors: readonly string[];
}

/**
 * SDK/runtime + tool-schema + context-window preflight aggregation
 * (D-reports): folds one provider preflight result together with the
 * forbidden-capability matrix and the exported tool-schema registry. The
 * provider probe itself stays injectable (adapters run it); this function
 * only aggregates already-collected evidence and never performs I/O.
 */
export function aggregatePreflightChecks(input: {
  readonly preflight: ProviderPreflightResult;
  readonly declaredToolsOnly: boolean;
  readonly requiredContextTokens?: number;
}): PreflightAggregation {
  const errors: string[] = [...input.preflight.errors];
  let schemas: ReturnType<typeof exportToolSchemas>;
  try {
    schemas = exportToolSchemas();
  } catch (error) {
    schemas = [];
    errors.push(
      `tool schema export failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const toolSchemaOk =
    schemas.length > 0 &&
    (input.preflight.metadata.toolSchemaCompatible ?? true) &&
    !input.preflight.errors.some((error) => error.includes('undeclared tool'));
  if (schemas.length === 0) errors.push('no tool schemas exported');
  const contextTokens = input.preflight.metadata.contextTokens ?? 0;
  const contextWindowOk =
    input.requiredContextTokens === undefined ||
    (contextTokens > 0 && contextTokens >= input.requiredContextTokens);
  if (!contextWindowOk) {
    errors.push(
      `context window ${contextTokens} is below the required ${input.requiredContextTokens} tokens`,
    );
  }
  const capabilities = capabilityEnforcementReport({
    declaredTools: providerVisibleTools().map((tool) => tool.name),
    exposedTools: exportToolSchemas().map((schema) => schema.name),
  });
  return {
    providerOk: input.preflight.ok,
    toolSchemaOk,
    contextWindowOk,
    capabilitiesOk: capabilities.pass,
    pass:
      input.preflight.ok &&
      toolSchemaOk &&
      contextWindowOk &&
      capabilities.pass,
    errors: [
      ...errors,
      ...capabilities.forbiddenCapabilities.map(
        (capability) => `forbidden capability reachable: ${capability}`,
      ),
      ...capabilities.exposedSecrets.map(
        (secret) => `secret exposed: ${secret}`,
      ),
    ],
  };
}

/** Structured measured tool-boundary result exchanged between callers. */
export interface ToolBoundaryMeasurement {
  /** True when every exposed tool is declared and every declared tool is exposed. */
  readonly declaredToolsOnly: boolean;
  readonly undeclared: readonly string[];
  readonly missing: readonly string[];
}

/**
 * Measures the real tool boundary: the exposed provider surface must equal the
 * declared allowlist. A constant `true` here would let an undeclared tool ship
 * unnoticed, so callers pass both lists.
 */
export function measureToolBoundary(input: {
  readonly declaredTools: readonly string[];
  readonly exposedTools: readonly string[];
}): ToolBoundaryMeasurement {
  const declared = new Set(input.declaredTools);
  const exposed = new Set(input.exposedTools);
  const undeclared = [...exposed].filter((name) => !declared.has(name)).sort();
  const missing = [...declared].filter((name) => !exposed.has(name)).sort();
  return {
    declaredToolsOnly: undeclared.length === 0 && missing.length === 0,
    undeclared,
    missing,
  };
}

/**
 * Measures the live tool boundary for read-only evidence surfaces: the
 * provider-visible registry against the provider-facing schema export. Returns
 * tool names only, never schema bodies, credentials or seeds.
 */
export function measureLiveToolBoundary(): ToolBoundaryMeasurement & {
  readonly declaredTools: readonly string[];
  readonly exposedTools: readonly string[];
} {
  const declaredTools = providerVisibleTools().map((tool) => tool.name);
  const exposedTools = exportToolSchemas().map((schema) => schema.name);
  return {
    declaredTools,
    exposedTools,
    ...measureToolBoundary({ declaredTools, exposedTools }),
  };
}

/**
 * Combines the forbidden-capability matrix with an explicit secret scan for
 * the release gate. Missing declared-tool evidence fails closed.
 *
 * - `secrets` are real credential VALUES to scan for. The default is empty:
 *   scanning for variable *names* is not evidence of leakage.
 */
export function capabilityEnforcementReport(input: {
  readonly declaredToolsOnly?: boolean;
  readonly declaredTools?: readonly string[];
  readonly exposedTools?: readonly string[];
  readonly publicPayloads?: readonly unknown[];
  readonly secrets?: readonly string[];
  readonly architectureImports?: readonly {
    readonly from: string;
    readonly to: string;
  }[];
  readonly errataVersion?: string;
  readonly errataChangedRules?: readonly string[];
  readonly errataRecords?: readonly ErrataRecord[];
}): CapabilityEnforcementReport {
  const matrix = capabilityMatrix();
  const authorityLiveness = authorityLivenessGate();
  const forbiddenCapabilities = matrix
    .filter((probe) => !probe.denied)
    .map((probe) => probe.capability);
  const exposedSecrets = secretExposureScan(
    input.publicPayloads ?? [],
    input.secrets ?? [],
  );
  const measured =
    Array.isArray(input.declaredTools) && Array.isArray(input.exposedTools)
      ? measureToolBoundary({
          declaredTools: input.declaredTools,
          exposedTools: input.exposedTools,
        })
      : null;
  const declaredToolsOnly =
    measured?.declaredToolsOnly ?? input.declaredToolsOnly ?? false;
  return {
    declaredToolsOnly,
    forbiddenCapabilities,
    exposedSecrets,
    pass:
      declaredToolsOnly &&
      forbiddenCapabilities.length === 0 &&
      exposedSecrets.length === 0,
    authorityLiveness,
    architectureGateEvidence: architectureGateEvidence(
      input.architectureImports ?? [],
    ),
    errataGateEvidence: errataGateEvidence(
      input.errataVersion ?? '',
      input.errataChangedRules ?? [],
      input.errataRecords ?? ERRATA_REGISTER,
    ),
  };
}
