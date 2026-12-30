/**
 * Fixed-seed (seed=1) probe: where fuel cost is posted (purchase -> arrival ->
 * yard refuel -> burn) and whether burn double-expenses the same litres.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-04-cost-posting.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const TRACTOR = 'row_crop_tractor_150';
const ATTACH = 'field_cultivator_15ft';

function fuelLedger(state: typeof base.state) {
  const accounts = [
    'fuel',
    'fuel_expense',
    'inventory',
    'prepaid_expenses',
    'repairs',
    'cash',
  ];
  return accounts.map((id) => {
    const row = state.ledger.accounts.find((a) => a.accountId === id);
    return {
      accountId: id,
      debitsCents: row?.debitsCents ?? 0,
      creditsCents: row?.creditsCents ?? 0,
    };
  });
}

function fuelPostings(state: typeof base.state) {
  return state.ledger.postings
    .filter((p) =>
      (p.entries ?? []).some((e) =>
        ['fuel', 'fuel_expense', 'inventory', 'prepaid_expenses'].includes(
          e.accountId,
        ),
      ),
    )
    .map((p) => ({
      id: p.id,
      day: p.day,
      phase: p.phase,
      memo: p.memo,
      entries: p.entries,
    }));
}

// ---- Scenario A: the burn tick itself posts wear only (no second fuel debit)
const burnBase = structuredClone(base.state);
burnBase.machinery = {
  machines: burnBase.machinery.machines.map((m) =>
    m.machineId === TRACTOR ? { ...m, condition: 100 } : m,
  ),
};
const burnSession = createSession({ ...base, state: burnBase });
const startA = await invokeTool(burnSession, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 40,
});
const idA = (startA.data as Record<string, unknown>)['id'] as string;
await invokeTool(burnSession, 'activate_work_order', {
  id: idA,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});
const postingsBefore = burnSession.run.state.ledger.postings.length;
const tankBeforeA = burnSession.run.state.machinery.machines.find(
  (m) => m.machineId === TRACTOR,
)?.fuelTankL;
await invokeTool(burnSession, 'end_phase', {});
const tankAfterA = burnSession.run.state.machinery.machines.find(
  (m) => m.machineId === TRACTOR,
)?.fuelTankL;
const newPostings = burnSession.run.state.ledger.postings
  .slice(postingsBefore)
  .map((p) => ({ id: p.id, memo: p.memo, entries: p.entries }));

// ---- Scenario B: full chain purchase -> arrival -> yard refuel -> burn
const chainBase = structuredClone(base.state);
chainBase.machinery = {
  machines: chainBase.machinery.machines.map((m) =>
    m.machineId === TRACTOR ? { ...m, fuelTankL: 0, condition: 100 } : m,
  ),
};
const chain = createSession({ ...base, state: chainBase });
const purchase = await invokeTool(chain, 'refuel', { litres: 300 });
for (let i = 0; i < 3; i += 1) await invokeTool(chain, 'end_phase', {});
await invokeTool(chain, 'end_day', {});
const lotAfterArrival = chain.run.state.inventory
  .filter((lot) => lot.productId === 'diesel')
  .map((lot) => ({
    id: lot.id,
    quantity: lot.quantity,
    valueCents: lot.valueCents,
  }));
const laidUpAfterNight = chain.run.state.machinery.machines
  .filter((m) => m.laidUp === true)
  .map((m) => m.machineId);
const unlayResults: Record<string, string> = {};
for (const machineId of laidUpAfterNight) {
  const res = await invokeTool(chain, 'unlay_machine', { machineId });
  unlayResults[machineId] = res.code;
}
const yardRefuel = await invokeTool(chain, 'refuel', {
  machineId: TRACTOR,
  litres: 100,
  source: 'yard',
});
const chainStart = await invokeTool(chain, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
  acres: 40,
});
const chainId = (chainStart.data as Record<string, unknown>)['id'] as string;
const chainActivate = await invokeTool(chain, 'activate_work_order', {
  id: chainId,
  machineId: TRACTOR,
  attachmentId: ATTACH,
  operatorId: 'W-owner',
});
const chainPostingsBeforeBurn = chain.run.state.ledger.postings.length;
await invokeTool(chain, 'end_phase', {});
const chainPostingsAfterBurn = chain.run.state.ledger.postings
  .slice(chainPostingsBeforeBurn)
  .map((p) => ({ id: p.id, memo: p.memo, entries: p.entries }));
const financialReport = await invokeTool(chain, 'get_financial_report', {
  category: 'expense',
  days: 1,
});

console.log(
  JSON.stringify(
    {
      seed,
      scenarioA_burnPosting: {
        tankBefore: tankBeforeA,
        tankAfter: tankAfterA,
        litresBurned:
          tankBeforeA === undefined || tankAfterA === undefined
            ? null
            : Math.round((tankBeforeA - tankAfterA) * 100) / 100,
        newPostings,
        newPostingAccounts: newPostings.flatMap((p) =>
          p.entries.map((e) => e.accountId),
        ),
      },
      scenarioB_fullChain: {
        purchaseCode: purchase.code,
        purchaseData: purchase.data,
        lotAfterArrival,
        laidUpAfterNight,
        unlayResults,
        yardRefuelCode: yardRefuel.code,
        yardRefuelData: yardRefuel.data,
        chainActivateCode: chainActivate.code,
        postingsBeforeBurn: chainPostingsBeforeBurn,
        postingsAfterBurn: chainPostingsAfterBurn,
        fuelLedger: fuelLedger(chain.run.state),
        fuelPostings: fuelPostings(chain.run.state),
        financialReportCode: financialReport.code,
        financialReportExpenseRows:
          (financialReport.data as Record<string, unknown>)?.['rows'] ??
          (financialReport.data as Record<string, unknown>)?.['accounts'] ??
          financialReport.data,
      },
    },
    null,
    2,
  ),
);
