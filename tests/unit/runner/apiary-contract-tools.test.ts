/** Apiary pollination contracts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { calibratedPollinationFeeCentsPerHive } from '../../../src/farmbench/engine/calibrated-livestock.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { manageApiaryContracts } from '../../../src/farmbench/tools/livestock/registry-apiary-contracts.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-runner#Runner unit tests#apiary pollination contracts]]
describe('apiary pollination contracts', () => {
  test('offers and accepted contracts name the beekeeper neighbour counterparty', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const context = { catalog };
    const listed = manageApiaryContracts(
      established.state,
      { action: 'offers' },
      context,
    );
    const offer = (
      listed.data as {
        offers: { counterpartyId?: string; counterpartyName?: string }[];
      }
    ).offers[0];
    expect(offer?.counterpartyId).toBe('neighbour-apiary');
    expect(offer?.counterpartyName).toBe('Willow Creek Apiary');
    const accepted = manageApiaryContracts(
      established.state,
      {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
      },
      context,
    );
    expect(accepted.code).toBe('OK');
    const inspected = manageApiaryContracts(
      accepted.state,
      { action: 'inspect_contracts' },
      context,
    );
    expect(
      (
        inspected.data as {
          contracts: { counterpartyId?: string; counterpartyName?: string }[];
        }
      ).contracts[0],
    ).toMatchObject({
      counterpartyId: 'neighbour-apiary',
      counterpartyName: 'Willow Creek Apiary',
    });
  });

  test('lists a catalog-priced seasonal offer and accepts only available hives', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const context = { catalog };
    const listed = manageApiaryContracts(
      established.state,
      { action: 'offers' },
      context,
    );
    expect(listed.code).toBe('OK');
    expect(listed.data).toMatchObject({
      offers: [
        {
          offerId: 'POLL-0',
          yearIndex: 0,
          startDay: 60,
          endDay: 240,
          feeCentsPerHive: 7_750,
          maxHives: 1,
          settlementRisk: 'nectar season fallback',
        },
      ],
    });

    const tooMany = manageApiaryContracts(
      established.state,
      { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 2 },
      context,
    );
    expect(tooMany.code).toBe('OVER_CAPACITY');
    expect(tooMany.state).toBe(established.state);

    const targetFieldId = established.state.fields[0]?.id ?? 'F-001';
    const unbound = manageApiaryContracts(
      established.state,
      { action: 'accept_contract', offerId: 'POLL-0', hiveCount: 1 },
      context,
    );
    expect(unbound.code).toBe('OK');
    expect(unbound.state.apiaryContracts?.[0]).toMatchObject({
      id: 'POLL-0',
      direction: 'rent-out',
      feePosted: true,
    });
    assertStateInvariants(unbound.state);
    const accepted = manageApiaryContracts(
      established.state,
      {
        action: 'accept_contract',
        offerId: 'POLL-0',
        hiveCount: 1,
        fieldId: targetFieldId,
      },
      context,
    );
    // Binding a farm field requires a pollination-sensitive stand or block; a
    // bare starting field is refused before any contract is written.
    expect(accepted.code).toBe('PRECONDITION_FAILED');
    expect(accepted.state).toBe(established.state);
    assertStateInvariants(unbound.state);
    const splitBlocked = manageBees(
      {
        ...unbound.state,
        inventory: [
          {
            id: 'split-lot',
            productId: 'colony-split',
            quantity: 1,
            unit: 'colony',
            valueCents: 6_000,
          },
        ],
      },
      {
        action: 'split',
        colonyId: 'B-001',
        inventoryLotId: 'split-lot',
      },
      { catalog },
    );
    expect(splitBlocked.code).toBe('VALIDATION_ERROR');
    expect(splitBlocked.data).toMatchObject({
      reason: 'colony is reserved for an accepted pollination contract',
    });

    const nextSeason = manageApiaryContracts(
      unbound.state,
      { action: 'offers' },
      context,
    );
    // A colony reserved by an accepted contract is not re-offered for a later
    // year: a colony has one apiary seam and the active contract keeps it.
    expect(nextSeason.data).toMatchObject({
      offers: [],
      existingContractId: 'POLL-0',
    });
  });

  test('offers the next crop-year window after the current window has started', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const inSeason = {
      ...established.state,
      clock: { ...established.state.clock, day: 60 },
    };
    const listed = manageApiaryContracts(
      inSeason,
      { action: 'offers' },
      { catalog },
    );
    expect(listed.data).toMatchObject({
      offers: [
        {
          offerId: 'POLL-0',
          yearIndex: 0,
          startDay: 60,
          endDay: 240,
          feeCentsPerHive: 7_750,
          maxHives: 1,
          settlementRisk: 'calendar bloom fallback',
        },
      ],
    });
  });

  test('does not extract honey from colonies during their contracted window', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: {
        ...established.state.clock,
        day: 100,
        phase: 'evening' as const,
      },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 2 },
      })),
      apiaryContracts: [
        {
          id: 'POLL-0',
          yearIndex: 0,
          startDay: 60,
          endDay: 240,
          feeCentsPerHive: 7_750,
          colonyIds: ['B-001'],
          acceptedYearIndex: 0,
          acceptedDay: 1,
          status: 'accepted' as const,
        },
      ],
    };

    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('INSUFFICIENT_INVENTORY');
    expect(harvested.state.apiary[0]?.colony.honeyKg).toBe(2);
  });

  test('derives a crop-bloom offer with a calibrated fee and field/crop filters', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const field = established.state.fields[0];
    if (field === undefined) throw new Error('no field');
    const flowering = {
      ...established.state,
      clock: { ...established.state.clock, day: 1 },
      fields: established.state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              cropStand: {
                ...(candidate.cropStand ?? {}),
                cropId: 'pumpkin',
                stage: 'flowering',
                gddAccrued: 0,
                gddTarget: 1000,
                baseTempC: 10,
              } as NonNullable<typeof candidate.cropStand>,
            }
          : candidate,
      ),
    };
    const listed = manageApiaryContracts(
      flowering,
      { action: 'offers' },
      { catalog },
    );
    expect(listed.code).toBe('OK');
    const offers = (
      listed.data as {
        offers: {
          offerId: string;
          fieldId?: string;
          cropId?: string;
          feeCentsPerHive: number;
          settlementRisk: string;
        }[];
      }
    ).offers;
    expect(offers.length).toBeGreaterThan(0);
    expect(offers[0]).toMatchObject({
      fieldId: field.id,
      cropId: 'pumpkin',
      feeCentsPerHive: calibratedPollinationFeeCentsPerHive(),
      settlementRisk: 'crop in bloom',
    });
    const filtered = manageApiaryContracts(
      flowering,
      { action: 'offers', fieldId: field.id, cropId: 'pumpkin' },
      { catalog },
    );
    expect(filtered.data).toMatchObject({ offers: [offers[0]] });
    const unmatched = manageApiaryContracts(
      flowering,
      { action: 'offers', cropId: 'alfalfa' },
      { catalog },
    );
    expect(unmatched.data).toMatchObject({ offers: [] });
    const accepted = manageApiaryContracts(
      flowering,
      {
        action: 'accept_contract',
        offerId: offers[0]?.offerId ?? '',
        hiveCount: 1,
        fieldId: field.id,
        cropId: 'pumpkin',
      },
      { catalog },
    );
    expect(accepted.code).toBe('OK');
    expect(accepted.state.apiaryContracts?.[0]).toMatchObject({
      fieldId: field.id,
      cropId: 'pumpkin',
      feeCentsPerHive: calibratedPollinationFeeCentsPerHive(),
    });
  });

  test('manage_bees advertises only contract actions the dispatcher accepts', () => {
    const tool = findTool('manage_bees');
    if (tool === undefined) throw new Error('manage_bees missing');
    expect(tool.description).toContain(
      'offers, accept_contract, cancel_contract, inspect_contracts',
    );
    expect(tool.description).not.toContain('contracts (offers');
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const offers = tool.invoke(
      established.state,
      { action: 'offers' },
      { catalog },
    );
    expect(offers.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageApiaryContracts).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
