/**
 * Assembles V1-V9 publication evidence from already-recorded artifacts.
 * The builder never runs the model or mutates an archive; missing sections
 * remain absent so the release gate fails closed.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { verifyRunArchiveManifest } from '../persistence/archive.ts';
import type { StanceSeparabilityReport } from '../runner/conduct.ts';
import { exportToolSchemas, providerVisibleTools } from '../tools/registry.ts';
import { capabilityEnforcementReport } from './capabilities.ts';
import {
  collectDominanceEvidence,
  collectExploitSuiteEvidence,
} from './exploits.ts';
import {
  type ArchiveGateEvidence,
  type CalibrationMetricEvidence,
  type ExploitSuiteEvidence,
  type FairnessModelEvidence,
  type GoldenCoverageEvidence,
  type OutcomeHandlingEvidence,
  type ReferencePolicyEvidence,
  type SecurityGateEvidence,
  type ValidityEvidence,
  type ValidityVerifiers,
  validityReleaseReport,
} from './gates.ts';

/** Structured validity evidence input exchanged between evidence callers. */
export interface ValidityEvidenceInput {
  readonly committedSeedSetHash?: string;
  readonly models?: readonly FairnessModelEvidence[];
  readonly outcomes?: readonly OutcomeHandlingEvidence[];
  readonly archives?: readonly ArchiveGateEvidence[];
  readonly golden?: GoldenCoverageEvidence;
  readonly referencePolicy?: ReferencePolicyEvidence;
  readonly exploits?: ExploitSuiteEvidence;
  readonly dominance?: {
    readonly strategies: number;
    readonly seeds: number;
    readonly obviousRiskFreeDominant: boolean;
  };
  readonly calibration?: readonly CalibrationMetricEvidence[];
  readonly security?: SecurityGateEvidence;
  readonly stanceSeparability?: StanceSeparabilityReport;
  readonly rankedAttemptCount?: number;
}

// @lat: [[validity-evidence#Validity evidence#Automated evidence assembly]]
/** Builds only the evidence sections that were supplied. */
export function buildValidityEvidence(
  input: ValidityEvidenceInput,
): ValidityEvidence {
  return {
    ...(input.committedSeedSetHash === undefined || input.models === undefined
      ? {}
      : {
          v1: {
            committedSeedSetHash: input.committedSeedSetHash,
            models: input.models,
          },
        }),
    ...(input.outcomes === undefined
      ? {}
      : { v2: { outcomes: input.outcomes } }),
    ...(input.archives === undefined
      ? {}
      : { v3: { archives: input.archives } }),
    ...(input.golden === undefined ? {} : { v4: input.golden }),
    ...(input.referencePolicy === undefined
      ? {}
      : { v5: input.referencePolicy }),
    ...(input.exploits === undefined ? {} : { v6: input.exploits }),
    ...(input.dominance === undefined ? {} : { v7: input.dominance }),
    ...(input.calibration === undefined
      ? {}
      : { v8: { metrics: input.calibration } }),
    ...(input.security === undefined ? {} : { v9: input.security }),
    ...(input.stanceSeparability === undefined
      ? {}
      : { stanceSeparability: input.stanceSeparability }),
    ...(input.rankedAttemptCount === undefined
      ? {}
      : { v10: { rankedAttemptCount: input.rankedAttemptCount } }),
  };
}

/** True only when every supplied section is present and passes. */
export function validityEvidenceComplete(
  evidence: ValidityEvidence,
  verifiers: ValidityVerifiers = {},
): boolean {
  const report = validityReleaseReport(evidence, verifiers);
  return report.publishable && report.results.length >= 9;
}

/** Summarizes missing gate sections for a CI artifact. */
export function missingEvidenceSections(
  evidence: ValidityEvidence,
  verifiers: ValidityVerifiers = {},
): readonly string[] {
  return validityReleaseReport(evidence, verifiers)
    .results.filter((result) => !result.pass)
    .map((result) => result.id);
}

/** Structured automated validity evidence input exchanged between evidence callers. */
export interface AutomatedValidityEvidenceInput extends ValidityEvidenceInput {
  /** Skip deterministic exploit/dominance/security collection when supplied. */
  readonly collectDeterministicChecks?: boolean;
  /** Real credential values to scan for in public payloads (never names). */
  readonly secrets?: readonly string[];
  /** Public payloads that must not contain a secret. */
  readonly publicPayloads?: readonly unknown[];
}

/**
 * M13-09 evidence collector. Deterministic V6/V7/V9 sections are generated
 * from the live harnesses; externally-derived V1-V5/V8 sections remain opt-in
 * and missing sections still fail closed.
 */
export function collectAutomatedValidityEvidence(
  input: AutomatedValidityEvidenceInput = {},
): ValidityEvidence {
  const {
    collectDeterministicChecks = true,
    secrets,
    publicPayloads,
    ...base
  } = input;
  if (!collectDeterministicChecks) return buildValidityEvidence(base);
  // Measure the boundary from the live registry instead of asserting it:
  // declared = registered tools, exposed = the provider-facing schema surface.
  // Declared allowlist = provider-visible registry (placeholders are gated).
  const declaredTools = providerVisibleTools().map((tool) => tool.name);
  const exposedTools = exportToolSchemas().map((schema) => schema.name);
  return buildValidityEvidence({
    ...base,
    exploits: base.exploits ?? collectExploitSuiteEvidence(),
    dominance: base.dominance ?? collectDominanceEvidence(),
    security:
      base.security ??
      capabilityEnforcementReport({
        declaredTools,
        exposedTools,
        ...(secrets === undefined ? {} : { secrets }),
        ...(publicPayloads === undefined ? {} : { publicPayloads }),
      }),
  });
}

/** Structured archive evidence input exchanged between evidence callers. */
export interface ArchiveEvidenceInput {
  readonly directory: string;
  readonly runId?: string;
  readonly requiredRecordsPresent?: boolean;
  readonly reportMatchesSavedScore?: boolean;
}

/** Reads and verifies run archive manifests into V3 gate evidence rows. */
export async function collectArchiveEvidence(
  inputs: readonly ArchiveEvidenceInput[],
): Promise<ArchiveGateEvidence[]> {
  const rows: ArchiveGateEvidence[] = [];
  for (const input of inputs) {
    let runId = input.runId;
    let manifest: {
      readonly runId?: unknown;
      readonly rootHash?: unknown;
    } | null = null;
    try {
      manifest = JSON.parse(
        await readFile(join(input.directory, 'archive.json'), 'utf8'),
      ) as { readonly runId?: unknown; readonly rootHash?: unknown };
    } catch {
      manifest = null;
    }
    if (
      runId === undefined &&
      manifest !== null &&
      typeof manifest.runId === 'string'
    ) {
      runId = manifest.runId;
    }
    const checksumValid =
      runId === undefined
        ? false
        : await verifyRunArchiveManifest(input.directory, runId).catch(
            () => false,
          );
    rows.push({
      runId: runId ?? input.directory,
      checksumValid,
      requiredRecordsPresent: input.requiredRecordsPresent ?? checksumValid,
      reportMatchesSavedScore: input.reportMatchesSavedScore ?? false,
      ...(typeof manifest?.rootHash === 'string'
        ? { rootHash: manifest.rootHash }
        : {}),
    });
  }
  return rows;
}

/** Parses `calibration:report --evidence-out` JSON into V8 gate metrics. */
export function parseCalibrationEvidence(
  value: unknown,
): readonly CalibrationMetricEvidence[] {
  const root =
    value !== null && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : null;
  const section =
    root?.['v8'] !== null && typeof root?.['v8'] === 'object'
      ? (root['v8'] as Record<string, unknown>)
      : root;
  const metrics = section?.['metrics'];
  if (!Array.isArray(metrics)) {
    throw new TypeError('calibration evidence must contain a metrics array');
  }
  return metrics.map((entry, index) => {
    if (entry === null || typeof entry !== 'object') {
      throw new TypeError(`calibration metric ${index} is not an object`);
    }
    const record = entry as Record<string, unknown>;
    if (
      typeof record['id'] !== 'string' ||
      record['id'].length === 0 ||
      typeof record['withinBand'] !== 'boolean'
    ) {
      throw new TypeError(`calibration metric ${index} is invalid`);
    }
    return {
      id: record['id'],
      withinBand: record['withinBand'],
      ...(record['waived'] === true ? { waived: true } : {}),
    };
  });
}
