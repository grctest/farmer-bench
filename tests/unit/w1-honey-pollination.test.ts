import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createApiarySystem,
  POLLINATION_BOOKING_FEE_SHARE,
} from '../../src/farmbench/engine/bees.ts';
import { PHASES } from '../../src/farmbench/engine/clock.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { manageApiaryContracts } from '../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../src/farmbench/tools/livestock/registry-livestock.ts';

// @lat: [[unit#Unit test suite#w1-honey-pollination]]
const catalog = await loadCatalogBundle();

function acceptedContractState(): FarmState {
  const initial = buildStartingState(catalog);
  const established = manageBees(initial, { action: 'establish' }, { catalog });
  const accepted = manageApiaryContracts(
    established.state,
    { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 1 },
    { catalog },
  );
  if (accepted.code !== 'OK') throw new Error('contract was not accepted');
  // Bind the colony to a farm field that holds no standing crop: the field
  // delivery evidence is absent, so settlement stays on the booking fee.
  const colonyId = accepted.state.apiary[0]?.colony.id;
  const fieldId = accepted.state.fields[0]?.id;
  if (colonyId === undefined || fieldId === undefined) return accepted.state;
  return {
    ...accepted.state,
    apiarySeams: [{ colonyId, fieldId }],
  };
}

function settle(
  state: FarmState,
  day: number,
  phase: 'morning' | 'night' = 'night',
  yearIndex = 0,
): FarmState {
  const apiarySystem = createApiarySystem(catalog.apiary);
  return apiarySystem.run(state, {
    completedClock: {
      yearIndex,
      day,
      phase,
      ticks:
        (yearIndex * 365 + day - 1) * PHASES.length + PHASES.indexOf(phase),
    },
    seed: 'w1-honey-pollination',
  });
}

function floweringContractState(): FarmState {
  const base = buildStartingState(catalog);
  const fieldId = base.fields[0]?.id;
  if (fieldId === undefined) throw new Error('no field');
  return {
    ...base,
    apiary: [
      {
        colony: {
          id: 'B-001',
          healthPct: 100,
          population: 20_000,
          honeyKg: 5,
          miteLevel: 0.1,
        },
        valueCents: 25_000,
      },
    ],
    apiarySeams: [{ colonyId: 'B-001', fieldId }],
    fields: base.fields.map((field) =>
      field.id === fieldId
        ? {
            ...field,
            cropStand: {
              ...createCropStand({
                cropId: 'pumpkin',
                baseTempC: 10,
                gddTarget: 100,
                plantingDay: 60,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 100,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              gddAccrued: 100,
              stage: 'flowering' as const,
            },
          }
        : field,
    ),
    apiaryContracts: [
      {
        id: 'POLL-W1-DELIVERY',
        yearIndex: 0,
        startDay: 100,
        endDay: 101,
        feeCentsPerHive: 10_000,
        colonyIds: ['B-001'],
        acceptedYearIndex: 0,
        acceptedDay: 1,
        status: 'accepted' as const,
      },
    ],
  };
}

describe('W1 honey pollination settlement invariants', () => {
  test('no delivery posts the booking fee and passes state invariants', () => {
    const state = acceptedContractState();
    const contract = state.apiaryContracts?.[0];
    if (contract === undefined) throw new Error('missing accepted contract');

    const settled = settle(state, 240, 'night', 0);
    const settledContract = settled.apiaryContracts?.[0];
    const bookingFeeCents = Math.round(
      contract.feeCentsPerHive *
        contract.colonyIds.length *
        POLLINATION_BOOKING_FEE_SHARE,
    );
    expect(settledContract).toMatchObject({
      status: 'settled',
      settlementKind: 'booking',
      fulfilledColonies: 0,
      pollinationDelivered: false,
      settlementNote: `booking fee only: no field pollination delivery recorded; ${bookingFeeCents}c deposit posted at acceptance; offered risk nectar season fallback differs from delivery basis`,
    });
    expect(settledContract?.settlementCents).toBe(bookingFeeCents);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('a delivered contract settles with the fee factor and passes state invariants', () => {
    const state = settle(floweringContractState(), 100, 'morning');
    const settled = settle(state, 101);
    const settledContract = settled.apiaryContracts?.[0];
    expect(settledContract).toMatchObject({
      status: 'settled',
      settlementKind: 'delivery',
      fulfilledColonies: 1,
      pollinationDelivered: true,
    });
    expect(settledContract?.settlementCents).toBe(
      Math.round(
        10_000 *
          (settledContract?.fulfilledColonies ?? 0) *
          (settledContract?.feeFactor ?? 1),
      ),
    );
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});
