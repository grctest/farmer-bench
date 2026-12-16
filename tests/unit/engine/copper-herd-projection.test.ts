/** Bounded copper herd projection: species tolerance, margin, withdrawal, sale gate. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#copper-herd-projection]]
// Loaded after observe.ts so the engine module graph is already initialized.
const {
  assessCopperPoisoning,
  COPPER_TOXIC_MG_PER_HEAD,
  copperSpeciesTolerance,
} = await import('../../../src/farmbench/engine/livestock-nutrition.ts');

const catalog = await loadCatalogBundle();

function stocked(state: FarmState): FarmState {
  const lots: Array<[string, number, string, number, string]> = [
    ['mineral-mix', 100, 'kg', 20_000, 'T-cattle-mineral'],
    ['sheep-mineral', 100, 'kg', 24_000, 'T-sheep-mineral'],
  ];
  return {
    ...state,
    inventory: [
      ...state.inventory,
      ...lots.map(([productId, quantity, unit, valueCents, id]) => ({
        id,
        productId,
        quantity,
        unit,
        valueCents,
      })),
    ],
  };
}

function buySheep(head: number): FarmState {
  const bought = buyLivestock(
    stocked(buildStartingState(catalog)),
    { speciesId: 'sheep', head },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  return bought.state;
}

function sheepHerd(state: FarmState): HerdState {
  const herd = state.livestock.find((row) => row.speciesId === 'sheep');
  if (herd === undefined) throw new Error('missing sheep herd');
  return herd;
}

function dose(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'minerals', herdId, inventoryLotId: lotId, quantityKg },
    { catalog },
  );
}

function mineralOf(state: FarmState, herdId: string) {
  return buildObservation(state).herds.find((row) => row.id === herdId)
    ?.mineral;
}

function copperOf(state: FarmState, herdId: string) {
  return mineralOf(state, herdId)?.copper;
}

describe('copper herd projection', () => {
  test('species tolerance names sheep as the only sensitive species', () => {
    const sheep = copperSpeciesTolerance('sheep');
    expect(sheep.sensitive).toBe(true);
    expect(sheep.toxicMgPerHead).toBe(COPPER_TOXIC_MG_PER_HEAD);
    expect(copperSpeciesTolerance('ewe').sensitive).toBe(true);
    expect(copperSpeciesTolerance('beef_cow_calf').sensitive).toBe(false);
    expect(copperSpeciesTolerance('beef_cow_calf').toxicMgPerHead).toBeNull();
    expect(
      assessCopperPoisoning({
        speciesId: 'sheep',
        productId: 'mineral-mix',
        quantityKg: 1,
        head: 10,
      }).poisoned,
    ).toBe(true);
    expect(
      assessCopperPoisoning({
        speciesId: 'beef_cow_calf',
        productId: 'mineral-mix',
        quantityKg: 1,
        head: 10,
      }).poisoned,
    ).toBe(false);
  });

  test('a cattle-mineral dose publishes margin, withdrawal and sale gate', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const result = dose(base, herd.id, 'T-cattle-mineral', 1);
    expect(result.code).toBe('COPPER_TOXICITY');
    const copper = copperOf(result.state, herd.id);
    expect(copper).toBeDefined();
    expect(copper?.speciesId).toBe('sheep');
    expect(copper?.sensitive).toBe(true);
    expect(copper?.toxicMgPerHead).toBe(COPPER_TOXIC_MG_PER_HEAD);
    expect(copper?.doseMgPerHead).toBeGreaterThan(0);
    expect(copper?.marginMgPerHead).toBeLessThanOrEqual(
      COPPER_TOXIC_MG_PER_HEAD,
    );
    expect(copper?.withdrawal.active).toBe(true);
    expect(copper?.withdrawal.copperCause).toBe(true);
    expect(copper?.withdrawal.daysRemaining).toBeGreaterThan(0);
    expect(copper?.withdrawal.untilDay).toBeGreaterThan(0);
    expect(copper?.saleGate.allowed).toBe(false);
    const code = copper?.saleGate.code;
    expect(code).toBeDefined();
    expect([
      'WITHDRAWAL_ACTIVE',
      'COHORT_MIXED_WITHDRAWAL',
      'WITHDRAWAL_BLOCKED',
    ]).toContain(code ?? '');
    expect(copper?.saleGate.attributionCapped).toBe(false);
    const detail = buildObservation(result.state).herds.find(
      (row) => row.id === herd.id,
    )?.detail;
    expect(detail?.mineral?.copper?.withdrawal.copperCause).toBe(true);
    expect(detail?.mineral?.copper?.saleGate.allowed).toBe(false);
  });

  test('sheep mineral leaves no copper withdrawal and an open sale gate', () => {
    const base = buySheep(10);
    const herd = sheepHerd(base);
    const result = dose(base, herd.id, 'T-sheep-mineral', 1);
    expect(result.code).toBe('OK');
    const copper = copperOf(result.state, herd.id);
    expect(mineralOf(result.state, herd.id)?.copperBand).toBe('none');
    expect(copper?.withdrawal.active).toBe(false);
    expect(copper?.withdrawal.copperCause).toBe(false);
    expect(copper?.saleGate.allowed).toBe(true);
    expect(copper?.saleGate.code).toBe('OK');
  });
});
