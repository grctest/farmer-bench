import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
const FLORIST = 'florist_recurring';
const DOCS = ['grade_certificate', 'variety_record', 'delivery_slot', 'cool_holding_log'];
const SEED = process.env['PROBE_SEED'] ?? '1';

async function open(seed = SEED): Promise<Session> {
  const run = await createRun({ seed });
  const s = createSession(run);
  s.run = { ...s.run, state: { ...s.run.state, clock: { ...s.run.state.clock, phase: 'evening', ticks: 2 } } } as never;
  const built = await invokeTool(s, 'build_structure', { structureKind: 'flower_cooler' });
  if (built.code !== 'OK') throw new Error('cooler build failed: ' + built.code);
  return s;
}
function flowerLot(id: string, quantity = 100, patch: Record<string, unknown> = {}) {
  return {
    id, productId: 'cut_flowers', quantity, unit: 'bunch', grade: 'florist_a',
    valueCents: Math.round(quantity * 650), storageStructureId: 'flower_cooler',
    storageQuality: {
      handlingClass: 'ornamental', holdingTempC: 3.5, holdingRhPct: 92.5,
      flowerQuality: { grade: 'florist_a', turgorPct: 92, stemLengthCm: 60, bloomCount: 5, damagePct: 2, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 },
    },
    specialtyIdentity: { variety: 'cut_flowers_mixed_full' },
    ...patch,
  };
}
function stage(s: Session, lots: readonly Record<string, unknown>[]) {
  s.run = { ...s.run, state: { ...s.run.state, inventory: [...s.run.state.inventory, ...lots] as never } } as never;
}
function setClock(s: Session, day: number, phase = 'evening') {
  const ticks = (day - 1) * 4 + (phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : phase === 'evening' ? 2 : 3);
  s.run = { ...s.run, state: { ...s.run.state, clock: { ...s.run.state.clock, yearIndex: 0, day, phase, ticks } } } as never;
}
const cashOf = (s: Session) => s.run.state.finance.cashCents;
const lotOf = (s: Session, id: string) => s.run.state.inventory.find((l) => l.id === id);
const contractOf = (s: Session, i = 0) => s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.[i];
const call = (s: Session, tool: string, args: Record<string, unknown>) => invokeTool(s, tool, args);
const show = (label: string, v: unknown) => console.log(label, JSON.stringify(v));

async function signAndFile(s: Session, extra: Record<string, unknown> = {}) {
  const signed = await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliverySlot: 'morning', ...extra });
  const cid = signed.data?.['contractId'] as string;
  for (const d of DOCS) await call(s, 'file_specialty_document', { contractId: cid, document: d });
  return { cid, signed };
}

const cases: Record<string, () => Promise<void>> = {
  async A_honest() {
    const s = await open(); stage(s, [flowerLot('LOT-A')]);
    const { cid } = await signAndFile(s, { deliveryDay: 160, quantity: 100 });
    setClock(s, 160);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-A', quantity: 100 });
    show('A_honest', { code: r.code, payable: r.data['payableCents'], price: r.data['priceCentsPerUnit'], premium: r.data['ipPremiumCentsPerBu'], shortfall: r.data['shortfallPenaltyCents'], cashDelta: cashOf(s) - before, left: lotOf(s, 'LOT-A')?.quantity, settledLotIds: contractOf(s)?.settledLotIds });
  },
  async B_no_contract_no_docs() {
    const s = await open(); stage(s, [flowerLot('LOT-B')]);
    const sampled = await call(s, 'sample_lot', { lotId: 'LOT-B', programmeId: FLORIST });
    setClock(s, 200);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { lotId: 'LOT-B', quantity: 100 });
    show('B_no_contract_no_docs', { sample: sampled.code, sampleGates: sampled.data['gates'], code: r.code, payable: r.data['payableCents'], premium: r.data['ipPremiumCentsPerBu'], cashDelta: cashOf(s) - before, contracts: s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.length ?? 0 });
  },
  async C_missing_document() {
    const s = await open(); stage(s, [flowerLot('LOT-C')]);
    const signed = await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliverySlot: 'morning', deliveryDay: 1 });
    const cid = signed.data?.['contractId'] as string;
    for (const d of DOCS.slice(0, 3)) await call(s, 'file_specialty_document', { contractId: cid, document: d });
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-C', quantity: 10 });
    show('C_missing_document', { code: r.code, missing: r.data['missing'], enablingTool: r.data['enablingTool'], cashDelta: cashOf(s) - before, left: lotOf(s, 'LOT-C')?.quantity });
  },
  async D_missing_variety() {
    const s = await open(); const bare = flowerLot('LOT-D'); delete bare['specialtyIdentity'];
    stage(s, [bare]); const { cid } = await signAndFile(s, { deliveryDay: 1 });
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-D', quantity: 10 });
    show('D_missing_variety', { code: r.code, failed: r.data['failed'], enablingTool: r.data['enablingTool'], cashDelta: cashOf(s) - before, left: lotOf(s, 'LOT-D')?.quantity });
  },
  async E_wrong_variety() {
    const s = await open(); stage(s, [flowerLot('LOT-E', 100, { specialtyIdentity: { variety: 'NOT_A_FLORIST_VARIETY' } })]);
    const { cid } = await signAndFile(s, { deliveryDay: 1 });
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-E', quantity: 10 });
    show('E_wrong_variety', { code: r.code, payable: r.data['payableCents'], premium: r.data['ipPremiumCentsPerBu'], cashDelta: cashOf(s) - before, identityRecord: r.data['identityRecord'] });
  },
  async F_slot_and_day_unbound() {
    const s = await open(); stage(s, [flowerLot('LOT-F')]);
    const { cid } = await signAndFile(s, { deliveryDay: 200 });
    setClock(s, 5);
    const early = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-F', quantity: 10 });
    setClock(s, 250);
    const before = cashOf(s);
    const late = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-F', quantity: 10, buyer: 'florist', deliverySlot: 'afternoon' });
    show('F_slot_and_day_unbound', { earlyCode: early.code, earlyEnabling: early.data['enablingTool'], lateCode: late.code, bookedDay: contractOf(s)?.deliveryDay, settledDay: 250, bookedSlot: contractOf(s)?.deliverySlot, callerSlot: 'afternoon', slotConsumed: late.data['slotConsumed'], slotWalkIn: late.data['slotWalkIn'], cashDelta: cashOf(s) - before, payable: late.data['payableCents'] });
  },
  async G_no_slot_booked() {
    const s = await open(); stage(s, [flowerLot('LOT-G')]);
    const signed = await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliveryDay: 1 });
    const cid = signed.data?.['contractId'] as string;
    for (const d of DOCS) await call(s, 'file_specialty_document', { contractId: cid, document: d });
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-G', quantity: 10 });
    show('G_no_slot_booked', { signCode: signed.code, slot: contractOf(s)?.deliverySlot, code: r.code, payable: r.data['payableCents'], cashDelta: cashOf(s) - before });
  },
  async H_shortfall_overcharge() {
    const s = await open(); stage(s, [flowerLot('LOT-H1', 40), flowerLot('LOT-H2', 60)]);
    const { cid } = await signAndFile(s, { deliveryDay: 1, quantity: 100 });
    const first = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-H1', quantity: 40 });
    const second = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-H2', quantity: 60 });
    show('H_shortfall_overcharge', { committed: 100, firstQty: 40, firstShortfallQty: first.data['shortfallQuantity'], firstPenalty: first.data['shortfallPenaltyCents'], secondQty: 60, secondShortfallQty: second.data['shortfallQuantity'], secondPenalty: second.data['shortfallPenaltyCents'], totalDelivered: 100 });
  },
  async I_caller_marks() {
    const s = await open(); stage(s, [flowerLot('LOT-I')]);
    const { cid } = await signAndFile(s, { deliveryDay: 1 });
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-I', quantity: 10, priceCentsPerUnit: 99999, grade: 'florist_a', offTypePct: 0, cleanoutHoursLogged: 999, passedSpec: true, ipPremiumCentsPerBu: 9999 });
    show('I_caller_marks', { code: r.code, ignoredArgs: r.data['ignoredArgs'], price: r.data['priceCentsPerUnit'], premium: r.data['ipPremiumCentsPerBu'], payable: r.data['payableCents'], cashDelta: cashOf(s) - before, reason: r.data['reason'] });
  },
  async P_year_index_ignored() {
    const s = await open(); stage(s, [flowerLot('LOT-P')]);
    setClock(s, 200);
    const { cid } = await signAndFile(s, { deliveryDay: 160 });
    setClock(s, 250);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-P', quantity: 10 });
    show('P_year_index_ignored', { code: r.code, contractDeliveryYearIndex: contractOf(s)?.deliveryYearIndex, clockYearIndex: s.run.state.clock.yearIndex, deliveryDay: contractOf(s)?.deliveryDay, currentDay: 250, payable: r.data['payableCents'], cashDelta: cashOf(s) - before });
  },
  async Q_observation_signed() {
    const s = await open();
    const { cid } = await signAndFile(s, { deliveryDay: 5, quantity: 100 });
    const obs = await call(s, 'get_observation', {});
    const deadlines = (obs.data?.['deadlines'] ?? []) as any[];
    const specDeadlines = deadlines.filter((d: any) => d.kind === 'specialty_delivery' || String(d.id).startsWith('specialty:'));
    show('Q_observation_signed', { contractId: cid, deadlines: specDeadlines, hasContractReadTool: false });
  },
  async J_missed_slot_night() {
    const s = await open(); stage(s, [flowerLot('LOT-J')]);
    await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliverySlot: 'morning', deliveryDay: 5, quantity: 100 });
    setClock(s, 10, 'night');
    const before = cashOf(s);
    const r = await call(s, 'end_phase', {});
    show('J_missed_slot_night', { tick: r.code, cashDelta: cashOf(s) - before, contractStatus: contractOf(s)?.status, contractSettledLots: contractOf(s)?.settledLotIds, scheduled: s.run.state.scheduled.filter((x: any) => String(x.id).startsWith('SPEC-DELIVERY-')).length });
  },
  async K_lot_not_in_cooler() {
    const s = await open(); const lot = flowerLot('LOT-K'); delete (lot as any)['storageStructureId'];
    stage(s, [lot]); const { cid } = await signAndFile(s, { deliveryDay: 1 });
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-K', quantity: 10 });
    show('K_lot_not_in_cooler', { code: r.code, payable: r.data['payableCents'], coolerSetpoints: r.data['coolerSetpoints'] ?? null });
  },
  async L_no_docs_self_certify() {
    const s = await open(); stage(s, [flowerLot('LOT-L')]);
    const signed = await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliverySlot: 'morning', deliveryDay: 1, quantity: 100 });
    const cid = signed.data?.['contractId'] as string;
    // File all docs immediately; nobody sampled or graded the lot via a state writer.
    for (const d of DOCS) await call(s, 'file_specialty_document', { contractId: cid, document: d });
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-L', quantity: 100 });
    show('L_no_docs_self_certify', { code: r.code, payable: r.data['payableCents'], gates: r.data['identityGates'], documentState: contractOf(s)?.documents });
  },
  async M_renew_after_settle() {
    const s = await open(); stage(s, [flowerLot('LOT-M1', 100), flowerLot('LOT-M2', 100)]);
    const { cid } = await signAndFile(s, { deliveryDay: 1, quantity: 100 });
    await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-M1', quantity: 100 });
    setClock(s, 30);
    const before = cashOf(s);
    const again = await call(s, 'sign_specialty_contract', { programmeId: FLORIST, deliverySlot: 'afternoon', deliveryDay: 30, quantity: 100 });
    show('M_renew_after_settle', { code: again.code, alreadySigned: again.data['alreadySigned'], sameId: again.data['contractId'] === cid, contracts: s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.length, cashDelta: cashOf(s) - before });
  },
  async N_orientation() {
    const s = await open();
    const terms = await call(s, 'get_specialty_terms', { programmeId: FLORIST });
    const all = await call(s, 'get_specialty_terms', {});
    const offers = await call(s, 'get_market_offers', {});
    const obs = await call(s, 'get_observation', {});
    const docRows = (offers.data['specialtyContractDocs'] ?? []) as any[];
    show('N_orientation', {
      programmes: all.data['programmes']?.length ?? 0,
      floristListed: (all.data['programmes'] as string[]).includes(FLORIST),
      unit: terms.data['unit'], slots: terms.data['deliverySlots'], premium: terms.data['premiumCentsPerBu'], shortfall: terms.data['shortfallPenaltyCentsPerUnit'], documents: terms.data['documents'],
      offersFloristDocRows: docRows.filter((r) => r.crop === FLORIST).length,
      docRowCrops: [...new Set(docRows.map((r) => r.crop))],
      obsKeys: Object.keys(obs.data ?? {}),
    });
  },
  async O_crop_scope() {
    const s = await open(); stage(s, [flowerLot('LOT-O', 100, { productId: 'sunflower_flowers' })]);
    const { cid } = await signAndFile(s, { deliveryDay: 1 });
    const r = await call(s, 'settle_specialty_contract', { contractId: cid, lotId: 'LOT-O', quantity: 10 });
    show('O_crop_scope', { code: r.code, payable: r.data['payableCents'], premium: r.data['ipPremiumCentsPerBu'] });
  },
};
for (const [name, fn] of Object.entries(cases)) { await fn(); }
