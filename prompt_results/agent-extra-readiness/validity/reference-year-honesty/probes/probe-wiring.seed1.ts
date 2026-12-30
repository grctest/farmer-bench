/** Wiring probe: where reference-year drift surfaces and whether an agent-visible tool exposes it. */
import { RELEASE_COMMANDS } from '../../../../../scripts/release.ts';
import { createProductionVerifiers } from '../../../../../src/farmbench/validity/production-verifiers.ts';
import { exportToolSchemas } from '../../../../../src/farmbench/tools/registry.ts';

const production = await createProductionVerifiers({});
const toolNames = exportToolSchemas().map((schema) => schema.name);

console.log(
  JSON.stringify(
    {
      releaseCommands: RELEASE_COMMANDS.map((step) => ({
        name: step.name,
        command: step.command.join(' '),
      })),
      referenceCheckInRelease: RELEASE_COMMANDS.some((step) => step.name === 'reference-check'),
      productionReferencePolicyNonNull: production.results.referencePolicy !== null,
      productionReferencePolicy: production.results.referencePolicy,
      validityToolNames: toolNames.filter((name) => /valid|publish|reference|evidence|release/i.test(name)),
      publishToolExposed: toolNames.includes('publish') || toolNames.includes('publish_release'),
      note: 'Publication runs through scripts/release.ts#runReleaseWorkflow; the only validity tool is read-only get_validity_status.',
    },
    null,
    2,
  ),
);
