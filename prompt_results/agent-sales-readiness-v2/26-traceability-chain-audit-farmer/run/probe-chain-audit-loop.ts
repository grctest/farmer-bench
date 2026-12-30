/**
 * Fixed-seed (seed 1) dispatcher probe for the traceability-chain-audit loop.
 *
 * Seed '1', morning, opening state. Exercises:
 *   - public tool exposure for the chain-audit / provenance / residue surface
 *   - buildObservation lineage + chain audit visibility before a sale
 *   - record_chain_audit mutation, evidence downgrade, and response status echo
 *   - get_chain_audit summary vs buildObservation summary divergence
 *   - a completed plant work order making one duty recordable
 *
 * In-memory only. Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-chain-audit-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';
import { LIFECYCLE_CHAINS } from '../../../../src/farmbench/engine/lifecycle-chains.ts';

const session = createSession(await createRun({ seed: '1' }));
const phase = session.run.state.clock.phase;
const toolNames = availableToolsForState(session.run.state, phase).map(
  (tool) => tool.name,
);
const wanted = [
  'get_chain_audit',
  'record_chain_audit',
  'get_lifecycle_duties',
  'get_lot_provenance',
  'get_food_safety_status',
  'get_residue_status',
  'run_residue_test',
  'get_apiary_quality',
  'sell_product',
  'sell_spot',
  'deliver_to_coop',
  'trade_with_neighbour',
  'donate',
  'verify_field',
];
console.log(
  'TOOLS',
  JSON.stringify(
    wanted.map((name) => ({ name, exposed: toolNames.includes(name) })),
  ),
);

let callSeq = 0;
async function call(name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  callSeq += 1;
  return invokeTool(session, name, args, `probe-${callSeq}`);
}

const st = () => session.run.state as any;

const duties = LIFECYCLE_CHAINS.flatMap((chain) =>
  chain.duties.map((duty) => `${chain.id}/${duty.id}`),
);
console.log('DUTIES', duties.length, JSON.stringify(duties));

// Replace the four opening lots with one traced and one untraced corn lot so
// both land inside the four-lot sales slice.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [
      {
        id: 'L-PROBE-TRACED-CORN',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500000,
        grade: 'US No. 1',
        moisturePct: 14,
        seedLotId: 'SL-PROBE-1',
      },
      {
        id: 'L-PROBE-UNTRACED-CORN',
        productId: 'corn',
        quantity: 1000,
        unit: 'bu',
        valueCents: 500000,
        grade: 'US No. 1',
        moisturePct: 14,
      },
    ],
  },
} as typeof session.run;

const obs = await call('get_observation', {});
const sales = (obs.data as any).sales;
console.log(
  'OBS_LOTS',
  JSON.stringify(
    (sales?.saleableLots ?? []).map((lot: any) => ({
      lotId: lot.lotId,
      traceable: lot.traceable,
      provenanceLotId: lot.provenanceLotId,
      enablingTool: lot.enablingTool,
    })),
  ),
);
console.log(
  'OBS_CHAIN_BEFORE',
  JSON.stringify(sales?.credentials?.chain ?? null),
);

const provenance = await call('get_lot_provenance', {});
console.log(
  'LOT_PROVENANCE',
  JSON.stringify(
    ((provenance.data as any)?.lots ?? []).map((lot: any) => ({
      id: lot.id,
      traceable: lot.traceable,
      provenanceLotId: lot.provenanceLotId,
      sourceLotId: lot.sourceLotId,
    })),
  ),
);

const report0 = await call('get_chain_audit', {});
console.log(
  'AUDIT_INITIAL',
  JSON.stringify({
    summary: (report0.data as any).summary,
    traceable: (report0.data as any).traceable,
    lastAuditDay: (report0.data as any).lastAuditDay,
  }),
);

// Complete without durable evidence: caller says complete, engine downgrades.
const noEvidence = await call('record_chain_audit', {
  chainId: 'crop-season',
  dutyId: 'plant',
  status: 'complete',
  note: 'asserted complete without a work order',
});
console.log(
  'AUDIT_NO_EVIDENCE',
  JSON.stringify({
    code: noEvidence.code,
    responseStatus: (noEvidence.data as any).status,
    storedRecordStatus: (noEvidence.data as any).record?.status,
    recordsAfter: (st().chainAudit?.records ?? []).length,
  }),
);

// Inject a genuine completed plant work order and retry the same duty.
const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    workOrders: [
      ...session.run.state.workOrders,
      {
        id: 'WO-PROBE-PLANT',
        operation: 'plant',
        fieldId,
        acres: 10,
        domain: 'crop',
        machineId: null,
        operatorId: null,
        priority: 1,
        createdTick: 0,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 1,
        startedTick: 0,
        lastProgressTick: 0,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 1000,
          seedUnit: 'seeds',
          populationFactor: 1,
        },
      } as any,
    ],
  },
} as typeof session.run;

const withEvidence = await call('record_chain_audit', {
  chainId: 'crop-season',
  dutyId: 'plant',
  status: 'complete',
  evidenceTool: 'plant_field',
});
console.log(
  'AUDIT_WITH_EVIDENCE',
  JSON.stringify({
    code: withEvidence.code,
    responseStatus: (withEvidence.data as any).status,
    storedRecordStatus: (withEvidence.data as any).record?.status,
    message: withEvidence.code !== 'OK' ? withEvidence.data : undefined,
  }),
);

const report1 = await call('get_chain_audit', {});
console.log(
  'AUDIT_AFTER_ONE',
  JSON.stringify({
    summary: (report1.data as any).summary,
    traceable: (report1.data as any).traceable,
    lastAuditDay: (report1.data as any).lastAuditDay,
  }),
);

const obs2 = await call('get_observation', {});
const chainSlice = (obs2.data as any).sales?.credentials?.chain;
console.log('OBS_CHAIN_AFTER', JSON.stringify(chainSlice));

// A value-added duty the public tool cannot ground in state evidence.
const vaLabel = await call('record_chain_audit', {
  chainId: 'value-added',
  dutyId: 'label',
  status: 'complete',
  evidenceTool: 'file_log_entry',
});
console.log(
  'AUDIT_VA_LABEL',
  JSON.stringify({
    code: vaLabel.code,
    storedRecordStatus: (vaLabel.data as any).record?.status,
  }),
);

// Validation paths.
const badDuty = await call('record_chain_audit', {
  chainId: 'crop-season',
  dutyId: 'not-a-duty',
  status: 'complete',
});
const badEvidence = await call('record_chain_audit', {
  chainId: 'crop-season',
  dutyId: 'plant',
  status: 'complete',
  evidenceTool: 'sell_spot',
});
console.log(
  'AUDIT_VALIDATION',
  JSON.stringify({
    badDutyCode: badDuty.code,
    badEvidenceCode: badEvidence.code,
  }),
);

const lifecycle = await call('get_lifecycle_duties', {});
console.log(
  'LIFECYCLE_DUTIES',
  JSON.stringify({
    chains: ((lifecycle.data as any)?.chains ?? []).length,
    duties: ((lifecycle.data as any)?.duties ?? []).length,
    plantStatus: ((lifecycle.data as any)?.duties ?? []).find(
      (row: any) => row.chainId === 'crop-season' && row.id === 'plant',
    )?.status,
  }),
);


// Direct engine seam check: an engine caller passing an evidenceTool outside
// the duty's published toolNames makes recordChainAudit return state unchanged.
{
  const { recordChainAudit } = await import(
    '../../../../src/farmbench/engine/chain-audit.ts'
  );
  const before = (session.run.state as any).chainAudit?.records?.length ?? 0;
  const unchanged = recordChainAudit(session.run.state, {
    chainId: 'livestock-herd',
    dutyId: 'records',
    status: 'complete',
    evidenceTool: 'manage_livestock',
    note: 'premises id recorded',
  });
  console.log(
    'ENGINE_NOOP_EVIDENCE_TOOL',
    JSON.stringify({
      before,
      after: (unchanged as any).chainAudit?.records?.length ?? 0,
      sameState: unchanged === session.run.state,
    }),
  );
}


// Observation slice vs audit report summary (budget disabled, same state).
{
  const { buildSalesObservationSlices } = await import(
    '../../../../src/farmbench/engine/observe-views.ts'
  );
  const slices = buildSalesObservationSlices(session.run.state, false);
  console.log(
    'OBS_CHAIN_UNBUDGETED',
    JSON.stringify(slices?.credentials?.chain ?? null),
  );
}
