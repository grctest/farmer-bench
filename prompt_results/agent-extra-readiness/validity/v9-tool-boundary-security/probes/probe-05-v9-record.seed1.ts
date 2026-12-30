/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 5: is the V9 evidence record built from measured inputs, or can a bare
 * declaredToolsOnly boolean stand in for a real boundary measurement?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-05-v9-record.seed1.ts
 */
import {
  capabilityEnforcementReport,
  measureLiveToolBoundary,
} from '../../../../../src/farmbench/validity/capabilities.ts';
import { validityReleaseReport } from '../../../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';
import {
  exportToolSchemas,
  providerVisibleTools,
} from '../../../../../src/farmbench/tools/registry.ts';

const declared = providerVisibleTools().map((tool) => tool.name);
const exposed = exportToolSchemas().map((schema) => schema.name);
const live = measureLiveToolBoundary();

// A bare boolean report with no measured lists.
const bareBooleanReport = capabilityEnforcementReport({ declaredToolsOnly: true });
// The same call when a real secret sits in a public payload and no secret values
// are supplied (the default).
const leakyButVacuous = capabilityEnforcementReport({
  declaredToolsOnly: true,
  publicPayloads: [{ leaked: 'sk-probe-v9-canary-9f3a1c7e' }],
});
// Measured call with the live registry lists.
const measuredReport = capabilityEnforcementReport({
  declaredTools: declared,
  exposedTools: exposed,
});
const production = await createProductionVerifiers();

const stubEvidence = {
  v9: {
    declaredToolsOnly: true,
    forbiddenCapabilities: [],
    exposedSecrets: [],
  },
};
const releaseWithBareVerifier = validityReleaseReport(stubEvidence, {
  verifySecurity: () => ({
    declaredToolsOnly: true,
    forbiddenCapabilities: [],
    exposedSecrets: [],
  }),
});
const releaseWithProductionVerifiers = validityReleaseReport(
  stubEvidence,
  production.verifiers,
);

const out = {
  bareBooleanReport: {
    declaredToolsOnly: bareBooleanReport.declaredToolsOnly,
    pass: bareBooleanReport.pass,
  },
  leakyButVacuous: {
    exposedSecrets: leakyButVacuous.exposedSecrets,
    pass: leakyButVacuous.pass,
  },
  measuredReport: {
    declaredToolsOnly: measuredReport.declaredToolsOnly,
    pass: measuredReport.pass,
  },
  liveBoundary: {
    declaredToolsOnly: live.declaredToolsOnly,
    declared: live.declaredTools.length,
    exposed: live.exposedTools.length,
  },
  productionSecurity: production.results.security
    ? {
        declaredToolsOnly: production.results.security.declaredToolsOnly,
        forbiddenCapabilities:
          production.results.security.forbiddenCapabilities,
        exposedSecrets: production.results.security.exposedSecrets,
        pass: production.results.security.pass,
      }
    : null,
  v9StubVerdicts: {
    bareVerifier: releaseWithBareVerifier.results.find((r) => r.id === 'V9'),
    productionVerifiers: releaseWithProductionVerifiers.results.find(
      (r) => r.id === 'V9',
    ),
  },
};

console.log(JSON.stringify(out, null, 2));
