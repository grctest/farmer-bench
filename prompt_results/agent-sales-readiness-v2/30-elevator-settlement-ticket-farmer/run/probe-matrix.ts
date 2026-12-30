/**
 * Fixed-seed (seed 1) probe for the preview-vs-settle and legacy-calculator
 * discrepancies:
 *  - get_elevator_matrix settlementCents vs live settle_elevator;
 *  - legacy numeric elevatorSettlementCents vs live ticket (shrink drift);
 *  - sales observation slice sizes and the budget effect.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer/run/probe-matrix.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { elevatorSettlementCents } from '../../../../src/farmbench/engine/elevator.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
type Lot = FarmState['inventory'][number];

const lot = (over: Record<string, unknown>): Lot =>
  ({
    id: 'L-PROBE-MX',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    grade: 'US No. 2',
    moisturePct: 16,
    storageStructureId: 'elevator',
    ...over,
  }) as Lot;

const base = await createRun({ seed: SEED });

const matrixSession = createSession({
  ...base,
  state: { ...base.state, inventory: [...base.state.inventory, lot({})] },
});
const matrix: any = await invokeTool(matrixSession, 'get_elevator_matrix', {
  lotId: 'L-PROBE-MX',
});
const matrixData = (matrix.data ?? {}) as any;

const settleSession = createSession({
  ...base,
  state: { ...base.state, inventory: [...base.state.inventory, lot({})] },
});
const settle = await invokeTool(settleSession, 'settle_elevator', {
  lotId: 'L-PROBE-MX',
  dest: matrixData.dest,
});
const d = (settle.data ?? {}) as any;

const lines = (d.ticketLines ?? []) as { label: string; amountCents: number }[];
const by = Object.fromEntries(lines.map((l) => [l.label, l.amountCents]));

const obsSession = createSession({
  ...base,
  state: {
    ...base.state,
    inventory: [
      ...base.state.inventory,
      lot({ id: 'L-ZORIENT', moisturePct: 17, harvestReport: { crackedGrainPct: 0.12 } }),
    ],
  },
});
const observation: any = (await invokeTool(obsSession, 'get_observation', {})).data;
const unbudgeted = buildSalesObservationSlices(obsSession.run.state, false) as any;
const sliceSizes = Object.fromEntries(
  Object.entries(unbudgeted ?? {}).map(([k, v]) => [k, JSON.stringify(v).length]),
);

console.log(
  JSON.stringify(
    {
      matrix: {
        code: matrix.code,
        dest: matrixData.dest,
        settlementCents: matrixData.settlementCents,
        ticketLines: matrixData.ticketLines,
        topDestination: matrixData.destinations?.[0] ?? null,
      },
      live: {
        code: settle.code,
        settlementCents: d.settlementCents,
        ticketLines: d.ticketLines,
        grade: d.grade,
      },
      matrixMinusLiveCents:
        (matrixData.settlementCents ?? 0) - (d.settlementCents ?? 0),
      legacyNumeric: {
        value: elevatorSettlementCents(
          Number(d.paidQuantity),
          Number(d.rawQuoteCentsPerBu),
          -(by['grade_discount'] ?? 0),
          -(by['drying_charge'] ?? 0),
        ),
        live: d.settlementCents,
        drift:
          elevatorSettlementCents(
            Number(d.paidQuantity),
            Number(d.rawQuoteCentsPerBu),
            -(by['grade_discount'] ?? 0),
            -(by['drying_charge'] ?? 0),
          ) - (d.settlementCents ?? 0),
      },
      observation: {
        budgetedKeys: Object.keys(observation.sales ?? {}).sort(),
        budgetedLotIds: (observation.sales?.saleableLots ?? []).map(
          (r: any) => r.lotId,
        ),
        unbudgetedLotIds: (unbudgeted?.saleableLots ?? []).map(
          (r: any) => r.lotId,
        ),
        probeInBudgeted: (observation.sales?.saleableLots ?? []).some(
          (r: any) => r.lotId === 'L-ZORIENT',
        ),
        probeInUnbudgeted: (unbudgeted?.saleableLots ?? []).some(
          (r: any) => r.lotId === 'L-ZORIENT',
        ),
        sliceSizes,
      },
    },
    null,
    1,
  ),
);
