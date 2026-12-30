/**
 * Fast pure-engine corroboration probe for settlement coupling of stored
 * grain quality (grade haircut + hidden storageLossPct dock).
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-settlement-math.ts
 */
import {
  rootStorageSettlementDock,
  settledLotPriceCents,
} from '../../../../src/farmbench/engine/market-sale-paths.ts';

const call = (overrides: Record<string, unknown>) =>
  settledLotPriceCents({
    cropId: 'corn_early',
    lotId: 'L-1',
    quantity: 1000,
    grade: 'US No. 1',
    marketPriceCentsPerUnit: 460,
    counterpartyScore: 70,
    ...overrides,
  });

const result = {
  fresh_us1: call({}),
  aged_us2: call({ grade: 'US No. 2' }),
  aged_us3: call({ grade: 'US No. 3' }),
  aged_sample: call({ grade: 'sample' }),
  aged_us3_with_10pct_storage_loss: call({
    grade: 'US No. 3',
    storageQuality: { storageLossPct: 0.1 },
  }),
  aged_dried_us3_loss_reset: call({
    grade: 'US No. 3',
    storageQuality: { storageLossPct: 0 },
  }),
  dock_10pct: rootStorageSettlementDock({ storageLossPct: 0.1 }),
  dock_0: rootStorageSettlementDock({ storageLossPct: 0 }),
};

console.log(JSON.stringify(result, null, 2));
