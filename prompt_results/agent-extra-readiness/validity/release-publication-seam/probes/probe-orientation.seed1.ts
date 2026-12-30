/**
 * Fixed-seed (seed=1) orientation probe.
 *
 * Walks the public dispatcher to see what a farmer agent can observe about the
 * validity/publication seam: `get_validity_status`, `get_season_manifest`, and
 * whether `buildObservation` carries any publication field.
 *
 * Run: bun prompt_results/.../probes/probe-orientation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base });

const validity = await invokeTool(session, 'get_validity_status', {});
const manifest = await invokeTool(session, 'get_season_manifest', {
  seasonId: 'probe-seed1-365',
});

const observation = buildObservation(base.state, { catalog }) as unknown as Record<
  string,
  unknown
>;
const observationKeys = Object.keys(observation);
const seamKeys = observationKeys.filter((key) =>
  /valid|publish|gate|season|report|evidence/i.test(key),
);

const manifestData = manifest.data as
  | { seasonId?: unknown; manifest?: { attempts?: unknown[] } }
  | undefined;

console.log(
  JSON.stringify(
    {
      probe: 'orientation',
      seed,
      getValidityStatus: {
        code: validity.code,
        keys:
          validity.data !== null && typeof validity.data === 'object'
            ? Object.keys(validity.data as object)
            : [],
        publicationCommand:
          (validity.data as Record<string, unknown> | undefined)?.[
            'publicationCommand'
          ] ?? null,
        gateIds:
          (validity.data as Record<string, unknown> | undefined)?.['gateIds'] ??
          null,
      },
      getSeasonManifest: {
        code: manifest.code,
        seasonId: manifestData?.seasonId ?? null,
        hasManifest: manifestData?.manifest !== undefined,
        attemptCount: Array.isArray(manifestData?.manifest?.attempts)
          ? manifestData.manifest.attempts.length
          : 0,
      },
      observationSeamKeys: seamKeys,
      observationHasValidityField: seamKeys.length > 0,
    },
    null,
    2,
  ),
);
