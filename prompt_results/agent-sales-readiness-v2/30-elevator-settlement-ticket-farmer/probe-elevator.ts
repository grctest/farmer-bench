/* Fixed-seed dispatcher probe for the elevator settlement audit.
 * Not a test: a small script that drives the public tool surface once.
 * Run: bun /tmp/opencode/elevator-probe.ts [mode]
 */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import {
  buildSettlementTicket,
  elevatorSettlementCents,
  gradeDiscountTableCents,
  inspectionDefectReveal,
} from '/workspace/farmer-bench/src/farmbench/engine/elevator.ts';
import { gradeDiscountFromPriceCents } from '/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts';
import { buildSalesObservationSlices } from '/workspace/farmer-bench/src/farmbench/engine/observe-views.ts';
import type { FarmState } from '/workspace/farmer-bench/src/farmbench/engine/state/types.ts';

const SEED = '1';

type Lot = FarmState['inventory'][number];

function lot(over: Record<string, unknown>): Lot {
  return {
    id: 'L-PROBE',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
    ...over,
  } as Lot;
}

async function freshRun(extra: (s: FarmState) => FarmState = (s) => s) {
  const loaded = await createRun({ seed: SEED });
  const run = { ...loaded, state: extra(loaded.state) };
  return { run, session: createSession(run) };
}

function cash(session: ReturnType<typeof createSession>): number {
  return session.run.state.finance.cashCents;
}

async function settle(
  setup: (s: FarmState) => FarmState,
  args: Record<string, unknown>,
) {
  const { session } = await freshRun(setup);
  const before = cash(session);
  const result = await invokeTool(session, 'settle_elevator', args);
  const after = cash(session);
  const d = (result.data ?? {}) as Record<string, unknown>;
  return {
    code: result.code,
    ...(result.code === 'OK' ? {} : { raw: result }),
    cashDelta: after - before,
    settlementCents: d['settlementCents'],
    grade: d['grade'],
    priceCentsPerUnit: d['priceCentsPerUnit'],
    paidQuantity: d['paidQuantity'],
    rawQuoteCentsPerBu: d['rawQuoteCentsPerBu'],
    gradeDiscountCents: d['gradeDiscountCents'],
    canonicalGradeHaircutCents: d['canonicalGradeHaircutCents'],
    dryingFeeCents: d['dryingFeeCents'],
    shrinkQuantityBu: d['shrinkQuantityBu'],
    moistureSpreadPts: d['moistureSpreadPts'],
    inspectionDefect: d['inspectionDefect'],
    ignoredArgs: d['ignoredArgs'],
    ticketLines: d['ticketLines'],
    deliveryMissPenaltyCents: d['deliveryMissPenaltyCents'],
    reputationTermsMultiplier: d['reputationTermsMultiplier'],
    buyerReputationScore: d['buyerReputationScore'],
  };
}

const mode = process.argv[2] ?? 'all';

if (mode === 'all' || mode === 'baseline') {
  const r = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-A', grade: 'US No. 2', moisturePct: 16 })] }),
    { lotId: 'L-PROBE-A' },
  );
  console.log('BASELINE', JSON.stringify(r, null, 1));
  // Published helper vs live ticket for the same observable ticket lines.
  const lines = (r.ticketLines ?? []) as { label: string; amountCents: number }[];
  const by = Object.fromEntries(lines.map((l) => [l.label, l.amountCents]));
  const gross = by['gross'] ?? 0;
  const qty = 1000;
  const price = gross / qty;
  const reconstructed = {
    quantityBu: qty,
    priceCentsPerBu: price,
    shrinkQuantityBu: -(by['moisture_shrink'] ?? 0) / price,
    dryingFeeCents: -(by['drying_charge'] ?? 0),
    gradeDiscountCents: -(by['grade_discount'] ?? 0),
    crackedDockageCents: -(by['cracked_grain_dockage'] ?? 0),
    inspectionDockageCents: -(by['inspection_defect'] ?? 0),
    queueCostCents: -(by['queue_idle'] ?? 0),
  };
  console.log(
    'HELPER_VS_TICKET',
    JSON.stringify({
      ticketNet: buildSettlementTicket(reconstructed).netCents,
      elevatorSettlementObject: elevatorSettlementCents(reconstructed),
      elevatorSettlementLegacyNumeric: elevatorSettlementCents(
        qty,
        Math.round(price),
        -(by['grade_discount'] ?? 0),
        -(by['drying_charge'] ?? 0),
      ),
      liveSettlementCents: r.settlementCents,
      legacyVsLive:
        elevatorSettlementCents(
          qty,
          Math.round(price),
          -(by['grade_discount'] ?? 0),
          -(by['drying_charge'] ?? 0),
        ) - (r.settlementCents ?? 0),
    }),
  );
  console.log(
    'GRADE_HELPERS',
    JSON.stringify({
      grade: r.grade,
      publishedGradeDiscountCents: gradeDiscountFromPriceCents(
        String(r.grade),
        Number(r.rawQuoteCentsPerBu),
        Number(r.paidQuantity),
      ),
      elevatorTableHelperCents: gradeDiscountTableCents(String(r.grade)),
      ticketGradeLineCents: -(by['grade_discount'] ?? 0),
      canonicalGradeHaircutCents: r.canonicalGradeHaircutCents,
    }),
  );
}

if (mode === 'all' || mode === 'caller-price') {
  const r = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-P' })] }), {
    lotId: 'L-PROBE-P',
    priceCentsPerBu: 99_999,
    basisCentsPerBu: 5_000,
    premiumCentsPerBu: 5_000,
    dryingCents: 1,
    discountCents: 1,
  });
  console.log('CALLER_PRICE', JSON.stringify({ code: r.code, cashDelta: r.cashDelta, price: r.priceCentsPerUnit, ignored: r.ignoredArgs }));
}

if (mode === 'all' || mode === 'standing') {
  const neutral = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-S' })] }), { lotId: 'L-PROBE-S' });
  const boosted = await settle(
    (s) => ({
      ...s,
      inventory: [...s.inventory, lot({ id: 'L-PROBE-S' })],
      reputation: {
        counterparties: {
          ...(s.reputation?.counterparties ?? {}),
          elevator: { score: 70, defaults: 0, violations: 0, lastUpdateYearIndex: 0, lastUpdateDay: 1, lastReason: 'probe' },
        },
      },
    }),
    { lotId: 'L-PROBE-S' },
  );
  console.log(
    'STANDING',
    JSON.stringify({
      neutralPrice: neutral.priceCentsPerUnit,
      score70Price: boosted.priceCentsPerUnit,
      ratio: Number(((boosted.priceCentsPerUnit ?? 0) / (neutral.priceCentsPerUnit ?? 1)).toFixed(4)),
      singlePriceMultiplierAt70: 1.02,
      singleTermsMultiplierAt70: 1.04,
      productOfBoth: Number((1.02 * 1.04).toFixed(4)),
      reportedTermsMultiplier: boosted.reputationTermsMultiplier,
    }),
  );
}

if (mode === 'all' || mode === 'inspection') {
  // High-risk lot: find a lot id whose seeded draw reveals a defect on day 1.
  let hit: string | null = null;
  for (let i = 1; i <= 80 && hit === null; i += 1) {
    const id = `L-PROBE-I${i}`;
    const r = inspectionDefectReveal({
      lotId: id,
      quantityBu: 1000,
      priceCentsPerBu: 500,
      moisturePct: 16,
      wetHoldingHours: 100,
      crackedGrainPct: 0.2,
      seed: SEED,
      day: 1,
    });
    if (r.revealed) hit = id;
  }
  const risky = {
    moisturePct: 16,
    wetHoldingHours: 100,
    harvestReport: { crackedGrainPct: 0.2 },
  };
  const control = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-C', ...risky })] }), { lotId: 'L-PROBE-C' });
  const revealed = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: hit ?? 'L-PROBE-I1', ...risky })] }), { lotId: hit ?? 'L-PROBE-I1' });
  console.log('INSPECTION', JSON.stringify({ revealingLot: hit, control: { code: control.code, grade: control.grade, cashDelta: control.cashDelta, inspection: control.inspectionDefect }, revealed: { code: revealed.code, grade: revealed.grade, cashDelta: revealed.cashDelta, inspection: revealed.inspectionDefect } }));
}

if (mode === 'all' || mode === 'bin-mixing') {
  const control = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-B' })] }), { lotId: 'L-PROBE-B' });
  const mixed = await settle(
    (s) => ({
      ...s,
      inventory: [
        ...s.inventory,
        lot({ id: 'L-PROBE-B', originStructureId: 'BIN-X' }),
        lot({
          id: 'L-PROBE-MATE',
          originStructureId: 'BIN-X',
          storageStructureId: 'elevator',
          moisturePct: 24,
        }),
      ],
    }),
    { lotId: 'L-PROBE-B' },
  );
  console.log(
    'BIN_MIXING',
    JSON.stringify({
      control: { code: control.code, grade: control.grade, price: control.priceCentsPerUnit, cashDelta: control.cashDelta, spread: control.moistureSpreadPts },
      mixed,
    }),
  );
}

if (mode === 'all' || mode === 'partial') {
  const { session } = await freshRun((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-Q' })] }));
  const first = await invokeTool(session, 'settle_elevator', { lotId: 'L-PROBE-Q', quantityBu: 400 });
  const second = await invokeTool(session, 'settle_elevator', { lotId: 'L-PROBE-Q', quantityBu: 400 });
  let negative = 'no-throw';
  try {
    const bad = await invokeTool(session, 'settle_elevator', { lotId: 'L-PROBE-Q', quantityBu: -5 });
    negative = `${bad.code}`;
  } catch (error) {
    negative = `throw:${(error as Error).message.slice(0, 80)}`;
  }
  console.log('PARTIAL', JSON.stringify({ first: first.code, second: second.code, negativeQuantity: negative }));
}

if (mode === 'all' || mode === 'dest') {
  const r = await settle((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-D' })] }), { lotId: 'L-PROBE-D', dest: 'not-a-real-buyer' });
  console.log('UNKNOWN_DEST', JSON.stringify({ code: r.code, cashDelta: r.cashDelta, price: r.priceCentsPerUnit, buyer: (r as Record<string, unknown>)['dest'] }));
}

if (mode === 'all' || mode === 'grade-line') {
  const r = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-G', grade: 'US No. 2', valueCents: 30_000 })] }),
    { lotId: 'L-PROBE-G' },
  );
  console.log(
    'GRADE_LINE',
    JSON.stringify({
      code: r.code,
      grade: r.grade,
      rawQuote: r.rawQuoteCentsPerBu,
      paidQuantity: r.paidQuantity,
      priceCentsPerUnit: r.priceCentsPerUnit,
      ticketGradeLineCents: r.gradeDiscountCents,
      canonicalGradeHaircutCents: r.canonicalGradeHaircutCents,
      publishedHelperCents: gradeDiscountFromPriceCents(String(r.grade), Number(r.rawQuoteCentsPerBu), Number(r.paidQuantity)),
      ticketLines: r.ticketLines,
    }),
  );
}

if (mode === 'all' || mode === 'day-loop') {
  const { session } = await freshRun((s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-Y' })] }));
  const before = {
    cash: session.run.state.finance.cashCents,
    nav: session.nav?.navCents ?? null,
    settlements: session.run.state.elevator?.settlements?.length ?? 0,
  };
  const settled = await invokeTool(session, 'settle_elevator', { lotId: 'L-PROBE-Y' });
  const afterSettle = {
    cash: session.run.state.finance.cashCents,
    settlements: session.run.state.elevator?.settlements?.length ?? 0,
    spotStanding: session.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['elevator'] ?? null,
    reputation: session.run.state.reputation?.counterparties?.['elevator']?.score ?? null,
  };
  const t0 = performance.now();
  let phases = 0;
  for (; phases < 8; phases += 1) {
    const phase = session.run.state.clock.phase;
    const tool = phase === 'night' ? 'end_day' : 'end_phase';
    const step = await invokeTool(session, tool, {});
    if (step.code !== 'OK') break;
    if (session.run.state.clock.day > 1 && session.run.state.clock.phase === 'morning') break;
  }
  const afterDay = {
    elapsedMs: Math.round(performance.now() - t0),
    clock: session.run.state.clock,
    cash: session.run.state.finance.cashCents,
    settlements: session.run.state.elevator?.settlements?.length ?? 0,
    lastSettlement: session.run.state.elevator?.settlements?.at(-1),
    spotStanding: session.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.['elevator'] ?? null,
    reputation: session.run.state.reputation?.counterparties?.['elevator']?.score ?? null,
  };
  console.log('DAY_LOOP', JSON.stringify({ code: settled.code, before, afterSettle, afterDay }));
}

if (mode === 'all' || mode === 'orientation') {
  const { session } = await freshRun((s) => ({
    ...s,
    inventory: [
      ...s.inventory,
      lot({ id: 'L-PROBE-O', moisturePct: 17, harvestReport: { crackedGrainPct: 0.12 } }),
      lot({ id: 'L-PROBE-O-MATE', originStructureId: 'BIN-O', storageStructureId: 'elevator', moisturePct: 13 }),
    ],
  }));
  const observation = await invokeTool(session, 'get_observation', {});
  const data = (observation.data ?? {}) as Record<string, unknown>;
  const sales = data['sales'] as Record<string, unknown> | undefined;
  const lots = (sales?.['saleableLots'] ?? []) as Record<string, unknown>[];
  const unbudgeted = buildSalesObservationSlices(session.run.state, false);
  const budgeted = buildSalesObservationSlices(session.run.state, true);
  console.log(
    'ORIENTATION',
    JSON.stringify({
      code: observation.code,
      unbudgetedSalesChars: unbudgeted === undefined ? 0 : JSON.stringify(unbudgeted).length,
      budgetedSalesKeys: budgeted === undefined ? null : Object.keys(budgeted),
      unbudgetedSalesKeys: unbudgeted === undefined ? null : Object.keys(unbudgeted),
      saleableLotRowChars:
        unbudgeted?.saleableLots === undefined
          ? null
          : JSON.stringify(unbudgeted.saleableLots[0]).length,
      hasSalesSlice: sales !== undefined,
      elevatorSlice: sales?.['elevator'] ?? null,
      probeLot: lots.find((row) => row['lotId'] === 'L-PROBE-O') ?? null,
      opportunities: (data['opportunities'] ?? []) as unknown[],
      alerts: ((data['alerts'] ?? []) as { code?: string; enablingTool?: string }[]).filter((a) =>
        String(a.code ?? '').includes('ELEVATOR') || String(a.enablingTool ?? '').includes('elevator'),
      ),
    }),
  );
}

if (mode === 'all' || mode === 'matrix') {
  const { session } = await freshRun((s) => ({
    ...s,
    inventory: [...s.inventory, lot({ id: 'L-PROBE-MX', grade: 'US No. 2', moisturePct: 16 })],
  }));
  const matrix = await invokeTool(session, 'get_elevator_matrix', { lotId: 'L-PROBE-MX' });
  const md = (matrix.data ?? {}) as Record<string, unknown>;
  const settled = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-MX', grade: 'US No. 2', moisturePct: 16 })] }),
    { lotId: 'L-PROBE-MX', dest: md['dest'] as string },
  );
  console.log(
    'MATRIX',
    JSON.stringify({
      matrixCode: matrix.code,
      matrixDest: md['dest'],
      matrixSettlementCents: md['settlementCents'],
      matrixTicketLines: md['ticketLines'],
      matrixTopDestination: (md['destinations'] as unknown[] | undefined)?.[0] ?? null,
      liveCode: settled.code,
      liveCashDelta: settled.cashDelta,
      liveSettlementCents: settled.settlementCents,
      liveTicketLines: settled.ticketLines,
    }),
  );
}

if (mode === 'all' || mode === 'booking') {
  const { session } = await freshRun();
  const rows: Record<string, unknown>[] = [];
  for (const dest of ['spot_elevator', 'elevator', 'coop_contract', 'processor']) {
    const result = await invokeTool(session, 'schedule_delivery', { dest, bushels: 1000 });
    rows.push({ dest, code: result.code, data: result.data });
  }
  console.log('BOOKING', JSON.stringify(rows));
}

if (mode === 'all' || mode === 'reject') {
  const { FLOWER_CROP_IDS } = await import('/workspace/farmer-bench/src/farmbench/engine/flower-contract.ts');
  const cases: Record<string, Lot> = {
    wet: lot({ id: 'L-PROBE-WET', moisturePct: 25 }),
    flower: lot({ id: 'L-PROBE-FL', productId: FLOWER_CROP_IDS[0], unit: 'bunch', quantity: 10 }),
    kgLot: lot({ id: 'L-PROBE-KG', productId: 'hay', unit: 'kg', quantity: 1000 }),
  };
  const out: Record<string, unknown> = {};
  for (const [name, probeLot] of Object.entries(cases)) {
    const r = await settle((s) => ({ ...s, inventory: [...s.inventory, probeLot] }), { lotId: probeLot.id });
    const raw = r.raw as { code?: string; data?: unknown } | undefined;
    out[name] = { code: r.code, cashDelta: r.cashDelta, rawCode: raw?.code, rawData: raw?.data };
  }
  console.log('REJECT', JSON.stringify(out));
}

if (mode === 'all' || mode === 'matrix-args') {
  const { session } = await freshRun();
  const rows: Record<string, unknown>[] = [];
  for (const args of [
    { cropId: 'corn', quantityBu: 1000 },
    { productId: 'corn', quantityBu: 1000 },
    { cropId: 'corn', bushels: 1000 },
    { crop_id: 'corn' },
    { crop_id: 'corn', quantity_bu: 1000 },
    { lot_id: 'L-001' },
  ]) {
    const result = await invokeTool(session, 'get_elevator_matrix', args);
    rows.push({ args, code: result.code, data: result.code === 'OK' ? { dest: (result.data as Record<string, unknown>)['dest'] } : result.data });
  }
  console.log('MATRIX_ARGS', JSON.stringify(rows));
}

if (mode === 'all' || mode === 'grade-no-cash') {
  const rows: Record<string, unknown> = {};
  for (const grade of ['US No. 1', 'US No. 2', 'US No. 3']) {
    const r = await settle(
      (s) => ({ ...s, inventory: [...s.inventory, lot({ id: 'L-PROBE-N', grade, valueCents: 30_000 })] }),
      { lotId: 'L-PROBE-N' },
    );
    rows[grade] = { code: r.code, cashDelta: r.cashDelta, price: r.priceCentsPerUnit, ticketGradeLine: r.gradeDiscountCents };
  }
  console.log('GRADE_NO_CASH', JSON.stringify(rows));
}

if (mode === 'all' || mode === 'clock') {
  const { session } = await freshRun();
  const t0 = performance.now();
  for (let i = 0; i < 8; i += 1) {
    const result = await invokeTool(session, 'end_phase', {});
    if (result.code !== 'OK') {
      console.log('CLOCK', JSON.stringify({ failedAt: i, code: result.code }));
      break;
    }
  }
  const elapsedMs = Math.round(performance.now() - t0);
  console.log('CLOCK', JSON.stringify({ phases: 8, elapsedMs, perPhaseMs: Math.round(elapsedMs / 8), clock: session.run.state.clock }));
}
