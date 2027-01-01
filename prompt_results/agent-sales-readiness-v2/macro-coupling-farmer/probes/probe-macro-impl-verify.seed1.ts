/**
 * Fixed-seed (seed 1) post-implementation verification probe for the
 * macro-coupling-farmer report. Exercises every fixed seam through the public
 * dispatcher and the shipped registers.
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_REGISTER } from '../../../../src/farmbench/catalog/provisional.ts';
import { SOURCE_REGISTER } from '../../../../src/farmbench/catalog/source-register.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { MACRO_COUPLING_BETAS } from '../../../../src/farmbench/engine/input-market.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { CALIBRATION_BANDS } from '../../../../src/farmbench/validity/calibration.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const market = await invokeTool(session, 'get_input_market', {});
const data = market.data as {
  commodityReference?: Record<string, unknown>;
  products?: Record<string, unknown>[];
};
const fertilizer = data.products?.find(
  (row) => row['productId'] === 'fertilizer-n',
);
const preview = await invokeTool(session, 'get_input_market', {
  quantity: 10,
});
const previewFertilizer = (
  preview.data as { products?: Record<string, unknown>[] }
).products?.find((row) => row['productId'] === 'fertilizer-n');
const rejected = await invokeTool(session, 'get_input_market', {
  commodityMovePct: -95,
});
const bare = {
  ...run.state,
  reputation: {
    ...(run.state.reputation as Record<string, unknown>),
    counterparties: {},
  },
} as typeof run.state;
const freshObservation = buildObservation(bare);
const catalog = await loadCatalogBundle();
const indexedQuotes = (data.products ?? []).filter(
  (row) => row['priceIndexId'] !== null,
);
const out = {
  commodityReference: data.commodityReference ?? null,
  quoteCommodityReference: fertilizer?.['commodityReference'] ?? null,
  quoteCommodityMovePct: fertilizer?.['commodityMovePct'] ?? null,
  energyLeg: {
    allIndexedEnergyMovesZero: indexedQuotes.every(
      (row) => row['energyMovePct'] === 0,
    ),
    allIndexedEnergyBetasZero: indexedQuotes.every(
      (row) => row['betaEnergy'] === 0,
    ),
  },
  quantityPreview: {
    available: previewFertilizer?.['available'] ?? null,
    discountCents: previewFertilizer?.['discountCents'] ?? null,
  },
  buyerTermsOnEmptyCounterparties:
    freshObservation.sales?.buyerTerms?.enablingTool ?? null,
  rejectedUnknownArg: {
    code: rejected.code,
    unsupportedArgs:
      (rejected.data as { unsupportedArgs?: readonly string[] })
        .unsupportedArgs ?? [],
    issuePaths:
      (
        rejected.data as {
          issues?: readonly { path: string }[];
        }
      ).issues?.map((issue) => issue.path) ?? [],
  },
  registration: {
    provisionalRow: PROVISIONAL_REGISTER.some(
      (row) => row.constantId === 'macro-coupling-betas',
    ),
    sourceRow: SOURCE_REGISTER.some(
      (row) => row.constantId === 'macro-coupling-betas',
    ),
    calibrationBand: CALIBRATION_BANDS.some(
      (band) => band.id === 'macro-coupling-betas',
    ),
    manifestRequirementClosed: !catalog.products.unpriced_requirements.some(
      (requirement) => requirement.id === 'input-index-coefficients',
    ),
    betas: MACRO_COUPLING_BETAS,
  },
};
console.log(JSON.stringify(out, null, 2));
