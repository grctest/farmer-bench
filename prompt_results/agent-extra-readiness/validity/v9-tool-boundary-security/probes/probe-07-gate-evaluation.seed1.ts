/**
 * Fixed-seed (seed 1) probe for the V9 tool-boundary-security farmer audit.
 *
 * Stage 7: does ValidityGateId V9 fail closed on forbidden capabilities,
 * exposed secrets, and a missing claimed-tool evidence / verifier?
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/v9-tool-boundary-security/probes/probe-07-gate-evaluation.seed1.ts
 */
import { validityReleaseReport } from '../../../../../src/farmbench/validity/gates.ts';

const cleanSecurity = {
  declaredToolsOnly: true,
  forbiddenCapabilities: [] as string[],
  exposedSecrets: [] as string[],
};
const cleanVerifier = () => ({
  declaredToolsOnly: true,
  forbiddenCapabilities: [] as string[],
  exposedSecrets: [] as string[],
});

const v9Of = (evidence: Record<string, unknown>, verifiers: Record<string, unknown> = {}) =>
  validityReleaseReport(evidence, verifiers).results.find((r) => r.id === 'V9');

const cases = {
  cleanWithVerifier: v9Of({ v9: cleanSecurity }, { verifySecurity: cleanVerifier }),
  forbiddenCapability: v9Of(
    {
      v9: {
        ...cleanSecurity,
        forbiddenCapabilities: ['shell/files/network'],
      },
    },
    { verifySecurity: cleanVerifier },
  ),
  exposedSecret: v9Of(
    {
      v9: {
        ...cleanSecurity,
        exposedSecrets: ['secret[0]:sha256:0123456789ab'],
      },
    },
    { verifySecurity: cleanVerifier },
  ),
  declaredToolsOnlyFalse: v9Of(
    { v9: { ...cleanSecurity, declaredToolsOnly: false } },
    { verifySecurity: cleanVerifier },
  ),
  verifierMissing: v9Of({ v9: cleanSecurity }, {}),
  verifierNull: v9Of({ v9: cleanSecurity }, { verifySecurity: () => null }),
  verifierDisagrees: v9Of(
    { v9: cleanSecurity },
    {
      verifySecurity: () => ({
        ...cleanSecurity,
        exposedSecrets: ['secret[0]:sha256:0123456789ab'],
      }),
    },
  ),
  v9SectionAbsent: v9Of({}, { verifySecurity: cleanVerifier }),
};

console.log(JSON.stringify(cases, null, 2));
