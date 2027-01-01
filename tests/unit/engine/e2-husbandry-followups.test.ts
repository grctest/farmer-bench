/** E2-01 persisted herd condition, feed/water and movement state. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadAnimalCatalog } from '../../../src/farmbench/catalog/animals.ts';
import { loadApiaryCatalog } from '../../../src/farmbench/catalog/apiary.ts';
import { loadCommunityCatalog } from '../../../src/farmbench/catalog/community.ts';
import { loadCropCatalog } from '../../../src/farmbench/catalog/crops.ts';
import { loadEquipmentCatalog } from '../../../src/farmbench/catalog/equipment.ts';
import { loadEventsCatalog } from '../../../src/farmbench/catalog/events.ts';
import type { LoadedCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { loadParcelCatalog } from '../../../src/farmbench/catalog/parcels.ts';
import { loadProductCatalog } from '../../../src/farmbench/catalog/products.ts';
import {
  FORAGE_MAX_BLOOM_TEMP_C,
  FORAGE_MIN_BLOOM_TEMP_C,
  FORAGE_OPTIMAL_MAX_TEMP_C,
  forageIndex,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { recordCareTask } from '../../../src/farmbench/engine/care.ts';
import {
  EVENT_MAGNITUDE_CEILING,
  eventMagnitude,
} from '../../../src/farmbench/engine/events-breadth.ts';
import {
  DEFAULT_MAX_INBREEDING_PCT,
  DEFAULT_REPLACEMENT_RATES,
} from '../../../src/farmbench/engine/livestock-genetics.ts';
import { mineralStatus } from '../../../src/farmbench/engine/livestock-nutrition.ts';
import {
  AUCTION_BID_SPREAD_FRACTION,
  auctionBidsFromPrice,
  DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
  processorDeliverySlots,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import { standstillStatus } from '../../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { foundationToolEntries } from '../../../src/farmbench/tools/registry/foundation.ts';

const [
  parcels,
  equipment,
  crops,
  community,
  animals,
  products,
  apiary,
  events,
] = await Promise.all([
  loadParcelCatalog(),
  loadEquipmentCatalog(),
  loadCropCatalog(),
  loadCommunityCatalog(),
  loadAnimalCatalog(),
  loadProductCatalog(),
  loadApiaryCatalog(),
  loadEventsCatalog(),
]);

const catalog = {
  parcels,
  equipment,
  crops,
  community,
  animals,
  products,
  apiary,
  events,
} as unknown as LoadedCatalogBundle;

/** Tool. */
function tool(name: string) {
  const entry = foundationToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

/** With inventory. */
function withInventory(
  state: FarmState,
  productId: string,
  quantity: number,
  unit: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: `E2-${productId}`,
        productId,
        quantity,
        unit,
        valueCents,
      },
    ],
  };
}

// @lat: [[unit-engine#Engine unit tests#E2-01 persisted herd condition, feed/water and movement state]]
describe('E2-01 persisted herd condition, feed/water and movement state', () => {
  test('feeding and water tests persist quality while purchases record movements', () => {
    const initial = buildStartingState(catalog);
    const bought = buyLivestock(
      initial,
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const dairy = bought.state.livestock.find(
      (herd) => herd.speciesId === 'dairy_cow',
    );
    expect(dairy?.premisesId).toBeDefined();
    expect(dairy?.movements?.[0]).toMatchObject({
      kind: 'purchase',
      head: 6,
      premisesId: 'PREM-H-002',
    });

    const fed = manageLivestock(
      bought.state,
      {
        action: 'feed',
        herdId: 'H-001',
        inventoryLotId: 'L-002',
        quantityKg: 100,
      },
      { catalog },
    );
    expect(fed.code).toBe('OK');
    expect(fed.state.livestock[0]?.feedQuality?.qualityScore).toBeGreaterThan(
      0,
    );

    const tested = manageLivestock(
      fed.state,
      {
        action: 'water',
        herdId: dairy?.id,
        waterAction: 'test',
        nitratePpm: 10,
        salinityPpt: 0.2,
        tMinC: -20,
      },
      { catalog },
    );
    expect(tested.code).toBe('OK');
    expect((tested.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'tMinC',
    );
    const frozenFraction = (tested.data as { frozenFraction: number })
      .frozenFraction;
    expect(frozenFraction).toBeGreaterThan(0);
    const testedDairy = tested.state.livestock.find(
      (herd) => herd.id === dairy?.id,
    );
    expect(testedDairy?.waterQuality).toMatchObject({
      qualityScore: 0.95,
      frozenFraction,
      heated: false,
    });

    const status = tool('get_herd_status').invoke(
      tested.state,
      { herdId: dairy?.id },
      { catalog },
    );
    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      herds: [
        {
          herdId: dairy?.id,
          waterQuality: { frozenFraction },
        },
      ],
    });
    assertStateInvariants(tested.state);
  });

  test('get_herd_status surfaces per-herd care ages and neglect', () => {
    const initial = buildStartingState(catalog);
    const bought = buyLivestock(
      initial,
      { speciesId: 'dairy_cow', head: 6 },
      { catalog },
    );
    expect(bought.code).toBe('OK');
    const status = tool('get_herd_status').invoke(
      bought.state,
      { herdId: 'H-001' },
      { catalog },
    );
    expect(status.code).toBe('OK');
    const herd = (status.data as { herds: readonly { care?: unknown }[] })
      .herds[0];
    expect(herd?.care).toMatchObject({
      herdId: 'H-001',
      hasLedger: false,
      neglected: false,
    });
    const fed = recordCareTask(bought.state, 'H-001', 'feed');
    const after = tool('get_herd_status').invoke(
      fed,
      { herdId: 'H-001' },
      { catalog },
    );
    const afterHerd = (after.data as { herds: readonly { care?: unknown }[] })
      .herds[0];
    expect(afterHerd?.care).toMatchObject({
      herdId: 'H-001',
      hasLedger: true,
      lastFedDays: 0,
      neglected: false,
    });
  });

  test('movement paperwork issues a certificate and the report exposes it', () => {
    const initial = buildStartingState(catalog);
    const issued = manageLivestock(
      initial,
      {
        action: 'movement',
        herdId: 'H-001',
        head: 10,
        toPremisesId: 'PREM-DEST',
        counterpartyId: 'buyer-standstill-free',
      },
      { catalog },
    );
    expect(issued.code).toBe('OK');
    const certificateId = (issued.data as { certificateId: string })
      .certificateId;
    expect(certificateId.startsWith('MOV-')).toBe(true);
    const movedHerd = issued.state.livestock.find(
      (candidate) => candidate.id === 'H-001',
    );
    const firstMovement = movedHerd?.movements?.[0];
    if (movedHerd === undefined || firstMovement === undefined) {
      throw new TypeError('movement record missing');
    }
    const pagedState = {
      ...issued.state,
      livestock: issued.state.livestock.map((candidate) =>
        candidate.id === 'H-001'
          ? {
              ...candidate,
              movements: [
                firstMovement,
                { ...firstMovement, id: `${firstMovement.id}-PAGE-2` },
              ],
            }
          : candidate,
      ),
    };
    const report = tool('get_livestock_movements').invoke(
      pagedState,
      { herdId: 'H-001', cursor: 0, limit: 1 },
      { catalog },
    );
    expect(report.data).toMatchObject({
      herds: [
        {
          herdId: 'H-001',
          certificates: [certificateId],
          standstill: false,
          movements: [firstMovement],
          page: [firstMovement],
          nextCursor: 1,
          total: 2,
        },
      ],
    });
    assertStateInvariants(issued.state);
  });
});

// @lat: [[unit-engine#Engine unit tests#E2-02 reportable orders, minerals and colostrum]]
describe('E2-02 reportable orders, minerals and colostrum', () => {
  test('reportable disease issues a standstill, blocks movement and depopulation removes head', () => {
    const base = buildStartingState(catalog);
    const initial: FarmState = {
      ...base,
      livestock: base.livestock.map((herd) => ({
        ...herd,
        disease: {
          pathogen: 'foot_and_mouth',
          severity: 0.3,
          daysRemaining: 14,
          quarantined: true,
        },
      })),
    };
    const reported = manageLivestock(
      initial,
      {
        action: 'report_disease',
        herdId: 'H-001',
        pathogen: 'foot_and_mouth',
        standstillDays: 21,
      },
      { catalog },
    );
    expect(reported.code).toBe('OK');
    expect((reported.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'standstillDays',
    );
    const infected = reported.state.livestock[0];
    expect(infected?.disease).toMatchObject({
      pathogen: 'foot_and_mouth',
      daysRemaining: 30,
      severity: 0.6,
      quarantined: true,
    });
    if (infected === undefined) throw new Error('missing infected herd');
    expect(standstillStatus(infected)).toMatchObject({
      active: true,
      reportable: true,
      movementBlocked: true,
    });
    expect(reported.state.notices.at(-1)?.code).toBe('STANDSTILL_ORDER');

    const blocked = manageLivestock(
      reported.state,
      { action: 'movement', herdId: 'H-001', head: 1 },
      { catalog },
    );
    expect(blocked.code).toBe('STANDSTILL_BLOCK');

    const depopulated = manageLivestock(
      reported.state,
      {
        action: 'depopulate',
        herdId: 'H-001',
        head: 60,
        reason: 'regulator order',
      },
      { catalog },
    );
    expect(depopulated.code).toBe('OK');
    expect(
      depopulated.state.livestock.find((herd) => herd.id === 'H-001'),
    ).toBeUndefined();
    expect(depopulated.state.notices.at(-1)?.code).toBe('DEPOPULATION_ORDER');
    expect(
      (depopulated.data as { indemnityCents: number }).indemnityCents,
    ).toBeGreaterThan(0);
  });

  test('mineral inventory transfers to the herd and clears deficiency flags', () => {
    const initial = buildStartingState(catalog);
    const state = {
      ...withInventory(initial, 'mineral-mix', 10, 'kg', 2_000),
      livestock: initial.livestock.map((herd) => ({
        ...herd,
        minerals: { inventoryKg: 0, deficiencyFlags: ['copper'] },
      })),
    };
    const supplemented = manageLivestock(
      state,
      {
        action: 'minerals',
        herdId: 'H-001',
        inventoryLotId: 'E2-mineral-mix',
        quantityKg: 4,
        clearDeficiencies: ['all'],
      },
      { catalog },
    );
    expect(supplemented.code).toBe('OK');
    expect(supplemented.state.livestock[0]?.minerals).toMatchObject({
      inventoryKg: 4,
      deficiencyFlags: [],
    });
    expect(
      supplemented.state.inventory.find((lot) => lot.id === 'E2-mineral-mix'),
    ).toMatchObject({ quantity: 6, valueCents: 1_200 });
    assertStateInvariants(supplemented.state);
  });

  test('mineral deficiencies are derived from state and cleared by supplementing', () => {
    const initial = buildStartingState(catalog);
    const recorded = manageLivestock(
      initial,
      {
        action: 'set_mineral_deficiencies',
        herdId: 'H-001',
        deficiencyFlags: ['copper', 'selenium'],
      },
      { catalog },
    );
    expect(recorded.code).toBe('OK');
    expect(recorded.data).toMatchObject({
      herdId: 'H-001',
      source: 'state-derived',
      ignoredArgs: ['deficiencyFlags'],
      deficiencyFlags: ['minerals low'],
    });
    const herd = recorded.state.livestock[0];
    expect(herd?.minerals?.deficiencyFlags).toEqual(['minerals low']);
    expect(mineralStatus(herd as HerdState, initial.clock).deficient).toBe(
      true,
    );
    const callerFlags = Array.from(
      { length: 20 },
      (_, flagIndex) => `flag-${flagIndex}`,
    );
    const ignored = manageLivestock(
      recorded.state,
      {
        action: 'set_mineral_deficiencies',
        herdId: 'H-001',
        deficiencyFlags: callerFlags,
      },
      { catalog },
    );
    expect(ignored.code).toBe('OK');
    expect(ignored.state.livestock[0]?.minerals?.deficiencyFlags).toEqual([
      'minerals low',
    ]);
    expect(
      ignored.state.livestock[0]?.minerals?.deficiencyFlags?.length,
    ).toBeLessThanOrEqual(16);
    const supplemented = manageLivestock(
      withInventory(initial, 'mineral-mix', 10, 'kg', 2_000),
      {
        action: 'minerals',
        herdId: 'H-001',
        inventoryLotId: 'E2-mineral-mix',
        quantityKg: 4,
        clearDeficiencies: ['all'],
      },
      { catalog },
    );
    expect(supplemented.code).toBe('OK');
    expect(supplemented.state.livestock[0]?.minerals?.deficiencyFlags).toEqual(
      [],
    );
    assertStateInvariants(supplemented.state);
  });

  test('colostrum is only fed inside the newborn window and records misses', () => {
    const initial = buildStartingState(catalog);
    const state = {
      ...initial,
      livestock: initial.livestock.map((herd) => ({
        ...herd,
        colostrum: {
          reserveL: 2,
          lastBirthYearIndex: initial.clock.yearIndex,
          lastBirthDay: initial.clock.day,
        },
      })),
    };
    const fed = tool('give_colostrum').invoke(
      state,
      { herdId: 'H-001', calves: 2, litresPerCalf: 2 },
      { catalog },
    );
    expect(fed.code).toBe('OK');
    expect(fed.data).toMatchObject({
      fedCalves: 1,
      missedCalves: 1,
      litresUsed: 2,
    });
    expect(fed.state.livestock[0]?.colostrum).toMatchObject({
      reserveL: 0,
      calvesFed: 1,
      calvesMissed: 1,
    });

    const late = tool('give_colostrum').invoke(
      {
        ...fed.state,
        clock: { ...fed.state.clock, day: fed.state.clock.day + 3 },
      },
      { herdId: 'H-001', calves: 1 },
      { catalog },
    );
    expect(late.code).toBe('VALIDATION_ERROR');
    expect(late.data).toMatchObject({
      reason: 'no birth inside the colostrum window',
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#E2-03 apiary extraction labour and persisted standing]]
describe('E2-03 apiary extraction labour and persisted standing', () => {
  test('harvest charges labour, grades honey and persists buyer/chain state', () => {
    const initial = buildStartingState(catalog);
    const established = manageBees(
      initial,
      { action: 'establish' },
      { catalog },
    );
    const state = {
      ...established.state,
      clock: { ...established.state.clock, phase: 'evening' as const },
      extendedSystems: {
        ...established.state.extendedSystems,
        operationsLog: [
          ...(established.state.extendedSystems?.operationsLog ?? []),
          {
            id: 'OP-E2-HARVEST',
            yearIndex: established.state.clock.yearIndex,
            day: established.state.clock.day,
            phase: 'evening' as const,
            actor: 'W-owner',
            action: 'manage_bees',
            filedByAgent: true,
          },
        ],
      },
      apiary: established.state.apiary.map((entry) => ({
        ...entry,
        colony: { ...entry.colony, honeyKg: 12 },
      })),
    };
    const cashBefore = state.finance.cashCents;
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    expect(
      (harvested.data as { extractionLabourCents: number })
        .extractionLabourCents,
    ).toBeGreaterThan(0);
    expect(harvested.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(harvested.state.apiary[0]?.honeyGrade).toBe('A');
    expect(
      harvested.state.apiary[0]?.buyerStanding?.score,
    ).toBeGreaterThanOrEqual(0);
    expect(harvested.state.apiary[0]?.chainAudit?.[0]).toMatchObject({
      stage: 'extraction',
      status: 'pass',
    });
    expect(
      harvested.state.ledger.accounts.find(
        (account) => account.accountId === 'labor',
      )?.debitsCents,
    ).toBeGreaterThan(0);
    expect(harvested.state.chainAudit?.records?.[0]).toMatchObject({
      chainId: 'apiary-season',
      dutyId: 'harvest-sell',
      status: 'complete',
    });

    const standing = manageBees(
      harvested.state,
      {
        action: 'standing',
        deliveredContracts: 12,
        missedContracts: 1,
        residueViolations: 0,
        yearsTrading: 3,
      },
      { catalog },
    );
    expect(standing.code).toBe('OK');
    expect(standing.state.apiary[0]?.buyerStanding).toMatchObject({
      deliveredContracts: 12,
      missedContracts: 1,
      residueViolations: 0,
      score: (standing.data as { score: number }).score,
    });
    const quality = tool('get_apiary_quality').invoke(
      standing.state,
      { colonyId: 'B-001' },
      { catalog },
    );
    expect(quality.data).toMatchObject({
      colonies: [
        {
          colonyId: 'B-001',
          honeyGrade: 'A',
          buyerStanding: { score: (standing.data as { score: number }).score },
        },
      ],
    });
    assertStateInvariants(standing.state);
  });
});

// @lat: [[unit-engine#Engine unit tests#E2-04 calibrated events, auctions, slots, forage and genetics]]
describe('E2-04 calibrated events, auctions, slots, forage and genetics', () => {
  test('every catalogued event has a bounded magnitude band', () => {
    for (const event of catalog.events.events) {
      const magnitude = eventMagnitude(event.id, event.severity);
      expect(magnitude).toBeGreaterThan(0);
      expect(magnitude).toBeLessThanOrEqual(EVENT_MAGNITUDE_CEILING);
    }
    expect(eventMagnitude('pest_outbreak', 'medium')).toBeGreaterThan(0);
  });

  test('auction spread, processor capacity, forage and genetics constants are calibrated', () => {
    const low = auctionBidsFromPrice({
      head: 10,
      priceCentsPerHead: 100_000,
      seedDraws: [0, 0.5, 1],
    });
    const spread =
      ((low[2]?.priceCentsPerHead ?? 0) - (low[0]?.priceCentsPerHead ?? 0)) /
      100_000;
    expect(spread).toBeCloseTo(AUCTION_BID_SPREAD_FRACTION, 8);
    expect(DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD).toBe(500);
    const plan = processorDeliverySlots({
      entries: [
        {
          id: 'A',
          speciesId: 'feedlot',
          head: 400,
          readyDay: 1,
          welfareScore: 70,
        },
        {
          id: 'B',
          speciesId: 'swine',
          head: 300,
          readyDay: 1,
          welfareScore: 70,
        },
      ],
      day: 1,
      dailyCapacityHead: DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
      horizonDays: 1,
    });
    expect(plan.accepted).toHaveLength(1);
    expect(plan.queued).toHaveLength(1);
    expect(
      forageIndex({
        tMaxC: (FORAGE_MIN_BLOOM_TEMP_C + FORAGE_OPTIMAL_MAX_TEMP_C) / 2,
        tMinC: 10,
        windMs: 1,
        precipMm: 0,
        blooming: true,
      }),
    ).toBe(1);
    expect(
      forageIndex({
        tMaxC: FORAGE_MAX_BLOOM_TEMP_C + 1,
        tMinC: 10,
        windMs: 1,
        precipMm: 0,
        blooming: true,
      }),
    ).toBeLessThan(1);
    expect(DEFAULT_MAX_INBREEDING_PCT).toBe(6.25);
    expect(DEFAULT_REPLACEMENT_RATES['dairy_cow']).toBe(0.3);
  });
});

// @lat: [[unit-engine#Engine unit tests#E2 chain audit state]]
describe('E2 chain audit state', () => {
  test('persisted audit rows expose complete and missing duties', () => {
    const initial = buildStartingState(catalog);
    const state: FarmState = {
      ...initial,
      chainAudit: {
        records: [
          {
            id: 'AUD-1',
            chainId: 'apiary-season',
            dutyId: 'harvest-sell',
            status: 'complete',
            yearIndex: initial.clock.yearIndex,
            day: initial.clock.day,
            evidenceTool: 'manage_bees',
            note: 'honey harvested',
          },
        ],
        lastAuditYearIndex: initial.clock.yearIndex,
        lastAuditDay: initial.clock.day,
      },
    };
    const report = tool('get_chain_audit').invoke(state, {}, { catalog });
    expect(report.code).toBe('OK');
    const data = report.data as {
      rows: { chainId: string; dutyId: string; status: string }[];
      summary: { complete: number; missing: number };
    };
    expect(
      data.rows.find(
        (row) =>
          row.chainId === 'apiary-season' && row.dutyId === 'harvest-sell',
      )?.status,
    ).toBe('complete');
    expect(
      data.rows.find(
        (row) => row.chainId === 'apiary-season' && row.dutyId === 'treat',
      )?.status,
    ).toBe('missing');
    expect(data.summary.complete).toBe(1);
    expect(data.summary.missing).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(AUCTION_BID_SPREAD_FRACTION).not.toBeAny();
expectTypeOf(DEFAULT_MAX_INBREEDING_PCT).not.toBeAny();
expectTypeOf(DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD).not.toBeAny();
expectTypeOf(DEFAULT_REPLACEMENT_RATES).not.toBeAny();
expectTypeOf(EVENT_MAGNITUDE_CEILING).not.toBeAny();
expectTypeOf(FORAGE_MAX_BLOOM_TEMP_C).not.toBeAny();
expectTypeOf(FORAGE_MIN_BLOOM_TEMP_C).not.toBeAny();
expectTypeOf(FORAGE_OPTIMAL_MAX_TEMP_C).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(auctionBidsFromPrice).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(eventMagnitude).not.toBeAny();
expectTypeOf(forageIndex).not.toBeAny();
expectTypeOf(foundationToolEntries).not.toBeAny();
expectTypeOf(loadAnimalCatalog).not.toBeAny();
expectTypeOf(loadApiaryCatalog).not.toBeAny();
expectTypeOf(loadCommunityCatalog).not.toBeAny();
expectTypeOf(loadCropCatalog).not.toBeAny();
expectTypeOf(loadEquipmentCatalog).not.toBeAny();
expectTypeOf(loadEventsCatalog).not.toBeAny();
expectTypeOf(loadParcelCatalog).not.toBeAny();
expectTypeOf(loadProductCatalog).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(manageLivestock).not.toBeAny();
expectTypeOf(mineralStatus).not.toBeAny();
expectTypeOf(processorDeliverySlots).not.toBeAny();
expectTypeOf(standstillStatus).not.toBeAny();
