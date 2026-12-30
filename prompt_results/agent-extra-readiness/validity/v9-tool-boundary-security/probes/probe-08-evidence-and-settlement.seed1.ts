/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 8: does a stub V9 record with a real secret in a public payload get
 * rejected, and does the release path ever supply the secret values it needs
 * to reject it?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-08-evidence-and-settlement.seed1.ts
 */
import { collectAutomatedValidityEvidence } from '../../../../../src/farmbench/validity/evidence.ts';
import { validityReleaseReport } from '../../../../../src/farmbench/validity/gates.ts';
import {
  createProductionVerifiers,
  productionVerifiersSatisfied,
} from '../../../../../src/farmbench/validity/production-verifiers.ts';
import { capabilityEnforcementReport } from '../../../../../src/farmbench/validity/capabilities.ts';

const realSecret = 'sk-probe-v9-canary-9f3a1c7e';
const leakyPublicPayload = {
  kind: 'published_artifact',
  reflected: realSecret,
};

// What the --collect path builds: declared/exposed lists measured, but no
// secret values unless the operator supplied --secret.
const collected = collectAutomatedValidityEvidence({
  publicPayloads: [leakyPublicPayload],
});
const production = await createProductionVerifiers({
  publicPayloads: [leakyPublicPayload],
});

// Stub record: a bare boolean, no measured lists, no secret list.
const stubEvidence = {
  v9: {
    declaredToolsOnly: true,
    forbiddenCapabilities: [],
    exposedSecrets: [],
  },
};
const stubReport = validityReleaseReport(stubEvidence, production.verifiers);
const stubV9 = stubReport.results.find((result) => result.id === 'V9');

// Same stub, but the release path is handed the secret this time (as the
// --secret flag would do through publish-gate).
const productionWithSecret = await createProductionVerifiers({
  publicPayloads: [leakyPublicPayload],
  secrets: [realSecret],
});
const stubReportWithSecret = validityReleaseReport(
  stubEvidence,
  productionWithSecret.verifiers,
);
const stubV9WithSecret = stubReportWithSecret.results.find(
  (result) => result.id === 'V9',
);

const out = {
  collectedV9: collected.v9
    ? {
        declaredToolsOnly: collected.v9.declaredToolsOnly,
        exposedSecrets: collected.v9.exposedSecrets,
        pass: collected.v9.pass,
      }
    : null,
  productionSecurityWithoutSecrets: production.results.security
    ? {
        declaredToolsOnly: production.results.security.declaredToolsOnly,
        exposedSecrets: production.results.security.exposedSecrets,
        pass: production.results.security.pass,
      }
    : null,
  stubV9: stubV9,
  verifiersSatisfied: productionVerifiersSatisfied(
    collected,
    production,
  ),
  stubV9WithSecret: stubV9WithSecret,
  leakStillPassesWithoutSecretFlag: stubV9?.pass === true,
  leakBlockedWithSecretFlag: stubV9WithSecret?.pass === false,
  directScan: capabilityEnforcementReport({
    declaredToolsOnly: true,
    publicPayloads: [leakyPublicPayload],
    secrets: [realSecret],
  }).exposedSecrets,
};

console.log(JSON.stringify(out, null, 2));
