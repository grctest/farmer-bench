/**
 * Fixed-seed (seed 1) 365-day dispatcher probe for the roll / cancel /
 * force-majeure lens.
 *
 * Every read and mutation goes through the public dispatcher tool surface.
 * The 365-day clock advances through the engine's real `endPhase` (the same
 * call the `end_phase` tool makes), with the standard system set.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/run/probe-roll-cancel.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { marketPrice } from '../../../../src/farmbench/engine/markets.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `rcfm-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const contractsOf = (session: Session) =>
  (stateOf(session).market?.contracts ?? []) as any[];
const contractById = (session: Session, id: string) =>
  contractsOf(session).find((c) => c.id === id);

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
// The contract-side loop settles inside the `markets` system (the only caller
// of `settleDueForwardContracts`), so the clock advances through that system
// exactly as the earlier seed-1 probes do.
const marketSystem = createMarketSystem(run.catalog.grainHandling);
function tick() {
  session.run = endPhase(session.run, [marketSystem] as any, ['markets'] as any, {
    validate: false,
  });
}
function advanceTo(day: number, phase: 'morning' | 'afternoon' | 'evening' = 'morning') {
  let guard = 0;
  while (guard < 5000) {
    guard += 1;
    const clock = stateOf(session).clock;
    if (clock.day === day && clock.phase === phase) return;
    if (clock.day > day) return;
    tick();
  }
}

const out: Record<string, any> = {};
const log = (label: string, value: unknown) => {
  console.log(`\n### ${label}`);
  console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
};

// ---------- 0. Tool schemas as the provider sees them -----------------------
const schemaInfo: Record<string, any> = {};
for (const name of [
  'roll_forward_contract',
  'cancel_forward_contract',
  'claim_force_majeure',
  'file_force_majeure',
  'get_force_majeure',
  'get_contract_terms',
]) {
  const t = TOOL_REGISTRY.find((x) => x.name === name);
  const s = (t?.inputSchema ?? {}) as any;
  schemaInfo[name] = {
    generated: t?.inputSchemaGenerated === true,
    required: s.required ?? null,
    allOf: s.allOf ?? null,
    hasContractId: Object.hasOwn(s.properties ?? {}, 'contract_id') ||
      Object.hasOwn(s.properties ?? {}, 'contractId'),
    hasDeliveryDay: Object.hasOwn(s.properties ?? {}, 'deliveryDay'),
    hasFeeOverride: Object.hasOwn(s.properties ?? {}, 'feeCentsPerUnit') ||
      Object.hasOwn(s.properties ?? {}, 'cancelFeeCents'),
  };
}
log('0 input schema surface', schemaInfo);
out.schemas = schemaInfo;

// ---------- 1. Orientation, day 1 -------------------------------------------
const terms0 = await call(session, 'get_contract_terms', {});
const fm0 = await call(session, 'get_force_majeure', {});
const standing0 = await call(session, 'get_market_standing', {});
const obs0 = await call(session, 'get_observation', {});
out.orientation = {
  contractTermsCode: terms0.code,
  contractTermsKeys: Object.keys((terms0.data as any) ?? {}),
  contractTermsFeeBands: (terms0.data as any)?.feeBands ?? null,
  contractTermsClaim: (terms0.data as any)?.claim ?? null,
  forceMajeure: fm0.data,
  marketStandingCode: standing0.code,
  observationContracts: (obs0.data as any)?.contracts ?? null,
  observationSalesContracts:
    (obs0.data as any)?.sales?.contracts ?? null,
  observationSalesKeys:
    (obs0.data as any)?.sales === undefined
      ? null
      : Object.keys((obs0.data as any).sales).sort(),
};
log('1 orientation', out.orientation);

// ---------- 2. Sign three forward contracts, day 120 -----------------------
advanceTo(120, 'morning');
out.spotAtSign = marketPrice(stateOf(session).market ?? {}, 'corn') ?? 0;

async function sign(deliveryDay: number) {
  const r = await call(session, 'sign_marketing_contract', {
    crop: 'corn',
    buyer: 'spot_elevator',
    qty: 100,
    deliveryDay,
    deliverySlot: 'morning',
    type: 'forward',
  });
  return { code: r.code, id: (r.data as any)?.id, data: r.data };
}
const sigA = await sign(210);
const sigB = await sign(200);
const sigC = await sign(300);
const A = sigA.id as string;
const B = sigB.id as string;
const C = sigC.id as string;
out.signed = { A: sigA, B: sigB, C: sigC };
log('2 signed forward contracts', {
  A: { code: sigA.code, id: A, price: contractById(session, A)?.priceCentsPerUnit },
  B: { code: sigB.code, id: B, price: contractById(session, B)?.priceCentsPerUnit },
  C: { code: sigC.code, id: C, price: contractById(session, C)?.priceCentsPerUnit },
});

const obsAfterSign = await call(session, 'get_observation', {});
out.observationAfterSign = {
  code: obsAfterSign.code,
  salesContracts: (obsAfterSign.data as any)?.sales?.contracts ?? null,
  salesKeys: Object.keys((obsAfterSign.data as any)?.sales ?? {}).sort(),
  topLevelContracts: (obsAfterSign.data as any)?.contracts ?? null,
};
log('2a0 get_observation after signing (does the contract slice appear?)', out.observationAfterSign);

// Contract-state read after signing: does it surface fee bands and enabling tools?
const termsAfterSign = await call(session, 'get_contract_terms', {
  contractId: A,
});
out.contractTermsAfterSign = {
  code: termsAfterSign.code,
  row: ((termsAfterSign.data as any)?.contracts ?? [])[0] ?? null,
  claim: (termsAfterSign.data as any)?.claim ?? null,
};
log('2a get_contract_terms for an open contract', {
  code: out.contractTermsAfterSign.code,
  rowKeys: Object.keys(out.contractTermsAfterSign.row ?? {}),
  feeBands: out.contractTermsAfterSign.row?.feeBands ?? null,
  enablingTool: out.contractTermsAfterSign.row?.enablingTool ?? null,
  claim: out.contractTermsAfterSign.claim,
});

// Caller-supplied price must be rejected before any state change.
const forged = await call(session, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'spot_elevator',
  qty: 10,
  deliveryDay: 150,
  type: 'forward',
  priceCents: 9999,
});
out.callerPriceRejected = { code: forged.code, data: forged.data };
log('2b caller price attempt', out.callerPriceRejected);

// ---------- 3. ROLL: contractId-only call, then workaround -----------------
const cashBeforeRoll = stateOf(session).finance.cashCents;
const rollContractIdOnly = await call(session, 'roll_forward_contract', {
  contractId: A,
  deliveryDay: 240,
});
log('3a roll_forward_contract {contractId, deliveryDay} only', {
  code: rollContractIdOnly.code,
  data: rollContractIdOnly.data,
});
out.rollContractIdOnly = {
  code: rollContractIdOnly.code,
  data: rollContractIdOnly.data,
};

const cashBeforeRoll2 = stateOf(session).finance.cashCents;
const rollWorkaround = await call(session, 'roll_forward_contract', {
  contractId: A,
  positionId: A,
  deliveryDay: 240,
});
const AAfterRoll = contractById(session, A);
out.roll = {
  code: rollWorkaround.code,
  data: rollWorkaround.data,
  cashDelta:
    statusOfRoll(rollWorkaround.code) ? stateOf(session).finance.cashCents - cashBeforeRoll2 : null,
  contract: AAfterRoll ?? null,
};
function statusOfRoll(code: string) {
  return code === 'OK';
}
log('3b roll_forward_contract with positionId workaround', out.roll);

// Caller-supplied fee override at band minimum.
const cashBeforeRoll3 = stateOf(session).finance.cashCents;
const rollLowFee = await call(session, 'roll_forward_contract', {
  contractId: A,
  positionId: A,
  deliveryDay: 250,
  feeCentsPerUnit: 3,
});
out.rollLowFee = {
  code: rollLowFee.code,
  data: rollLowFee.data,
  cashDelta:
    rollLowFee.code === 'OK'
      ? stateOf(session).finance.cashCents - cashBeforeRoll3
      : null,
};
log('3c roll_forward_contract with caller feeCentsPerUnit=3 (band min)', out.rollLowFee);

// ---------- 4. CANCEL -------------------------------------------------------
const spotBeforeCancel = marketPrice(stateOf(session).market ?? {}, 'corn') ?? 0;
const cashBeforeCancel = stateOf(session).finance.cashCents;
const cancelB = await call(session, 'cancel_forward_contract', {
  contractId: B,
});
out.cancel = {
  code: cancelB.code,
  data: cancelB.data,
  spot: spotBeforeCancel,
  contractPrice: sigB.data ? (contractById(session, B)?.priceCentsPerUnit ?? null) : null,
  cashDelta:
    cancelB.code === 'OK'
      ? stateOf(session).finance.cashCents - cashBeforeCancel
      : null,
  statusAfter: contractById(session, B)?.status ?? null,
};
log('4 cancel_forward_contract', out.cancel);

// Caller-supplied cancel fee at band minimum.
const B2 = (await sign(205)).id as string;
const cashBeforeCancel2 = stateOf(session).finance.cashCents;
const cancelLowFee = await call(session, 'cancel_forward_contract', {
  contractId: B2,
  cancelFeeCents: 10,
});
out.cancelLowFee = {
  code: cancelLowFee.code,
  data: cancelLowFee.data,
  cashDelta:
    cancelLowFee.code === 'OK'
      ? stateOf(session).finance.cashCents - cashBeforeCancel2
      : null,
};
log('4b cancel_forward_contract with caller cancelFeeCents=10 (band min)', out.cancelLowFee);

// ---------- 5. FORCE MAJEURE: denied without evidence ----------------------
const deny = await call(session, 'claim_force_majeure', {
  contractId: C,
  filed: true,
  inspectorSignoff: true,
  weatherRecord: true,
});
out.claimDenied = {
  code: deny.code,
  data: deny.data,
  statusAfter: contractById(session, C)?.status ?? null,
};
log('5a claim_force_majeure with caller booleans only', out.claimDenied);

// Probe fixture: the engine derives field trafficability only from the
// agronomy system. Mark one field non-trafficable so the public
// `file_force_majeure` tool can derive zero-trafficability ticks from state.
const stateBeforeFiling = stateOf(session);
const fixtureFields = (stateBeforeFiling.fields ?? []).map((f: any, i: number) =>
  i === 0 ? { ...f, trafficable: false } : f,
);
session.run = {
  ...session.run,
  state: { ...stateBeforeFiling, fields: fixtureFields },
} as typeof session.run;
out.forceMajeureFixture = {
  nonTrafficableFields: fixtureFields.filter((f: any) => !f.trafficable).map((f: any) => f.id),
  note: 'probe fixture: field trafficable is normally written by the agronomy system only',
};
log('5b probe fixture for non-trafficable field state', out.forceMajeureFixture);

const filedRes = await call(session, 'file_force_majeure', {
  evidence: 'spring thaw saturation after storm',
});
const filed = { code: filedRes.code, data: filedRes.data as any };
out.fileForceMajeure = filed;
log('5c file_force_majeure from live field state', filed);

const grant = await call(session, 'claim_force_majeure', {
  contractId: C,
  filed: false,
  inspectorSignoff: false,
  weatherRecord: false,
});
out.claimGranted = {
  code: grant.code,
  data: grant.data,
  statusAfter: contractById(session, C)?.status ?? null,
  deliveredQuantity: contractById(session, C)?.deliveredQuantity ?? null,
};
log('5d claim_force_majeure after filed weather evidence', out.claimGranted);

// ---------- 6. DELIVERY DAY: does relief reconciliation post? ---------------
const reconBefore = (stateOf(session).ledger?.postings ?? []).filter(
  (p: any) => /force-majeure/i.test(String(p.memo ?? '')),
).length;
// advance to the evening before C's delivery day, then cross it
advanceTo(299, 'evening');
const cashBeforeRecon = stateOf(session).finance.cashCents;
advanceTo(301, 'morning');
const reconPostings = (stateOf(session).ledger?.postings ?? []).filter(
  (p: any) => /force-majeure/i.test(String(p.memo ?? '')),
);
const CAfter = contractById(session, C);
out.reconciliation = {
  postingsBefore: reconBefore,
  postingsNow: reconPostings.length,
  cashDeltaAcrossDeliveryDay: stateOf(session).finance.cashCents - cashBeforeRecon,
  sample: reconPostings.slice(0, 2),
  contractC: {
    status: CAfter?.status,
    reconciliationCents: CAfter?.reconciliationCents ?? null,
    deliveredQuantity: CAfter?.deliveredQuantity ?? null,
    shortfallQuantity: CAfter?.shortfallQuantity ?? null,
    settlementCents: CAfter?.settlementCents ?? null,
  },
  notice: (stateOf(session).notices ?? []).find((n: any) =>
    String(n.id ?? '').includes('FORCE-MAJEURE-RECONCILIATION'),
  ) ?? null,
};
log('6 force-majeure reconciliation at delivery day', out.reconciliation);

// ---------- 7. Finish the season -------------------------------------------
advanceTo(365, 'evening');
out.seasonEnd = {
  clock: stateOf(session).clock,
  cashCents: stateOf(session).finance.cashCents,
  navCents: computeNav(stateOf(session)),
  contracts: contractsOf(session).map((c) => ({
    id: c.id,
    status: c.status,
    priceCentsPerUnit: c.priceCentsPerUnit,
    deliveryDay: c.deliveryDay,
    deliveredQuantity: c.deliveredQuantity,
    shortfallQuantity: c.shortfallQuantity,
    settlementCents: c.settlementCents,
    reconciliationCents: c.reconciliationCents ?? null,
  })),
};
log('7 season end (day 365)', out.seasonEnd);

console.log('\n=== SUMMARY ===');
console.log(JSON.stringify(out, null, 2));
