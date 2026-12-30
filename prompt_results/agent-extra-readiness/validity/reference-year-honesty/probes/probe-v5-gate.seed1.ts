/** V5 gate probe: the committed artifact recomputes ReferencePolicyEvidence; mismatches fail closed. */
import { referencePolicyEvidenceFromArtifact } from '../../../../../src/farmbench/validity/reference-artifact.ts';
import { evaluateValidityGates } from '../../../../../src/farmbench/validity/gates.ts';

const recomputed = referencePolicyEvidenceFromArtifact();
if (recomputed === null) throw new Error('artifact recomputation returned null');

function v5Result(evidence: Parameters<typeof evaluateValidityGates>[0], verifier?: () => typeof recomputed) {
  const rows = evaluateValidityGates(
    evidence,
    verifier === undefined ? {} : { verifyReference: verifier },
  );
  return rows.find((row) => row.id === 'V5');
}

const matching = v5Result({ v5: recomputed }, () => recomputed);
const noVerifier = v5Result({ v5: recomputed });
const tamperedNumeric = {
  ...recomputed,
  navCents: recomputed.navCents + 1,
  profitCents: recomputed.profitCents + 1,
};
const tamperedVerdict = v5Result({ v5: tamperedNumeric }, () => recomputed);
const missingSection = v5Result({}, () => recomputed);
const wrongLots = v5Result(
  { v5: { ...recomputed, harvestedCropLots: 3 } },
  () => recomputed,
);

console.log(
  JSON.stringify(
    {
      recomputedFromArtifact: recomputed,
      gateResults: {
        matching,
        noVerifier,
        tamperedNumeric: tamperedVerdict,
        missingSection,
        wrongLots,
      },
      notes: [
        'recomputed is derived from docs/reference/scripted-year-baseline.json, not from the driver',
        'no profitability floor is applied by referencePolicyEvidenceFromArtifact',
      ],
    },
    null,
    2,
  ),
);
