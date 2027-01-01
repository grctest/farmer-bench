/** Header probe: static artifact drift (seal, ruleset, difficulty) with no 365-day recompute. */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { resolveRunConfig } from '../../../../../src/farmbench/engine/run-config.ts';
import {
  referenceArtifactMetadataProblems,
  readReferenceArtifact,
} from '../../../../../scripts/reference-year-common.ts';
import { referenceYearStatus } from '../../../../../src/farmbench/validity/reference-artifact.ts';

const catalog = await loadCatalogBundle();
const shipped = resolveRunConfig(catalog, {});
const artifact = readReferenceArtifact();
const problems = referenceArtifactMetadataProblems(artifact, {
  ruleset: shipped.rulesetId,
  difficulty: shipped.difficulty,
});
console.log(
  JSON.stringify(
    {
      probe: 'reference artifact header drift (no driver recompute)',
      artifactRuleset: artifact['ruleset'],
      artifactDifficulty: artifact['difficulty'] ?? null,
      shippedRuleset: shipped.rulesetId,
      shippedDifficulty: shipped.difficulty,
      status: referenceYearStatus(),
      problems,
    },
    null,
    2,
  ),
);
