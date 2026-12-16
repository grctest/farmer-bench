/** P-04-2: treatment, withdrawal and sale refusal are one chain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  recordTreatment,
  withdrawalTicksRemaining,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { liveHeadSaleGateBlock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';

// @lat: [[unit-engine#Engine unit tests#enh-withdrawal-chain]]
const catalog = await loadCatalogBundle();
const WITHDRAWAL_TICKS = 8;

function treatedState(withdrawalTicks = WITHDRAWAL_TICKS): FarmState {
  const base = buildStartingState(catalog);
  const herd = base.livestock[0];
  if (herd === undefined) throw new TypeError('starting farm has no herd');
  return {
    ...base,
    livestock: [
      {
        ...herd,
        treatments: [
          recordTreatment(
            herd.id,
            'oxytetracycline',
            base.clock.ticks,
            withdrawalTicks,
          ),
        ],
      },
    ],
  };
}

function atTick(state: FarmState, tick: number): FarmState {
  return { ...state, clock: clockAtTick(tick) };
}

describe('withdrawal chain (P-04-2)', () => {
  test('observation publishes the clock with the treatment that caused it', () => {
    const state = treatedState();
    const observation = buildObservation(state);
    const herd = observation.herds[0];
    expect(herd).toBeDefined();
    if (herd === undefined) return;
    expect(herd.withdrawal).toEqual({
      ticksRemaining: WITHDRAWAL_TICKS,
      blocked: true,
      treatmentId: 'TRT-H-001-0',
      product: 'oxytetracycline',
      startedTick: 0,
      withdrawalUntilTick: WITHDRAWAL_TICKS,
      daysRemaining: 2,
    });
    expect(herd.withdrawalClocks).toEqual([
      {
        treatmentId: 'TRT-H-001-0',
        product: 'oxytetracycline',
        startedTick: 0,
        withdrawalUntilTick: WITHDRAWAL_TICKS,
        ticksRemaining: WITHDRAWAL_TICKS,
        daysRemaining: 2,
      },
    ]);
    expect(herd.detail?.withdrawal).toEqual(herd.withdrawal);
  });

  test('a treated animal cannot be sold and the refusal names cause and days', () => {
    const state = treatedState();
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const { block } = liveHeadSaleGateBlock(state, herd);
    expect(block).not.toBeNull();
    expect(['WITHDRAWAL_BLOCKED', 'WITHDRAWAL_ACTIVE']).toContain(
      block?.code ?? '',
    );
    const data = block?.data as
      | {
          withdrawalTicksRemaining?: number;
          withdrawalCause?: {
            treatmentId: string | null;
            product: string | null;
            ticksRemaining: number;
            daysRemaining: number;
          };
        }
      | undefined;
    expect(data?.withdrawalTicksRemaining).toBe(WITHDRAWAL_TICKS);
    expect(data?.withdrawalCause).toEqual({
      treatmentId: 'TRT-H-001-0',
      product: 'oxytetracycline',
      ticksRemaining: WITHDRAWAL_TICKS,
      daysRemaining: 2,
    });
  });

  test('after the withdrawal lapses the same animal re-enables', () => {
    const treated = treatedState();
    const herd = treated.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const treatment = herd.treatments?.[0];
    if (treatment === undefined) throw new TypeError('no treatment');
    const lapsedTick = treatment.startedTick + treatment.withdrawalTicks + 1;
    expect(withdrawalTicksRemaining(treatment, lapsedTick)).toBe(0);

    const lapsed = atTick(treated, lapsedTick);
    const lapsedHerd = lapsed.livestock[0];
    if (lapsedHerd === undefined) throw new TypeError('no herd');
    const { block } = liveHeadSaleGateBlock(lapsed, lapsedHerd);
    expect(block).toBeNull();

    const observation = buildObservation(lapsed);
    const observed = observation.herds[0];
    expect(observed?.withdrawal?.blocked).toBe(false);
    expect(observed?.withdrawal?.ticksRemaining).toBe(0);
    expect(observed?.withdrawal?.daysRemaining).toBe(0);
    expect(observed?.withdrawalClocks).toBeUndefined();
  });

  test('lot lineage readout carries source herds and persisted residue results', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('starting farm has no herd');
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'LOT-RAW',
          productId: 'milk',
          quantity: 10,
          unit: 'kg',
          valueCents: 1_000,
          sourceHerdId: herd.id,
        },
        {
          id: 'LOT-RAW-GRADED',
          productId: 'milk',
          quantity: 10,
          unit: 'kg',
          valueCents: 1_000,
          processedFromLotId: 'LOT-RAW',
          residueTestResult: {
            tested: true,
            passed: false,
            reason: 'RESIDUE',
            riskPct: 65,
            fineCents: 30_000,
          },
        },
      ],
    };
    const row = buildObservation(state).lineage?.find(
      (entry) => entry.outputLotId === 'LOT-RAW-GRADED',
    );
    expect(row?.sourceHerdIds).toEqual([herd.id]);
    expect(row?.residueTest).toEqual({
      tested: true,
      passed: false,
      reason: 'RESIDUE',
      riskPct: 65,
      fineCents: 30_000,
    });
  });
});
