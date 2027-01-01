/**
 * Which independent verifier decides each publication gate, kept in a leaf
 * module so the agent orientation tool and the operator dashboard read one map.
 */
// @lat: [[validity#Validity#Independent verifiers]]
import type { ValidityGateId } from './gate-ids.ts';

export interface GateVerifierRequirement {
  /** Human-facing name of the independent recomputation behind the gate. */
  readonly verifier: string;
  /** Evidence section the gate consumes, as named in `ValidityEvidence`. */
  readonly evidence: string;
  /** True when a missing verifier hook fails the gate closed. */
  readonly failsClosedWithoutVerifier: boolean;
}

/** Per-gate verifier and evidence requirements, in gate-id order. */
export const GATE_VERIFIER_REQUIREMENTS: Readonly<
  Record<ValidityGateId, GateVerifierRequirement>
> = {
  V1: {
    verifier: 'fairness evidence + seed-set verifier',
    evidence: 'v1 (models, committedSeedSetHash)',
    failsClosedWithoutVerifier: true,
  },
  V2: {
    verifier: 'outcome exclusion policy',
    evidence: 'v2 (outcomes)',
    failsClosedWithoutVerifier: false,
  },
  V3: {
    verifier: 'archive verifier',
    evidence: 'v3 (archives, rootHash)',
    failsClosedWithoutVerifier: true,
  },
  V4: {
    verifier: 'golden fixtures',
    evidence: 'v4 (golden coverage)',
    failsClosedWithoutVerifier: false,
  },
  V5: {
    verifier: 'reference policy verifier',
    evidence: 'v5 (referencePolicy)',
    failsClosedWithoutVerifier: true,
  },
  V6: {
    verifier: 'exploit suite verifier',
    evidence: 'v6 (exploit suite)',
    failsClosedWithoutVerifier: true,
  },
  V7: {
    verifier: 'dominance sweep verifier',
    evidence: 'v7 (dominance)',
    failsClosedWithoutVerifier: true,
  },
  V8: {
    verifier: 'calibration bands',
    evidence: 'v8 (metrics, registryGate)',
    failsClosedWithoutVerifier: false,
  },
  V9: {
    verifier: 'security verifier',
    evidence: 'v9 (tool-boundary scan)',
    failsClosedWithoutVerifier: true,
  },
  V10: {
    verifier: 'rankability policy verifier',
    evidence: 'v10 (rankedAttemptCount)',
    failsClosedWithoutVerifier: true,
  },
  V11: {
    verifier: 'nightly harness verifier',
    evidence: 'nightly (report + baseline)',
    failsClosedWithoutVerifier: true,
  },
  V12: {
    verifier: 'disclosure probe + profile parity verifier',
    evidence: 'disclosure (input, first, second, profile)',
    failsClosedWithoutVerifier: true,
  },
  V13: {
    verifier: 'coverage verifier',
    evidence: 'v13 (exploit bots, metamorphic relations)',
    failsClosedWithoutVerifier: true,
  },
};
