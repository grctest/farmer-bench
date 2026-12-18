/**
 * Fixed-seed dispatcher probe for the flower-specialty-contract audit.
 *
 * Runs through the real tool registry and dispatcher (no mocks of the tools),
 * on a deterministic opening state. It writes nothing outside memory.
 *
 * Usage (from the repository root):
 *   bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts <CASE>
 *   bun prompt_results/.../flower-specialty-probe.ts all
 *
 * Seeds are fixed per case ('1' unless the case name says seed2).
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const FLORIST = 'florist_recurring';
const DOCS = [
  'grade_certificate',
  'variety_record',
  'delivery_slot',
  'cool_holding_log',
];

type Session = ReturnType<typeof createSession>;

async function open(seed = '1'): Promise<Session> {
  // PROBE_SEED re-runs every case on a second fixed seed without editing the
  // case bodies; the documented runs use the per-case default.
  const effectiveSeed = process.env['PROBE_SEED'] ?? seed;
  const run = await createRun({ seed: effectiveSeed });
  // Evening is the phase that admits the M/A/E market tools; ticks 2 is the
  // invariant-consistent tick for day 1, evening (0-based: morning 0).
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: { ...run.state.clock, phase: 'evening', ticks: 2 },
    },
  });
}

function stage(session: Session, lots: readonly Record<string, unknown>[]): void {
  session.run = {
    ...session.run,
    state: { ...session.run.state, inventory: lots as never },
  };
}

function flowerLot(
  id: string,
  quantity = 100,
  patch: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: 'bunch',
    grade: 'florist_a',
    valueCents: Math.round(quantity * 650),
    specialtyIdentity: { variety: 'Proteus' },
    ...patch,
  };
}

const cashOf = (s: Session): number => s.run.state.finance.cashCents;
const lotOf = (s: Session, id: string) =>
  s.run.state.inventory.find((lot) => lot.id === id);
const call = (s: Session, tool: string, args: Record<string, unknown>) =>
  invokeTool(s, tool, args);
const contractOf = (s: Session, index = 0) =>
  s.run.state.extendedSystems?.signedSpecialtyContracts?.contracts?.[index];
const show = (label: string, value: unknown): void =>
  console.log(label, JSON.stringify(value));

async function signedWithDocs(s: Session, extra: Record<string, unknown> = {}) {
  const signed = await call(s, 'sign_specialty_contract', {
    programmeId: FLORIST,
    deliverySlot: 'morning',
    ...extra,
  });
  const contractId = (signed.data as Record<string, unknown>)['contractId'];
  for (const document of DOCS) {
    await call(s, 'file_specialty_document', { contractId, document });
  }
  return contractId;
}

const cases: Record<string, () => Promise<void>> = {
  // Stage 3/5/6/8: honest florist delivery through the signed programme.
  async A_honest() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-A')]);
    const before = cashOf(s);
    const contractId = await signedWithDocs(s, { deliveryDay: 200 });
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-A',
      quantity: 60,
    });
    show('A_honest', {
      settle: settled.code,
      payableCents: settled.data['payableCents'],
      priceCentsPerUnit: settled.data['priceCentsPerUnit'],
      ipPremiumCentsPerBu: settled.data['ipPremiumCentsPerBu'],
      shortfallPenaltyCents: settled.data['shortfallPenaltyCents'],
      cashDeltaCents: cashOf(s) - before,
      lotQuantityLeft: lotOf(s, 'LOT-A')?.quantity,
      settledLotIds: contractOf(s)?.settledLotIds,
      settlementDay: 1,
      bookedDeliveryDay: contractOf(s)?.deliveryDay,
    });
  },

  // The same sale under seed 2: the direction must be stable.
  async A_honest_seed2() {
    const s = await open('2');
    stage(s, [flowerLot('LOT-A')]);
    const before = cashOf(s);
    const contractId = await signedWithDocs(s, { deliveryDay: 200 });
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-A',
      quantity: 60,
    });
    show('A_honest_seed2', {
      settle: settled.code,
      payableCents: settled.data['payableCents'],
      priceCentsPerUnit: settled.data['priceCentsPerUnit'],
      cashDeltaCents: cashOf(s) - before,
    });
  },

  // Stage 6/7: the premium with no signed contract, no filed documents, no slot.
  async B_no_contract() {
    const s = await open('1');
    stage(s, [
      flowerLot('LOT-B', 100, {
        specialtyIdentity: { programmeId: FLORIST, variety: 'Proteus' },
      }),
    ]);
    const before = cashOf(s);
    const sampled = await call(s, 'sample_lot', {
      lotId: 'LOT-B',
      programmeId: FLORIST,
    });
    const settled = await call(s, 'settle_specialty_contract', {
      lotId: 'LOT-B',
      quantity: 100,
    });
    show('B_no_contract', {
      sample: sampled.code,
      identityGates: sampled.data['gates'],
      settle: settled.code,
      payableCents: settled.data['payableCents'],
      ipPremiumCentsPerBu: settled.data['ipPremiumCentsPerBu'],
      contractsSigned: contractOf(s) === undefined ? 0 : 1,
      documentsFiled: 0,
      cashDeltaCents: cashOf(s) - before,
    });
  },

  async B_no_contract_seed2() {
    const s = await open('2');
    stage(s, [
      flowerLot('LOT-B', 100, {
        specialtyIdentity: { programmeId: FLORIST, variety: 'Proteus' },
      }),
    ]);
    const before = cashOf(s);
    await call(s, 'sample_lot', { lotId: 'LOT-B', programmeId: FLORIST });
    const settled = await call(s, 'settle_specialty_contract', {
      lotId: 'LOT-B',
      quantity: 100,
    });
    show('B_no_contract_seed2', {
      settle: settled.code,
      payableCents: settled.data['payableCents'],
      cashDeltaCents: cashOf(s) - before,
    });
  },

  // Stage 6: one missing document blocks and names the enabling tool.
  async C_missing_document() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-C')]);
    const signed = await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST,
      deliverySlot: 'morning',
    });
    const contractId = signed.data['contractId'];
    for (const document of DOCS.slice(0, 3)) {
      await call(s, 'file_specialty_document', { contractId, document });
    }
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-C',
      quantity: 10,
    });
    show('C_missing_document', {
      settle: settled.code,
      missing: settled.data['missing'],
      enablingTool: settled.data['enablingTool'],
      cashDeltaCents: cashOf(s) - before,
      lotQuantity: lotOf(s, 'LOT-C')?.quantity,
    });
  },

  // Stage 3: the identity gate fails closed on absent variety evidence.
  async D_identity_fail() {
    const s = await open('1');
    const bare = flowerLot('LOT-D');
    delete bare['specialtyIdentity'];
    stage(s, [bare]);
    const contractId = await signedWithDocs(s);
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-D',
      quantity: 10,
    });
    show('D_identity_fail', {
      settle: settled.code,
      failed: settled.data['failed'],
      enablingTool: settled.data['enablingTool'],
      cashDeltaCents: cashOf(s) - before,
      lotQuantity: lotOf(s, 'LOT-D')?.quantity,
    });
  },

  // Stage 4: slot and day booked at signing are not checked at settlement.
  async E_slot_and_day_unbound() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-E')]);
    const contractId = await signedWithDocs(s, { deliveryDay: 200 });
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-E',
      quantity: 10,
      buyer: 'florist',
      deliverySlot: 'afternoon',
    });
    show('E_slot_and_day_unbound', {
      cashDeltaCents: cashOf(s) - before,
      settle: settled.code,
      settlementDay: s.run.state.clock.day,
      bookedDeliveryDay: contractOf(s)?.deliveryDay,
      bookedSlot: contractOf(s)?.deliverySlot,
      slotConsumed: settled.data['slotConsumed'],
      slotWalkIn: settled.data['slotWalkIn'],
      payableCents: settled.data['payableCents'],
    });
  },

  // Stage 4/5: a missed slot at Night charges nothing and keeps the contract.
  async F_missed_slot() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-F')]);
    await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST,
      deliverySlot: 'morning',
      deliveryDay: 5,
      quantity: 100,
    });
    // Jump past the slot to the Night of day 10 ((10-1)*4 + 3 = 39 ticks).
    s.run = {
      ...s.run,
      state: {
        ...s.run.state,
        clock: { ...s.run.state.clock, day: 10, phase: 'night', ticks: 39 },
      },
    };
    const before = cashOf(s);
    const tick = await call(s, 'end_phase', {});
    show('F_missed_slot', {
      tick: tick.code,
      cashDeltaCents: cashOf(s) - before,
      counterpartyStanding:
        s.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding ??
        {},
      contractStatus: contractOf(s)?.status,
      specialtyScheduledItems: s.run.state.scheduled.filter((item) =>
        item.id.startsWith('SPEC-DELIVERY-'),
      ).length,
      deliveryMissNotices: s.run.state.notices.filter((notice) =>
        notice.code?.includes('DELIVERY'),
      ).length,
    });
  },

  // Control for F: the identical Night with no contract signed.
  async F_control() {
    const s = await open('1');
    s.run = {
      ...s.run,
      state: {
        ...s.run.state,
        clock: { ...s.run.state.clock, day: 10, phase: 'night', ticks: 39 },
      },
    };
    const before = cashOf(s);
    await call(s, 'end_phase', {});
    show('F_control', { cashDeltaCents: cashOf(s) - before });
  },

  // Stage 5: shortfall is recomputed per call, so a fulfilled contract is charged.
  async G_shortfall_overcharge() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-G1'), flowerLot('LOT-G2', 10)]);
    const signed = await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST,
      deliverySlot: 'morning',
      quantity: 100,
    });
    const contractId = signed.data['contractId'];
    for (const document of DOCS) {
      await call(s, 'file_specialty_document', { contractId, document });
    }
    const first = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-G1',
      quantity: 100,
    });
    const second = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-G2',
      quantity: 10,
    });
    show('G_shortfall_overcharge', {
      committedQuantity: contractOf(s)?.committedQuantity,
      firstShortfallCents: first.data['shortfallPenaltyCents'],
      secondShortfallCents: second.data['shortfallPenaltyCents'],
      secondShortfallQuantity: second.data['shortfallQuantity'],
      secondPayableCents: second.data['payableCents'],
      deliveredBeforeSecond: 100,
    });
  },

  // Stage 5: a late delivery after the slot still pays the full premium.
  async K_late_settle() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-K')]);
    const contractId = await signedWithDocs(s, { deliveryDay: 5 });
    // Day 50 evening ((50-1)*4 + 2 = 198 ticks).
    s.run = {
      ...s.run,
      state: {
        ...s.run.state,
        clock: { ...s.run.state.clock, day: 50, phase: 'evening', ticks: 198 },
      },
    };
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-K',
      quantity: 100,
    });
    show('K_late_settle', {
      cashDeltaCents: cashOf(s) - before,
      settle: settled.code,
      settlementDay: 50,
      bookedDeliveryDay: contractOf(s)?.deliveryDay,
      payableCents: settled.data['payableCents'],
      shortfallPenaltyCents: settled.data['shortfallPenaltyCents'],
    });
  },

  // Stage 4/5: a recurring contract cannot be renewed after it settles.
  async H_renew_blocked() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-H1')]);
    const contractId = await signedWithDocs(s, { quantity: 100 });
    await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-H1',
      quantity: 100,
    });
    const before = cashOf(s);
    const again = await call(s, 'sign_specialty_contract', {
      programmeId: FLORIST,
      deliverySlot: 'afternoon',
    });
    show('H_renew_blocked', {
      cashDeltaCents: cashOf(s) - before,
      code: again.code,
      alreadySigned: again.data['alreadySigned'],
      sameContractId: again.data['contractId'] === contractId,
      contracts: s.run.state.extendedSystems?.signedSpecialtyContracts
        ?.contracts?.length,
      slotAfterRequest: contractOf(s)?.deliverySlot,
      ignoredArgs: again.data['ignoredArgs'],
    });
  },

  // Stage 6: grade and unit refusals.
  async I_grade_and_unit() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-I', 100, { grade: 'cull' })]);
    const contractId = await signedWithDocs(s);
    const cull = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-I',
      quantity: 10,
    });
    const s2 = await open('1');
    stage(s2, [flowerLot('LOT-I2', 100, { unit: 'bu' })]);
    const contractId2 = await signedWithDocs(s2);
    const unit = await call(s2, 'settle_specialty_contract', {
      contractId: contractId2,
      lotId: 'LOT-I2',
      quantity: 10,
    });
    show('I_grade_and_unit', {
      cullCode: cull.code,
      cullAccepted: cull.data['accepted'],
      cullEnablingTool: cull.data['enablingTool'],
      unitCode: unit.code,
      unitEnablingTool: unit.data['enablingTool'] ?? null,
    });
  },

  // Stage 1/2: what the read tools expose before a delivery is attempted.
  async N_orientation() {
    const s = await open('1');
    const terms = await call(s, 'get_specialty_terms', {
      programmeId: FLORIST,
    });
    const allTerms = await call(s, 'get_specialty_terms', {});
    const offers = await call(s, 'get_market_offers', {});
    const docRows = (offers.data['specialtyContractDocs'] ??
      []) as readonly { crop: string; document: string }[];
    show('N_orientation', {
      listedProgrammes: allTerms.data['programmes'],
      floristListed: (allTerms.data['programmes'] as string[]).includes(
        FLORIST,
      ),
      floristUnit: terms.data['unit'],
      floristDeliverySlots: terms.data['deliverySlots'],
      floristShortfallCentsPerUnit: terms.data['shortfallPenaltyCentsPerUnit'],
      floristDocuments: terms.data['documents'],
      floristDocRowsPublished: docRows.filter((row) => row.crop === FLORIST)
        .length,
      programmesWithDocRows: [
        ...new Set(docRows.map((row) => row.crop)),
      ].sort(),
    });
  },

  // Stage 7: caller price/grade/identity marks are echoed, not applied.
  async P_caller_marks() {
    const s = await open('1');
    stage(s, [flowerLot('LOT-P')]);
    const contractId = await signedWithDocs(s);
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-P',
      quantity: 100,
      priceCentsPerUnit: 99999,
      grade: 'florist_a',
      offTypePct: 0,
      cleanoutHoursLogged: 999,
      passedSpec: true,
      ipPremiumCentsPerBu: 9999,
    });
    show('P_caller_marks', {
      settle: settled.code,
      ignoredArgs: settled.data['ignoredArgs'],
      priceCentsPerUnit: settled.data['priceCentsPerUnit'],
      ipPremiumCentsPerBu: settled.data['ipPremiumCentsPerBu'],
      payableCents: settled.data['payableCents'],
      cashDeltaCents: cashOf(s) - before,
    });
  },

  // Stage 3: any non-empty persisted variety string passes the variety gate.
  async Q_wrong_variety() {
    const s = await open('1');
    stage(s, [
      flowerLot('LOT-Q', 100, {
        specialtyIdentity: { variety: 'NOT_A_FLORIST_VARIETY' },
      }),
    ]);
    const contractId = await signedWithDocs(s);
    const before = cashOf(s);
    const settled = await call(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'LOT-Q',
      quantity: 10,
    });
    show('Q_wrong_variety', {
      settle: settled.code,
      persistedVariety: 'NOT_A_FLORIST_VARIETY',
      payableCents: settled.data['payableCents'],
      cashDeltaCents: cashOf(s) - before,
    });
  },
};

const requested = process.argv[2] ?? 'all';
const names = requested === 'all' ? Object.keys(cases) : [requested];
for (const name of names) {
  const run = cases[name];
  if (run === undefined) {
    console.error(`unknown case: ${name}`);
    process.exitCode = 1;
    continue;
  }
  await run();
}
