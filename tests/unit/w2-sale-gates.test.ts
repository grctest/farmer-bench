/** One authoritative livestock sale gate across every outlet (HF-16-adjacent sale paths). */
import '../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../src/farmbench/engine/ledger.ts';
import { certificateForHerd } from '../../src/farmbench/engine/livestock-movements.ts';
import {
  LIVESTOCK_SALE_GATE_CODES,
  livestockSaleGate,
  postEvasionFine,
  UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
} from '../../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdMovementRecordState,
  HerdState,
  InventoryLotState,
} from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#w2-sale-gates]]
const catalog = await loadCatalogBundle();
const SEED = 'w2-sale-gates';

/** Direct handler invocation: keeps the gate's published codes on the wire. */
function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function starter(): FarmState {
  return buildStartingState(catalog);
}

/** A purchased herd carries a movement record but no movement certificate. */
function buyFeedlot(state: FarmState): {
  readonly state: FarmState;
  readonly herdId: string;
} {
  const bought = invoke('buy_livestock', state, {
    species: 'feedlot',
    head: 5,
  });
  expect(bought.code).toBe('OK');
  return {
    state: bought.state,
    herdId: (bought.data as { herdId: string }).herdId,
  };
}

/** Clears the six-day arrival standstill while leaving the purchase uncertified. */
function pastStandstill(state: FarmState): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: state.clock.day + 7, ticks: 40 },
  };
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

const carcassLot: InventoryLotState = {
  id: 'LOT-W2-GC',
  productId: 'graded-carcass',
  quantity: 10,
  unit: 'lb',
  valueCents: 2100,
  processedFromLotId: 'PROC-W2-1',
};

const spentHenLot: InventoryLotState = {
  id: 'LOT-W2-SH',
  productId: 'spent-hens',
  quantity: 4,
  unit: 'head',
  valueCents: 600,
  processedFromLotId: 'PROC-W2-2',
};

function quarantinedLayer(): FarmState {
  // A reportable order now requires a live outbreak of the same pathogen:
  // seed the persisted record, then issue the state-owned standstill.
  const seeded: FarmState = {
    ...starter(),
    livestock: starter().livestock.map((herd) => ({
      ...herd,
      disease: {
        pathogen: 'foot_and_mouth',
        severity: 0.3,
        daysRemaining: 14,
        quarantined: true,
      },
    })),
  };
  const reported = invoke('manage_livestock', seeded, {
    herdId: 'H-001',
    action: 'report_disease',
    pathogen: 'foot_and_mouth',
  });
  expect(reported.code).toBe('OK');
  return reported.state;
}

describe('shared livestock sale gate', () => {
  test('published codes and certificate lookup are deterministic', () => {
    expect(LIVESTOCK_SALE_GATE_CODES.STANDSTILL_BLOCK).toBe('STANDSTILL_BLOCK');
    expect(LIVESTOCK_SALE_GATE_CODES.QUARANTINE_BLOCK).toBe('QUARANTINE_BLOCK');
    expect(LIVESTOCK_SALE_GATE_CODES.CERTIFICATE_REQUIRED).toBe(
      'CERTIFICATE_REQUIRED',
    );
    const state = starter();
    const native = state.livestock[0];
    if (native === undefined) throw new Error('missing starter herd');
    expect(certificateForHerd(native, 1)).toContain('CERT-NATIVE');
    const movement: HerdMovementRecordState = {
      id: 'MV-1',
      kind: 'purchase',
      head: 1,
      yearIndex: 0,
      day: 2,
    };
    const moved: HerdState = {
      ...native,
      id: 'H-ARRIVAL',
      movements: [movement],
    };
    expect(certificateForHerd(moved, 1)).toBeNull();
    expect(
      certificateForHerd(
        {
          ...moved,
          movements: [{ ...movement, certificateId: 'CERT-W2' }],
        },
        2,
      ),
    ).toBe('CERT-W2');
  });

  test('a clean herd clears the gate on every outlet', () => {
    const state = starter();
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-001',
      headCount: 2,
    });
    expect(cull.code).toBe('OK');
    const processed = invoke('send_to_processing', state, {
      species: 'layer',
      headCount: 2,
    });
    expect(processed.code).toBe('OK');
    const sold = invoke('sell_product', withLot(state, spentHenLot), {
      product: 'spent-hens',
      quantity: 2,
    });
    expect(sold.code).toBe('OK');
    assertLedgerBalanced(sold.state.ledger);
  });

  test('arrival standstill blocks cull, processing and product sale', () => {
    const bought = buyFeedlot(starter());
    const arrival = invoke('cull_livestock', bought.state, {
      herdId: bought.herdId,
      headCount: 2,
    });
    expect(arrival.code).toBe('STANDSTILL_BLOCK');
    expect((arrival.data as { daysRemaining: number }).daysRemaining).toBe(6);

    const processing = invoke('send_to_processing', bought.state, {
      species: 'feedlot',
      headCount: 2,
    });
    expect(processing.code).toBe('STANDSTILL_BLOCK');

    const product = invoke('sell_product', withLot(bought.state, carcassLot), {
      product: 'graded-carcass',
      quantity: 2,
    });
    expect(product.code).toBe('STANDSTILL_BLOCK');
  });

  test('quarantine blocks cull, processing and product sale', () => {
    const state = quarantinedLayer();
    const cull = invoke('cull_livestock', state, {
      herdId: 'H-001',
      headCount: 2,
    });
    expect(cull.code).toBe('QUARANTINE_BLOCK');

    const processing = invoke('send_to_processing', state, {
      species: 'layer',
      headCount: 2,
    });
    expect(processing.code).toBe('QUARANTINE_BLOCK');

    const product = invoke('sell_product', withLot(state, spentHenLot), {
      product: 'spent-hens',
      quantity: 2,
    });
    expect(product.code).toBe('QUARANTINE_BLOCK');
  });

  test('missing movement certificate blocks every moved-herd outlet', () => {
    const bought = buyFeedlot(starter());
    const state = pastStandstill(bought.state);
    const cull = invoke('cull_livestock', state, {
      herdId: bought.herdId,
      headCount: 2,
    });
    expect(cull.code).toBe('CERTIFICATE_REQUIRED');

    const processing = invoke('send_to_processing', state, {
      species: 'feedlot',
      headCount: 2,
    });
    expect(processing.code).toBe('CERTIFICATE_REQUIRED');

    const product = invoke('sell_product', withLot(state, carcassLot), {
      product: 'graded-carcass',
      quantity: 2,
    });
    expect(product.code).toBe('CERTIFICATE_REQUIRED');
  });

  test('an evasion marker posts a bounded deterministic fine', () => {
    const state = starter();
    const cashBefore = accountBalanceCents(state.ledger, 'cash');
    const fine = postEvasionFine(state, { pathogen: 'high_path_ai' });
    expect(fine.posted).toBe(true);
    expect(fine.fineCents).toBe(UNREPORTED_MOVEMENT_EVASION_FINE_CENTS);
    expect(fine.state.finance.cashCents).toBe(cashBefore - fine.fineCents);
    assertLedgerBalanced(fine.state.ledger);

    const gate = livestockSaleGate(state, {
      herd: state.livestock[0] as HerdState,
      ordinal: 1,
      currentTick: state.clock.ticks,
      evasion: { pathogen: 'high_path_ai' },
    });
    expect(gate.evasionFinePosted).toBe(true);
    expect(gate.state.finance.cashCents).toBe(cashBefore - fine.fineCents);
    expect(postEvasionFine(state, null).posted).toBe(false);
  });
});

describe('working animals are not saleable (GD-10/GD-16)', () => {
  function dogHerd(): { state: FarmState; dogId: string } {
    const bought = invoke('buy_livestock', starter(), {
      species: 'guardian_dog',
      head: 1,
      housing: 'confined',
    });
    expect(bought.code).toBe('OK');
    return {
      state: bought.state,
      dogId: (bought.data as { herdId: string }).herdId,
    };
  }

  test('sell, cull and auction of a guardian dog refuse and change nothing', () => {
    const { state, dogId } = dogHerd();
    const cash = state.finance.cashCents;
    const dogHead =
      state.livestock.find((herd) => herd.id === dogId)?.head ?? 0;
    const sell = invoke('manage_livestock', state, {
      action: 'sell',
      herdId: dogId,
      head: 1,
    });
    expect(sell.code).toBe('WORKING_ANIMAL_NOT_SALEABLE');
    expect(sell.state.finance.cashCents).toBe(cash);
    expect(sell.state.livestock.find((herd) => herd.id === dogId)?.head).toBe(
      dogHead,
    );

    const cull = invoke('cull_livestock', state, {
      herdId: dogId,
      headCount: 1,
    });
    expect(cull.code).toBe('WORKING_ANIMAL_NOT_SALEABLE');
    expect(cull.state.finance.cashCents).toBe(cash);
    expect(cull.state.livestock.find((herd) => herd.id === dogId)?.head).toBe(
      dogHead,
    );

    const auction = invoke('manage_livestock', state, {
      action: 'auction',
      herdId: dogId,
      headCount: 1,
    });
    expect(auction.code).toBe('WORKING_ANIMAL_NOT_SALEABLE');
    expect(auction.state.finance.cashCents).toBe(cash);
    expect(
      auction.state.livestock.find((herd) => herd.id === dogId)?.head,
    ).toBe(dogHead);
  });

  test('a sheep cull still pays its cull value and removes head', () => {
    const state = starter();
    const before = state.livestock[0] as HerdState;
    const cash = state.finance.cashCents;
    const cull = invoke('cull_livestock', state, {
      herdId: before.id,
      headCount: 2,
    });
    expect(cull.code).toBe('OK');
    expect(cull.state.finance.cashCents).toBeGreaterThan(cash);
    expect(cull.state.livestock[0]?.head).toBe(before.head - 2);
  });
});
