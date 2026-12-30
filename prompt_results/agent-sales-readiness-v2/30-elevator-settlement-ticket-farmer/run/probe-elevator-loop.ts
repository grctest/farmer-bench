/**
 * Fixed-seed (seed 1) dispatcher probe for the elevator settlement ticket
 * lens: orientation, inspection, bin mixing, grade discount, ticket build,
 * settlement cents, tool wiring, and the haul -> settle loop.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer/run/probe-elevator-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../../src/farmbench/tools/registry.ts';
import {
  buildSettlementTicket,
  elevatorSettlementCents,
  gradeDiscountTableCents,
  inspectionDefectReveal,
} from '../../../../src/farmbench/engine/elevator.ts';
import { gradeDiscountFromPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';

type Lot = FarmState['inventory'][number];

function cornLot(over: Record<string, unknown>): Lot {
  return {
    id: 'L-PROBE-CORN',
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

async function freshWith(extra: (s: FarmState) => FarmState) {
  const loaded = await createRun({ seed: SEED });
  const run = { ...loaded, state: extra(loaded.state) };
  return { run, session: createSession(run) };
}

async function settle(
  setup: (s: FarmState) => FarmState,
  args: Record<string, unknown>,
) {
  const { session } = await freshWith(setup);
  const before = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'settle_elevator', args);
  const after = session.run.state.finance.cashCents;
  const d = (result.data ?? {}) as Record<string, unknown>;
  return {
    code: result.code,
    cashDelta: after - before,
    settlementCents: d['settlementCents'],
    grade: d['grade'],
    price: d['priceCentsPerUnit'],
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
  };
}

const out: Record<string, unknown> = {};

// 0. Tool exposure.
const probeSession = createSession(await createRun({ seed: SEED }));
const tools = listTools();
out.toolWiring = {
  settle_elevator: tools.some((t) => t.name === 'settle_elevator'),
  haul_load: tools.some((t) => t.name === 'haul_load'),
  schedule_delivery: tools.some((t) => t.name === 'schedule_delivery'),
  quote_elevator_inspection: tools.some(
    (t) => t.name === 'quote_elevator_inspection',
  ),
  get_elevator_matrix: tools.some((t) => t.name === 'get_elevator_matrix'),
};

// 1. Orientation: budgeted observation vs the unbudgeted builder.
{
  const { session } = await freshWith((s) => ({
    ...s,
    inventory: [
      ...s.inventory,
      cornLot({
        id: 'L-ZORIENT',
        moisturePct: 17,
        grade: 'US No. 2',
        harvestReport: { crackedGrainPct: 0.12 },
        wetHoldingHours: 72,
      }),
    ],
  }));
  const observation: any = (await invokeTool(session, 'get_observation', {}))
    .data;
  const unbudgeted = buildSalesObservationSlices(
    session.run.state,
    false,
  ) as any;
  out.orientation = {
    budgetedSalesKeys: Object.keys(observation.sales ?? {}).sort(),
    budgetedLotIds: (observation.sales?.saleableLots ?? []).map(
      (row: any) => row.lotId,
    ),
    unbudgetedSalesKeys: Object.keys(unbudgeted ?? {}).sort(),
    unbudgetedLotIds: (unbudgeted?.saleableLots ?? []).map(
      (row: any) => row.lotId,
    ),
    storageLotIds: (observation.storage?.lots ?? []).map(
      (row: any) => row.lotId,
    ),
    storageCornRow:
      (observation.storage?.lots ?? []).find(
        (row: any) => row.lotId === 'L-ZORIENT',
      ) ?? null,
    probeInBudgeted: (observation.sales?.saleableLots ?? []).some(
      (row: any) => row.lotId === 'L-ZORIENT',
    ),
    probeInUnbudgeted: (unbudgeted?.saleableLots ?? []).some(
      (row: any) => row.lotId === 'L-ZORIENT',
    ),
    elevatorOpportunity: (observation.opportunities ?? []).find(
      (o: any) => o.tool === 'settle_elevator',
    ),
  };
}

// 2. Inspection: seeded reveal changes the grade the elevator sees.
{
  let hit: string | null = null;
  for (let i = 1; i <= 200 && hit === null; i += 1) {
    const id = `L-PROBE-I${i}`;
    const r = inspectionDefectReveal({
      lotId: id,
      quantityBu: 1000,
      priceCentsPerBu: 460,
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
    grade: 'US No. 1',
    harvestReport: { crackedGrainPct: 0.2 },
  };
  const control = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, cornLot({ id: 'L-PROBE-C', ...risky })] }),
    { lotId: 'L-PROBE-C' },
  );
  const revealed = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, cornLot({ id: hit ?? 'L-PROBE-I1', ...risky })] }),
    { lotId: hit ?? 'L-PROBE-I1' },
  );
  out.inspection = {
    revealingLotId: hit,
    control: {
      code: control.code,
      grade: control.grade,
      cashDelta: control.cashDelta,
      inspection: control.inspectionDefect ?? null,
    },
    revealed: {
      code: revealed.code,
      grade: revealed.grade,
      cashDelta: revealed.cashDelta,
      inspection: revealed.inspectionDefect ?? null,
    },
  };
}

// 3. Bin mixing: mixing across a moisture spread changes the grade/cash.
{
  const control = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, cornLot({ id: 'L-PROBE-B' })] }),
    { lotId: 'L-PROBE-B' },
  );
  const mixed = await settle(
    (s) => ({
      ...s,
      inventory: [
        ...s.inventory,
        cornLot({ id: 'L-PROBE-B', originStructureId: 'BIN-X' }),
        cornLot({
          id: 'L-PROBE-MATE',
          originStructureId: 'BIN-X',
          moisturePct: 24,
        }),
      ],
    }),
    { lotId: 'L-PROBE-B' },
  );
  out.binMixing = {
    control: { grade: control.grade, price: control.price, cashDelta: control.cashDelta },
    mixed: {
      grade: mixed.grade,
      price: mixed.price,
      cashDelta: mixed.cashDelta,
      spread: mixed.moistureSpreadPts,
      gradeDiscountCents: mixed.gradeDiscountCents,
      ticketLines: mixed.ticketLines,
    },
  };
}

// 4. Grade discount helper vs live ticket line.
{
  const r = await settle(
    (s) => ({
      ...s,
      inventory: [...s.inventory, cornLot({ id: 'L-PROBE-G', grade: 'US No. 2' })],
    }),
    { lotId: 'L-PROBE-G' },
  );
  const lines = (r.ticketLines ?? []) as { label: string; amountCents: number }[];
  const by = Object.fromEntries(lines.map((l) => [l.label, l.amountCents]));
  out.gradeDiscount = {
    grade: r.grade,
    rawQuoteCentsPerBu: r.rawQuoteCentsPerBu,
    paidQuantity: r.paidQuantity,
    publishedHelperCents: gradeDiscountFromPriceCents(
      String(r.grade),
      Number(r.rawQuoteCentsPerBu),
      Number(r.paidQuantity),
    ),
    ticketGradeLineCents: -(by['grade_discount'] ?? 0),
    canonicalGradeHaircutCents: r.canonicalGradeHaircutCents,
    tableHelperReturn: gradeDiscountTableCents(String(r.grade)),
    agrees:
      gradeDiscountFromPriceCents(
        String(r.grade),
        Number(r.rawQuoteCentsPerBu),
        Number(r.paidQuantity),
      ) === -(by['grade_discount'] ?? 0),
  };
}

// 5/6. Ticket build and settlement cents vs cash and NAV.
{
  const { session } = await freshWith((s) => ({
    ...s,
    inventory: [...s.inventory, cornLot({ id: 'L-PROBE-T', grade: 'US No. 2', moisturePct: 16 })],
  }));
  const navBefore = computeNav(session.run.state);
  const cashBefore = session.run.state.finance.cashCents;
  const res = await invokeTool(session, 'settle_elevator', { lotId: 'L-PROBE-T' });
  const cashAfter = session.run.state.finance.cashCents;
  const navAfter = computeNav(session.run.state);
  const d = (res.data ?? {}) as any;
  const lines = (d.ticketLines ?? []) as { label: string; amountCents: number }[];
  const lineSum = lines.reduce((t, l) => t + l.amountCents, 0);
  const ticket = buildSettlementTicket({
    quantityBu: d.paidQuantity,
    priceCentsPerBu:
      (d.ticketLines?.[0]?.amountCents ?? 0) / (d.paidQuantity || 1),
    dryingFeeCents: d.dryingFeeCents,
    gradeDiscountCents: d.gradeDiscountCents,
    crackedDockageCents: d.crackedDockageCents ?? 0,
    inspectionDockageCents: d.inspectionDefect?.dockageCents ?? 0,
    queueCostCents: d.queueCostCents ?? 0,
  });
  out.ticketAndSettlement = {
    code: res.code,
    settlementCents: d.settlementCents,
    ticketNetCents: d.settlementTicket?.netCents,
    ticketLineSum: lineSum,
    helperbuildSettlementTicketNet: ticket.netCents,
    elevatorSettlementCentsObject: elevatorSettlementCents({
      quantityBu: d.paidQuantity,
      priceCentsPerBu:
        (d.ticketLines?.[0]?.amountCents ?? 0) / (d.paidQuantity || 1),
      dryingFeeCents: d.dryingFeeCents,
      gradeDiscountCents: d.gradeDiscountCents,
      crackedDockageCents: d.crackedDockageCents ?? 0,
      inspectionDockageCents: d.inspectionDefect?.dockageCents ?? 0,
      queueCostCents: d.queueCostCents ?? 0,
    }),
    cashDelta: cashAfter - cashBefore,
    reconcilesCash: cashAfter - cashBefore === d.settlementCents,
    navBefore: (navBefore as any).total,
    navAfter: (navAfter as any).total,
    navDelta: (navAfter as any).total - (navBefore as any).total,
    settlementRecord: session.run.state.elevator?.settlements?.at(-1) ?? null,
    reputation: session.run.state.reputation?.counterparties?.elevator ?? null,
  };
}

// 7. Caller-supplied price rejection.
{
  const r = await settle(
    (s) => ({ ...s, inventory: [...s.inventory, cornLot({ id: 'L-PROBE-PRICE' })] }),
    {
      lotId: 'L-PROBE-PRICE',
      priceCentsPerBu: 99_999,
      basisCentsPerBu: 5_000,
      premiumCentsPerBu: 5_000,
    },
  );
  out.callerPrice = {
    code: r.code,
    price: r.price,
    priceLine: r.ticketLines,
    ignoredArgs: r.ignoredArgs,
    cashDelta: r.cashDelta,
  };
}

// 8. Full haul -> settle loop through the public dispatcher.
{
  const { session } = await freshWith((s) => ({
    ...s,
    inventory: [
      ...s.inventory,
      cornLot({
        id: 'L-ELEV-LOT',
        quantity: 800,
        valueCents: 400_000,
        grade: 'US No. 2',
        moisturePct: 16,
        storageStructureId: 'grain_bin_hopper',
        harvestReport: { crackedGrainPct: 0.05 },
        originStructureId: 'BIN-A',
      }),
    ],
  }));
  const sched = await invokeTool(session, 'schedule_delivery', {
    dest: 'elevator',
    bushels: 800,
  });
  const haul = await invokeTool(session, 'haul_load', {
    fieldId: 'F-001',
    lotId: 'L-ELEV-LOT',
    bushels: 800,
    dest: 'elevator',
    machineId: 'grain_truck_25t',
    operatorId: 'W-owner',
  });
  let receipt: any = undefined;
  for (let i = 0; i < 8 && receipt === undefined; i += 1) {
    const phase = session.run.state.clock.phase;
    await invokeTool(session, phase === 'night' ? 'end_day' : 'end_phase', {});
    receipt = session.run.state.inventory.find((l: any) =>
      String(l.id).endsWith('-ELEV'),
    );
  }
  const cashBefore = session.run.state.finance.cashCents;
  const settled =
    receipt === undefined
      ? null
      : await invokeTool(session, 'settle_elevator', { lotId: receipt.id });
  const cashAfter = session.run.state.finance.cashCents;
  out.haulToSettle = {
    schedule: sched.code,
    haul: haul.code,
    haulWorkOrderId: (haul.data as any)?.workOrderId,
    haulActivation: (haul.data as any)?.activationCode,
    receiptLotId: receipt?.id ?? null,
    settle: settled?.code ?? null,
    settlementCents: (settled?.data as any)?.settlementCents ?? null,
    cashDelta: cashAfter - cashBefore,
    reconciles:
      settled === null
        ? false
        : cashAfter - cashBefore === (settled.data as any)?.settlementCents,
    ticketLines: (settled?.data as any)?.ticketLines ?? null,
    grade: (settled?.data as any)?.grade ?? null,
  };
}

console.log(JSON.stringify(out, null, 1));
