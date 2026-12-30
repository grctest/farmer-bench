/**
 * Fixed-seed (seed 1) observation probe: does buildObservation surface a
 * harvested barley lot's protein/test weight before sale, and does the
 * 900-character sales budget keep buyer terms?
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-observation-barley.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const st = () => session.run.state as any;
const lot = {
  id: 'L-F-001-Z1-BARLEY',
  productId: 'barley',
  quantity: 1200,
  unit: 'bu',
  moisturePct: 12,
  testWeight: 50.6,
  grade: 'malting',
  valueCents: 1200 * 450,
  proteinPct: 11.2,
  germinationPct: 96,
  storageStructureId: 'elevator',
  harvestReport: {
    yieldPotentialPerAcre: 90,
    biologicalYieldPerAcre: 80,
    harvestedYieldPerAcre: 76,
    cumulativeDailyQuality: 0.88,
    qualityHistory: [],
    proteinPct: 11.2,
    germinationPct: 96,
  },
};
(session.run as any).state = {
  ...st(),
  inventory: [...st().inventory, lot],
};
const obs = await invokeTool(session, 'get_observation', {});
const sales = (obs.data as any)?.sales;
const rows = sales?.saleableLots ?? [];
console.log(
  'OBS BARLEY',
  JSON.stringify(
    {
      code: obs.code,
      salesKeys: sales === undefined ? null : Object.keys(sales),
      saleableLotCount: rows.length,
      ids: rows.map((r: any) => r.lotId),
      barleyRow: rows.find((r: any) => r.lotId === lot.id) ?? null,
      buyerTerms: sales?.buyerTerms ?? null,
    },
    null,
    1,
  ),
);
const inv = await invokeTool(session, 'get_inventory', {});
console.log(
  'INVENTORY BARLEY',
  JSON.stringify(
    {
      code: inv.code,
      hasBarley: JSON.stringify(inv.data).includes('L-F-001-Z1-BARLEY'),
    },
  ),
);
