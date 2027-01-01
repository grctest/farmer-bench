/**
 * Post-fix probe (seed 1) for the V9 tool-boundary-security audit.
 *
 * Confirms the fixed behaviour: the live boundary compares the schema export
 * against the committed allowlist, a bare boolean / empty scan fails closed,
 * and a leaked credential value fails V9.
 */
import {
  capabilityEnforcementReport,
  declaredToolAllowlist,
  measureLiveToolBoundary,
  measureToolBoundary,
} from '../../../../../src/farmbench/validity/capabilities.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';

const boundary = measureLiveToolBoundary();
const realSecret = 'sk-probe-v9-canary-9f3a1c7e';
const leaky = { kind: 'public_report', key: realSecret };

const clean = capabilityEnforcementReport({
  declaredTools: boundary.declaredTools,
  exposedTools: boundary.exposedTools,
  publicPayloads: [{ note: 'no secrets' }],
  secrets: [realSecret],
});
const leak = capabilityEnforcementReport({
  declaredTools: boundary.declaredTools,
  exposedTools: boundary.exposedTools,
  publicPayloads: [leaky],
  secrets: [realSecret],
});
const emptyScan = capabilityEnforcementReport({
  declaredTools: boundary.declaredTools,
  exposedTools: boundary.exposedTools,
  publicPayloads: [leaky],
  secrets: [],
});
const bareBoolean = capabilityEnforcementReport({
  publicPayloads: [{ note: 'no secrets' }],
  secrets: [realSecret],
});
const injected = measureToolBoundary({
  declaredTools: boundary.declaredTools,
  exposedTools: [...boundary.exposedTools, 'shell_exec'],
});
const stubGate = evaluateValidityGates(
  {
    v9: {
      declaredToolsOnly: true,
      forbiddenCapabilities: [],
      exposedSecrets: [],
    },
  },
  { verifySecurity: () => clean },
).find((result) => result.id === 'V9');
const measuredGate = evaluateValidityGates(
  { v9: clean },
  { verifySecurity: () => clean },
).find((result) => result.id === 'V9');

console.log(
  JSON.stringify(
    {
      declaredSourceIsAllowlist:
        JSON.stringify(boundary.declaredTools) ===
        JSON.stringify(declaredToolAllowlist()),
      declaredCount: boundary.declaredTools.length,
      exposedCount: boundary.exposedTools.length,
      undeclared: boundary.undeclared,
      missing: boundary.missing,
      liveBoundaryClean: boundary.declaredToolsOnly,
      injectedDetected:
        injected.declaredToolsOnly === false &&
        injected.undeclared.includes('shell_exec'),
      cleanPass: clean.pass,
      cleanMeasurement: clean.measurement,
      leakPass: leak.pass,
      leakExposed: leak.exposedSecrets,
      emptyScanPass: emptyScan.pass,
      emptyScanMeasurement: emptyScan.measurement,
      bareBooleanPass: bareBoolean.pass,
      stubGatePass: stubGate?.pass,
      stubGateEvidence: stubGate?.evidence,
      measuredGatePass: measuredGate?.pass,
      measuredGateEvidence: measuredGate?.evidence,
    },
    null,
    2,
  ),
);
