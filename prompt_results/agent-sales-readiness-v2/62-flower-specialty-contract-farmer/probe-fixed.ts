/**
 * Post-fix evidence probe for the flower-specialty-contract audit (report 62).
 * Runs the real dispatcher tool registry on fixed seeds and prints the
 * behaviour the findings required:
 *   - no signed contract => no premium
 *   - catalog-approved variety required
 *   - published slot required at sign and bound at settlement
 *   - split deliveries never overcharge shortfall
 *   - a missed recurring slot is charged once after the grace window
 *   - documents bind to persisted producers
 *   - programme terms come from catalog JSON, offers reads them
 *   - a fulfilled recurring contract signs a successor
 */
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applySpecialtyDeliveryMisses } from '../../../src/farmbench/engine/market-system.ts';
import {
  FLORIST_PROGRAMME_ID,
  SPECIALTY_PROGRAMME_TERMS,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import { createSession, invokeTool } from '../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
const DOCS = [
  'grade_certificate',
  'variety_record',
  'delivery_slot',
  'cool_holding_log',
  'cleanout_log',
];
const SEED = process.env['PROBE_SEED'] ?? '1';

async function open(seed = SEED): Promise<Session> {
  const run = await createRun({ seed });
  const s = createSession(run);
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, phase: 'evening', ticks: 2 },
    },
  } as never;
  const built = await invokeTool(s, 'build_structure', {
    structureKind: 'flower_cooler',
  });
  if (built.code !== 'OK') throw new Error('cooler build failed: ' + built.code);
  return s;
}

function flowerLot(id: string, quantity = 100, patch: Record<string, unknown> = {}) {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: 'bunch',
    grade: 'florist_a',
    valueCents: Math.round(quantity * 650),
    storageStructureId: 'flower_cooler',
    storageQuality: {
      handlingClass: 'ornamental',
      holdingMode: 'cooler',
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
      flowerQuality: {
        grade: 'florist_a',
        turgorPct: 92,
        stemLengthCm: 60,
        bloomCount: 5,
        damagePct: 2,
        initialVaseLifeDays: 7,
        remainingVaseLifeDays: 7,
      },
    },
    specialtyIdentity: {
      variety: 'cut_flowers_mixed_full',
      cleanoutHoursLogged: 1,
      cleanoutHoursRequired: 1,
    },
    ...patch,
  };
}

function stage(s: Session, lots: readonly Record<string, unknown>[]) {
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      inventory: [...s.run.state.inventory, ...lots] as never,
    },
  } as never;
}

function setClock(s: Session, day: number, phase = 'evening') {
  const ticks =
    (day - 1) * 4 +
    (phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : phase === 'evening' ? 2 : 3);
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, yearIndex: 0, day, phase, ticks },
    },
  } as never;
}

const cashOf = (s: Session) => s.run.state.finance.cashCents;
const lotOf = (s: Session, id: string) =>
  s.run.state.inventory.find((lot) => lot.id === id);
const contractOf = (s: Session, i = 0) =>
  s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.[i];
const call = (s: Session, tool: string, args: Record<string, unknown>) =>
  invokeTool(s, tool, args);
const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));

async function signAndFile(s: Session, extra: Record<string, unknown> = {}) {
  const signed = await call(s, 'sign_specialty_contract', {
    programmeId: FLORIST_PROGRAMME_ID,
    deliverySlot: 'morning',
    deliveryDay: 160,
    quantity: 100,
    ...extra,
  });
  const cid = signed.data?.['contractId'] as string;
  for (const doc of DOCS) {
    await call(s, 'file_specialty_document', { contractId: cid, document: doc });
  }
  return { cid, signed };
}

const cases: Record<string, () => Promise<void>> = {
  async A_honest() {
    const s = await open();
    stage(s, [flowerLot('LOT-A')]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-A',
      quantity: 100,
    });
    show('A_honest', {
      code: r.code,
      payable: r.data['payableCents'],
      cashDelta: cashOf(s) - before,
      left: lotOf(s, 'LOT-A')?.quantity,
      contractStatus: contractOf(s)?.status,
    });
  },
  async B_no_contract() {
    const s = await open();
    stage(s, [flowerLot('LOT-B')]);
    const sampled = await call(s, 'sample_lot', { lotId: 'LOT-B' });
    setClock(s, 160);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', {
      lotId: 'LOT-B',
      quantity: 100,
    });
    show('B_no_contract', {
      sample: sampled.code,
      code: r.code,
      cashDelta: cashOf(s) - before,
      contracts:
        s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts
          ?.length ?? 0,
    });
  },
  async C_wrong_variety() {
    const s = await open();
    stage(s, [
      flowerLot('LOT-C', 100, {
        specialtyIdentity: {
          variety: 'NOT_A_FLORIST_VARIETY',
          cleanoutHoursLogged: 1,
          cleanoutHoursRequired: 1,
        },
      }),
    ]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-C',
      quantity: 100,
    });
    show('C_wrong_variety', {
      code: r.code,
      failed: r.data['failed'],
      cashDelta: cashOf(s) - before,
    });
  },
  async D_missing_slot() {
    const s = await open();
    const r = await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST_PROGRAMME_ID,
      deliveryDay: 160,
      quantity: 100,
    });
    show('D_missing_slot', {
      code: r.code,
      acceptedSlots: r.data['acceptedSlots'],
    });
  },
  async E_slot_mismatch() {
    const s = await open();
    stage(s, [flowerLot('LOT-E')]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    const before = cashOf(s);
    const r = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-E',
      quantity: 100,
      deliverySlot: 'afternoon',
    });
    show('E_slot_mismatch', {
      code: r.code,
      bookedSlot: contractOf(s)?.deliverySlot,
      requestedSlot: 'afternoon',
      cashDelta: cashOf(s) - before,
    });
  },
  async F_split_delivery() {
    const s = await open();
    stage(s, [flowerLot('LOT-F1', 40), flowerLot('LOT-F2', 60)]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    const first = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-F1',
      quantity: 40,
    });
    const second = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-F2',
      quantity: 60,
    });
    show('F_split_delivery', {
      firstCode: first.code,
      firstPenalty: first.data['shortfallPenaltyCents'],
      secondCode: second.code,
      secondPenalty: second.data['shortfallPenaltyCents'],
      remaining: second.data['remainingCommitment'],
      status: contractOf(s)?.status,
    });
  },
  async G_missed_sweep() {
    const s = await open();
    stage(s, [flowerLot('LOT-G')]);
    await signAndFile(s);
    setClock(s, 166);
    const inGrace = applySpecialtyDeliveryMisses(s.run.state, {
      ...s.run.state.clock,
      day: 166,
      phase: 'night',
    });
    const graceDelta = inGrace.finance.cashCents - cashOf(s);
    setClock(s, 168);
    const before = cashOf(s);
    const missed = applySpecialtyDeliveryMisses(s.run.state, {
      ...s.run.state.clock,
      day: 168,
      phase: 'night',
    });
    const again = applySpecialtyDeliveryMisses(missed, {
      ...missed.clock,
      day: 169,
      phase: 'night',
    });
    show('G_missed_sweep', {
      graceDelta,
      missedDelta: missed.finance.cashCents - before,
      secondDelta: again.finance.cashCents - missed.finance.cashCents,
      status: missed.extendedSystems?.signedSpecialtyContracts?.contracts?.[0]
        ?.status,
    });
  },
  async H_doc_producers() {
    const s = await open();
    stage(s, [
      flowerLot('LOT-H', 100, {
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality: {
            grade: 'florist_a',
            turgorPct: 92,
            stemLengthCm: 60,
            bloomCount: 5,
            damagePct: 2,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      }),
    ]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    const r = await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-H',
      quantity: 100,
    });
    show('H_doc_producers', { code: r.code, failed: r.data['failed'] });
  },
  async I_reads() {
    const s = await open();
    const { cid } = await signAndFile(s);
    const status = await call(s, 'get_specialty_contract_status', {
      contractId: cid,
    });
    const offers = await call(s, 'get_market_offers', {});
    const rows = (offers.data['specialtyContractDocs'] ?? []) as {
      crop: string;
    }[];
    const florist = SPECIALTY_PROGRAMME_TERMS.find(
      (terms) => terms.programmeId === FLORIST_PROGRAMME_ID,
    );
    show('I_reads', {
      statusCode: status.code,
      contracts: status.data['contracts']?.length ?? 0,
      row: (status.data['contracts'] as Record<string, unknown>[] | undefined)?.[0],
      floristDocRows: rows.filter((row) => row.crop === FLORIST_PROGRAMME_ID)
        .length,
      termsDocuments: florist?.documents,
      approvedVarietyIds: florist?.approvedVarietyIds,
    });
  },
  async J_renew() {
    const s = await open();
    stage(s, [flowerLot('LOT-J')]);
    const { cid } = await signAndFile(s);
    setClock(s, 160);
    await call(s, 'settle_specialty_contract', {
      contractId: cid,
      lotId: 'LOT-J',
      quantity: 100,
    });
    const renewed = await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST_PROGRAMME_ID,
      deliverySlot: 'afternoon',
      deliveryDay: 160,
      quantity: 50,
    });
    show('J_renew', {
      code: renewed.code,
      alreadySigned: renewed.data['alreadySigned'] ?? false,
      newContractId: renewed.data['contractId'],
      originalContractId: cid,
      contracts:
        s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.length,
      originalStatus: contractOf(s)?.status,
    });
  },
};

for (const [name, fn] of Object.entries(cases)) {
  await fn();
}
