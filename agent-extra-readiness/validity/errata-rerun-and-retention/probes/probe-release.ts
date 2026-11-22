/** Publication/release wiring probe: what steps and evidence sections exist. */
import { RELEASE_COMMANDS } from '../scripts/release.ts';

const stepNames = RELEASE_COMMANDS.map((s) => s.name);
const flat = JSON.stringify(RELEASE_COMMANDS);
console.log(
  JSON.stringify(
    {
      releaseSteps: stepNames,
      releaseHasValidityGate: stepNames.some((n) =>
        /valid|gate|errata|drift|rerun|replace/i.test(n),
      ),
      releaseCommandMentionsPolicy: /errata|drift|rerun|replace|validity:gates/i.test(
        flat,
      ),
      releaseStepCount: stepNames.length,
    },
    null,
    2,
  ),
);
