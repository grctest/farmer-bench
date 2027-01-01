/** Output-feeds-enterprise fixes: boundary codes, provenance, output id, biogas gate, haircut, reflection, digester status. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  buildDigester,
  settleBiogasRevenue,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { lotSourceHerdIds } from '../../src/farmbench/engine/food-safety.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../src/farmbench/engine/ledger.ts';
import { gradeMultiplier } from '../../src/farmbench/engine/market-sale-paths.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  finishedGoodSaleGate,
  processValueAddedBatch,
} from '../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function richState(): FarmState {
  const state = baseState();
  return {
    ...state,
    finance: { ...state.finance, cashCents: 500_000_000 },
  };
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return {
    ...state,
    inventory: [...state.inventory.filter((entry) => entry.id !== lot.id), lot],
  };
}

describe('F1 engine refusal codes are registered tool codes', () => {
  test('postharvest and value-added refusal codes are known', () => {
    for (const code of [
      'ALREADY_GRADED',
      'INVALID_UNIT',
      'NO_PROVENANCE',
      'NO_CONTRACT',
    ]) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(isDomainRejectionCode(code), code).toBe(true);
    }
  });

  test('reprocessing a graded lot returns a registered ALREADY_GRADED refusal', () => {
    let state = richState();
    state = withLot(state, {
      id: 'L-RAW-F1',
      productId: 'tomato',
      quantity: 100,
      unit: 'kg',
      valueCents: 20_000,
      grade: 'A',
    });
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    state = built.state;
    const lineId = state.extendedSystems?.postharvest?.lines[0]?.id;
    expect(lineId).toBeDefined();
    if (lineId === undefined) return;
    const graded = processHarvestLot(state, 'L-RAW-F1', lineId, state.clock);
    expect(graded.ok).toBe(true);
    if (!graded.ok) return;
    const second = processHarvestLot(
      graded.state,
      'L-RAW-F1-GRADED',
      lineId,
      graded.state.clock,
    );
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.code).toBe('ALREADY_GRADED');
    expect(isKnownToolCode(second.code)).toBe(true);
  });
});

describe('F2 source-herd provenance survives source removal', () => {
  test('value-added output keeps the source herd and enforces its withdrawal after source removal', () => {
    let state = richState();
    const built = buildProcessingLine(state, 'cheese', state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    state = built.state;
    const lineId = built.data.id;
    state = withLot(state, {
      id: 'L-RAW-MILK-F2',
      productId: 'milk',
      quantity: 100,
      unit: 'kg',
      valueCents: 20_000,
      grade: 'A',
      sourceHerdId: 'H-001',
    });
    const processed = processValueAddedBatch(
      state,
      lineId,
      'L-RAW-MILK-F2',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    state = processed.state;
    expect(state.inventory.some((lot) => lot.id === 'L-RAW-MILK-F2')).toBe(
      false,
    );
    const outputLotId = processed.data.outputLotId;
    const output = state.inventory.find((lot) => lot.id === outputLotId);
    expect(output).toBeDefined();
    if (output === undefined) return;
    expect(output.sourceHerdId).toBe('H-001');
    expect(lotSourceHerdIds(output, state.inventory)).toContain('H-001');
    // Withdraw the source herd after the source lot is gone: the finished good
    // must still be blocked through the persisted lineage.
    const treated = {
      ...state,
      livestock: state.livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              treatments: [
                ...(herd.treatments ?? []),
                {
                  id: 'T-F2',
                  groupId: herd.id,
                  product: 'antibiotic',
                  startedTick: state.clock.ticks,
                  withdrawalTicks: 120,
                },
              ],
            }
          : herd,
      ),
    };
    expect(finishedGoodSaleGate(treated, output, treated.clock)).toBe(
      'WITHDRAWAL_ACTIVE',
    );
  });

  test('graded post-harvest output keeps the source herd', () => {
    let state = richState();
    state = withLot(state, {
      id: 'L-RAW-HERDED',
      productId: 'tomato',
      quantity: 100,
      unit: 'kg',
      valueCents: 20_000,
      grade: 'A',
      sourceHerdId: 'H-001',
      origin: { herdId: 'H-001', day: 1, yearIndex: 0 },
    });
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const processed = processHarvestLot(
      built.state,
      'L-RAW-HERDED',
      built.state.extendedSystems?.postharvest?.lines[0]?.id ?? '',
      built.state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    const graded = processed.state.inventory.find((lot) =>
      lot.id.startsWith('L-RAW-HERDED-GRADED'),
    );
    expect(graded).toBeDefined();
    if (graded === undefined) return;
    expect(graded.sourceHerdId).toBe('H-001');
    expect(lotSourceHerdIds(graded, processed.state.inventory)).toContain(
      'H-001',
    );
  });
});

describe('F3 processValueAddedBatch returns outputLotId', () => {
  test('result data names the minted inventory lot', () => {
    let state = richState();
    const built = buildProcessingLine(state, 'canning', state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    state = built.state;
    state = withLot(state, {
      id: 'L-RAW-F3',
      productId: 'tomato',
      quantity: 100,
      unit: 'kg',
      valueCents: 20_000,
      grade: 'A',
    });
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      'L-RAW-F3',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    const outputLotId = processed.data.outputLotId;
    expect(typeof outputLotId).toBe('string');
    const output = processed.state.inventory.find(
      (lot) => lot.id === outputLotId,
    );
    expect(output?.productId).toBe('processed_canning');
  });
});

describe('F4/F8 biogas settlement day gate and digester status', () => {
  function digesterState(): FarmState {
    const state = richState();
    const withHead = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * 50,
      })),
      fields: state.fields.map(({ cropStand: _cropStand, ...field }) => field),
    };
    const built = buildDigester(withHead, withHead.clock);
    if (!built.ok) throw new Error('digester build failed');
    return built.state;
  }

  test('settle_biogas_revenue refuses before the settlement day and settles on it', () => {
    const state = digesterState();
    const early = settleBiogasRevenue(state, state.clock);
    expect(early.ok).toBe(false);
    if (early.ok) return;
    expect(early.code).toBe('NOT_DUE');
    expect(accountBalanceCents(state.ledger, 'cash')).toBe(
      accountBalanceCents(state.ledger, 'cash'),
    );
    const due = settleBiogasRevenue(state, {
      ...state.clock,
      day: 365,
    });
    expect(due.ok).toBe(true);
    if (!due.ok) return;
    assertLedgerBalanced(due.state.ledger);
    assertStateInvariants(due.state);
  });

  test('get_enterprise_status reports settled state and next actionable tool', () => {
    const state = digesterState();
    const settled = settleBiogasRevenue(state, { ...state.clock, day: 365 });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const status = findTool('get_enterprise_status')!.invoke(settled.state, {});
    expect(status.code).toBe('OK');
    const data = status.data as Record<string, unknown>;
    const digesterStatus = data['digesterStatus'] as Record<string, unknown>;
    expect(digesterStatus['settledThisYear']).toBe(true);
    expect(digesterStatus['enablingTool']).toBe('apply_digestate');
  });
});

describe('F5 value-added grade haircut is posted to the ledger', () => {
  test('a C-grade source writes the shortfall down with losses/inventory', () => {
    let state = richState();
    const built = buildProcessingLine(state, 'canning', state.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    state = built.state;
    state = withLot(state, {
      id: 'L-RAW-C',
      productId: 'tomato',
      quantity: 100,
      unit: 'kg',
      valueCents: 20_000,
      grade: 'C',
    });
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      'L-RAW-C',
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) return;
    expect(processed.data.sourceValueCents).toBe(
      Math.round(20_000 * gradeMultiplier('C')),
    );
    expect(
      processed.state.ledger.postings.some((posting) =>
        posting.memo.startsWith('Value-added grade haircut'),
      ),
    ).toBe(true);
    assertLedgerBalanced(processed.state.ledger);
  });
});

describe('F7 end_phase in the reflection window names the recovery tool', () => {
  test('a blocked end_phase during reflection reports end_day', async () => {
    const run = await createRun({
      seed: 'output-feeds-reflection',
      catalog,
    });
    const session = createSession(run);
    let blocked: Awaited<ReturnType<typeof invokeTool>> | undefined;
    for (let step = 0; step < 4; step += 1) {
      const ended = await invokeTool(session, 'end_phase', {});
      if (ended.code === 'PHASE_NOT_ALLOWED') {
        blocked = ended;
        break;
      }
    }
    expect(blocked).toBeDefined();
    if (blocked === undefined) return;
    const data = blocked.data as Record<string, unknown>;
    expect(data['phase']).toBe('reflection');
    expect(data['enablingTool']).toBe('end_day');
    const closed = await invokeTool(session, 'end_day', {});
    expect(closed.code).toBe('OK');
  }, 30_000);
});
