/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stage 1: what the agent can see about catalog registers, hashing and
 * provenance through the public tool surface before it acts.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { catalogProvenanceRegister } from '../../../../../src/farmbench/validity/catalog-provenance.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run);
const tools = availableTools(session);
out.tools = {
  total: tools.length,
  catalogOrProvenanceTools: tools
    .filter((name) =>
      /catalog|provenance|validity|register|hash/i.test(name),
    )
    .sort(),
  hasValidityStatus: tools.includes('get_validity_status'),
  hasObservation: tools.includes('get_observation'),
};

const validityStatus = await invokeTool(session, 'get_validity_status');
out.validityStatus = {
  code: validityStatus.code,
  data: validityStatus.data,
};

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, unknown>;
out.observation = {
  code: obs.code,
  topLevelKeys: Object.keys(obsData).sort(),
  hasEvidenceStatusSummary: Object.hasOwn(obsData, 'evidenceStatusSummary'),
  hasProvenanceGapReport: Object.hasOwn(obsData, 'provenanceGapReport'),
  hasCatalogProvenance: Object.hasOwn(obsData, 'catalogProvenance'),
};

const obsWithGap = await invokeTool(session, 'get_observation', {
  includeProvenanceGapReport: true,
});
const obsWithGapData = obsWithGap.data as Record<string, unknown>;
out.observationWithGapOptIn = {
  code: obsWithGap.code,
  hasProvenanceGapReport: Object.hasOwn(obsWithGapData, 'provenanceGapReport'),
  provenanceGapReport: obsWithGapData['provenanceGapReport'] ?? null,
};

const register = catalogProvenanceRegister();
out.liveRegister = {
  provenanceHash: register.provenanceHash,
  counts: register.counts,
  coverage: register.coverage,
  provisionalGapTotal: register.provisionalGapTotal,
  uncoveredLowConfidence: register.uncoveredLowConfidence,
  retrievalBackedCount: register.retrievalBacked.length,
  standing: register.standing,
};

// The full tag list for the constants the validity surface counts, to check
// whether the agent-facing counts are enough to identify what needs a tag.
out.sampleConstantRows = register.constants.slice(0, 3);
out.validityStatusExposesHashes = JSON.stringify(validityStatus.data ?? {}).includes(
  register.provenanceHash,
);
out.validityStatusExposesConstantList = JSON.stringify(
  validityStatus.data ?? {},
).includes('"constants"');

const observationPlain = JSON.parse(
  JSON.stringify(buildObservation(run.state, { catalog: run.catalog, seed })),
) as Record<string, unknown>;
out.buildObservationKeys = Object.keys(observationPlain).sort();

console.log(JSON.stringify(out, null, 2));
