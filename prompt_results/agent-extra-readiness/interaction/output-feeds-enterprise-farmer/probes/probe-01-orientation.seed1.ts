/**
 * Fixed-seed (seed=1) probe 01: does the public tool surface show source lots,
 * processed outputs, lines, batches and enabling tools before any transformation?
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/output-feeds-enterprise-farmer/probes/probe-01-orientation.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });

// Fixture: a raw pre-transformation lot (documented; not produced by the opening state).
const fixtureState = structuredClone(run.state);
fixtureState.inventory = [
  ...fixtureState.inventory,
  {
    id: 'L-RAW-TOMATO',
    productId: 'tomato',
    quantity: 100,
    unit: 'kg',
    valueCents: 20_000,
    grade: 'A',
  },
];
const session = createSession({ ...run, state: fixtureState });

const obs = await invokeTool(session, 'get_observation', {});
const obsData = obs.data as any;
const inventory = await invokeTool(session, 'get_inventory', {});
const invData = inventory.data as any;
const vaStatus = await invokeTool(session, 'get_value_added_status', {});
const enterpriseStatus = await invokeTool(session, 'get_enterprise_status', {});
const fields = await invokeTool(session, 'get_fields', {});
const profitLevers = await invokeTool(session, 'get_profit_levers', {});

const tools = availableToolsForState(fixtureState, 'morning').map((tool) => tool.name);
const expectedTools = [
  'get_inventory',
  'get_value_added_status',
  'get_postharvest_status',
  'get_enterprise_status',
  'build_processing_line',
  'process_value_added_batch',
  'dispose_expired_finished_good',
  'build_postharvest_line',
  'process_harvest_lot',
  'convert_field_to_energy',
  'settle_energy_contracts',
  'build_digester',
  'settle_biogas_revenue',
  'apply_digestate',
  'sell_direct',
  'sell_product',
  'sell_spot',
];

const inventoryRows = Array.isArray(invData?.items)
  ? invData.items
  : Array.isArray(invData)
    ? invData
    : Array.isArray(invData?.lots)
      ? invData.lots
      : [];

const report = {
  seed,
  probe: 'orientation',
  openingState: {
    cashCents: run.state.finance.cashCents,
    fields: run.state.fields.map((field) => ({ id: field.id, acres: field.acres, hasCrop: field.cropStand !== undefined })),
    inventoryLotCount: run.state.inventory.length,
    livestock: run.state.livestock.map((herd) => ({ id: herd.id, head: herd.head })),
  },
  toolsExposedForState: expectedTools.map((name) => ({ name, exposed: tools.includes(name) })),
  sourceLotVisibility: {
    fixtureLotPresent: inventoryRows.some((lot: any) => lot.id === 'L-RAW-TOMATO'),
    getInventoryCode: inventory.code,
    getInventoryPageKeys: Object.keys(invData ?? {}),
    sampleLot: inventoryRows.find((lot: any) => lot.id === 'L-RAW-TOMATO') ?? null,
  },
  observationVisibility: {
    code: obs.code,
    topLevelKeys: Object.keys(obsData ?? {}),
    hasLineage: Array.isArray(obsData?.lineage),
    lineageCount: obsData?.lineage?.length ?? 0,
    opportunityCount: Array.isArray(obsData?.opportunities) ? obsData.opportunities.length : 0,
  },
  valueAddedStatus: {
    code: vaStatus.code,
    lineCount: (vaStatus.data as any)?.lines?.length ?? null,
    batchCount: (vaStatus.data as any)?.batches?.length ?? null,
    profiles: Object.keys((vaStatus.data as any)?.profiles ?? {}),
    finishedLots: (vaStatus.data as any)?.finishedLots?.length ?? null,
  },
  enterpriseStatus: {
    code: enterpriseStatus.code,
    energySiteCount: (enterpriseStatus.data as any)?.diversified?.energySites?.length ?? null,
    digesterStatusInstalled: (enterpriseStatus.data as any)?.digesterStatus?.installed ?? null,
    digestateLotCount: (enterpriseStatus.data as any)?.digesterStatus?.digestateLots?.length ?? null,
  },
  fieldsCode: fields.code,
  profitLeversCode: profitLevers.code,
};

const outPath = join(dirname(fileURLToPath(import.meta.url)), 'probe-01-orientation.seed1.json');
writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
