/**
 * Fixed-seed (seed 1) probe: default seed germination, malting N guidance and
 * the missing-N-program feed fallback. In-memory only.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-default-seed-and-guidance.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  maltingBarleyHarvestSettlement,
} from '../../../../src/farmbench/engine/crop-completion-harvest.ts';
import { maltingBarleyQuality } from '../../../../src/farmbench/engine/crop-quality.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);

// Default purchased seed (no caller germinationPct)
const defaultOrder = await invokeTool(session, 'order_input', {
  product: 'seed-barley',
  quantity: 3600,
});
log('DEFAULT_SEED_ORDER', {
  code: defaultOrder.code,
  germinationPct: (defaultOrder.data as any)?.seedLot?.germinationPct,
  storageCondition: (defaultOrder.data as any)?.seedLot?.storageCondition,
  quantity: (defaultOrder.data as any)?.quantity,
});

// Caller-supplied germination
const forgedOrder = await invokeTool(session, 'order_input', {
  product: 'seed-barley',
  quantity: 3600,
  germinationPct: 100,
});
log('CALLER_GERMINATION_ORDER', {
  code: forgedOrder.code,
  germinationPct: (forgedOrder.data as any)?.seedLot?.germinationPct,
});

// Malting N guidance with no field / soil-N defaults
const guidance = await invokeTool(session, 'get_malting_n_guidance', {
  fieldId: 'F-001',
});
log('MALTING_N_GUIDANCE', {
  code: guidance.code,
  targetProteinPct: (guidance.data as any)?.targetProteinPct,
  soilNSupplyLbAc: (guidance.data as any)?.soilNSupplyLbAc,
  rateBandLbAc: (guidance.data as any)?.rateBandLbAc,
  germinationPct: (guidance.data as any)?.germinationPct,
  enablingTool: (guidance.data as any)?.enablingTool,
  surfaceZero: (guidance.data as any)?.responseSurface?.[0],
});

// Pure: harvest malting settlement with no recorded N program
const noProgram = maltingBarleyHarvestSettlement({
  cropId: 'barley',
  harvestMoisturePct: 12,
  germinationPct: 96,
  cumulativeQuality: 0.9,
});
log('HARVEST_NO_N_PROGRAM', noProgram);

// Pure: malting acceptance with default 92 germination and in-band protein
const defaultGerm = maltingBarleyQuality({
  proteinPct: 11.0,
  moisturePct: 12,
  germinationPct: 92,
  cumulativeQuality: 0.9,
});
log('MALTING_DEFAULT_GERM_92', defaultGerm);

// Field status shows projected protein for a barley stand only after planting.
log('FIELD_STATUS_PRE_PLANT', {
  hasProjectedProtein: (await invokeTool(session, 'get_field_status', { fieldId: 'F-001' })).data
    ? Object.keys((await invokeTool(session, 'get_field_status', { fieldId: 'F-001' })).data as Record<string, unknown>).filter((k) => k.includes('Protein') || k.includes('TestWeight'))
    : null,
});
