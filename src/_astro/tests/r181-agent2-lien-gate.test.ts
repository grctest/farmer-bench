/** Round-181 agent-2 sweep: lien gate row from the published lot lien fields. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import {
  recordCollateralPledge,
  recordLienPayoff,
} from '../../farmbench/engine/lender.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';
import { grainSaleGate } from '../src/game/sale-estimate.ts';

const catalog = await loadCatalogBundle();

function stateWithApplications(applications: readonly string[]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    programsState: { applications, funds: {} },
  } as FarmState;
}

describe('lien sale gate', () => {
  test('publishes lienTool for a pledged lot and flips after payoff', () => {
    const base = buildStartingState(catalog);
    const lotId = base.inventory[0]?.id ?? '';
    expect(lotId.length).toBeGreaterThan(0);
    const pledged = stateWithApplications(
      recordCollateralPledge([], lotId),
    );
    const pledgedLot = buildObservation(pledged).sales?.saleableLots?.find(
      (lot) => lot.lotId === lotId,
    );
    expect(pledgedLot?.pledged).toBe(true);
    expect(pledgedLot?.lienTool).toBe('pay_off_lien');
    const paidOff = stateWithApplications(
      recordLienPayoff(recordCollateralPledge([], lotId), lotId),
    );
    const paidLot = buildObservation(paidOff).sales?.saleableLots?.find(
      (lot) => lot.lotId === lotId,
    );
    expect(paidLot?.lienTool).toBe('release_lien');
  });

  test('grainSaleGate blocks a pledged lot and offers the lien remedy', () => {
    const base = buildStartingState(catalog);
    const lotId = base.inventory[0]?.id ?? '';
    const pledged = stateWithApplications(
      recordCollateralPledge([], lotId),
    );
    const pledgedLot = buildObservation(pledged).sales?.saleableLots?.find(
      (lot) => lot.lotId === lotId,
    );
    expect(pledgedLot).toBeDefined();
    const gate = grainSaleGate(pledgedLot!);
    const lien = gate.blocks.find((block) => block.id === 'lien');
    expect(lien?.status).toBe('blocked');
    expect(lien?.remedy).toBe('pay_off_lien');
    expect(gate.blocked).toBe(true);

    const paidOff = stateWithApplications(
      recordLienPayoff(recordCollateralPledge([], lotId), lotId),
    );
    const paidLot = buildObservation(paidOff).sales?.saleableLots?.find(
      (lot) => lot.lotId === lotId,
    );
    const paidGate = grainSaleGate(paidLot!);
    const paidLien = paidGate.blocks.find((block) => block.id === 'lien');
    expect(paidLien?.status).toBe('blocked');
    expect(paidLien?.remedy).toBe('release_lien');
  });

  test('a lot without lien fields publishes no lien gate row', () => {
    const base = buildStartingState(catalog);
    const lot = buildObservation(base).sales?.saleableLots?.[0];
    expect(lot).toBeDefined();
    const gate = grainSaleGate(lot!);
    expect(gate.blocks.some((block) => block.id === 'lien')).toBe(false);
  });
});
