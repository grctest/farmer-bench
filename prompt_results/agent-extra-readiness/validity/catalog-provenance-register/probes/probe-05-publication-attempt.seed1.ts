/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stage 7: write publication-evidence envelopes for the public
 * `farmbench validity` / `farmbench publish` CLI: the live provenance
 * projection, a stale provenance hash, and an untagged-count envelope.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-05-publication-attempt.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { catalogProvenanceRegister } from '../../../../../src/farmbench/validity/catalog-provenance.ts';
import { collectAutomatedValidityEvidence } from '../../../../../src/farmbench/validity/evidence.ts';

const seed = '1';
const dir = new URL('.', import.meta.url).pathname;
const run = await createRun({ seed });
const register = catalogProvenanceRegister();

const live = collectAutomatedValidityEvidence({
  collectDeterministicChecks: false,
});
writeFileSync(
  `${dir}evidence-live-provenance.json`,
  `${JSON.stringify(live, null, 2)}\n`,
);

const stale = structuredClone(live) as typeof live;
stale.catalogProvenance = {
  ...(stale.catalogProvenance ?? {}),
  provenanceHash: '0'.repeat(64),
};
writeFileSync(
  `${dir}evidence-stale-provenance.json`,
  `${JSON.stringify(stale, null, 2)}\n`,
);

const untagged = structuredClone(live) as typeof live;
untagged.catalogProvenance = {
  ...(untagged.catalogProvenance ?? {}),
  counts: {
    ...(untagged.catalogProvenance?.counts ?? {
      total: 0,
      sourced: 0,
      decision: 0,
      provisional: 0,
      untagged: 0,
    }),
    untagged: 1,
  },
};
writeFileSync(
  `${dir}evidence-untagged-count.json`,
  `${JSON.stringify(untagged, null, 2)}\n`,
);

console.log(
  JSON.stringify(
    {
      seed,
      runCatalogHash: run.catalogHash,
      liveProvenanceHash: register.provenanceHash,
      files: [
        `${dir}evidence-live-provenance.json`,
        `${dir}evidence-stale-provenance.json`,
        `${dir}evidence-untagged-count.json`,
      ],
    },
    null,
    2,
  ),
);
