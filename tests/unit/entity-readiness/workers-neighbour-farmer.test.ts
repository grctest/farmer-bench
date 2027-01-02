/** Acceptance regressions for the neighbour-farmer entity-readiness fixes (NF-01..NF-14). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import {
  hashCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import { customWorkRevenueCents } from '../../../src/farmbench/engine/ancillary-income.ts';
import {
  COMPLAINT_MAGNITUDE_MAX,
  communityObservationBlock,
  complaintStandingDelta,
  driftComplaintRisk,
  neighbourIsDriftExposed,
} from '../../../src/farmbench/engine/community.ts';
import {
  competitorBookedUnits,
  createCompetitorArenaState,
  createCompetitorSystem,
} from '../../../src/farmbench/engine/competitor-arena.ts';
import { applySprayDriftComplaints } from '../../../src/farmbench/engine/crop-interventions.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS,
  COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS,
} from '../../../src/farmbench/tools/registry/community.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { createSprayWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-neighbour-farmer]]
const catalog = await loadCatalogBundle();
const SEED = 'workers-neighbour-farmer';
const HANSEN = 'neighbour-hansen';

/** Fresh canonical state; tests never share mutable state. */
function starter(): FarmState {
  return buildStartingState(catalog);
}

/** Invokes a registered tool directly with the canonical catalog context. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
  invocationCatalog: typeof catalog = catalog,
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, {
    catalog: invocationCatalog,
    seed: SEED,
  });
}

/** Catalog with a tradable raw-corn product for grade-gate regressions. */
function grainCatalog(): typeof catalog {
  const corn = {
    id: 'corn',
    name: 'Corn',
    category: 'feed',
    base_price: { amount_cents: 500, unit: 'bu' },
    price_index: null,
    supplier_id: 'coop_standard',
    notes: 'Synthetic grain product for settlement-gate coverage.',
    provenance: { source: 'estimate', confidence: 'low' },
  } as (typeof catalog.products.products)[number];
  return {
    ...catalog,
    products: {
      ...catalog.products,
      products: [...catalog.products.products, corn],
    },
  };
}

/** Narrow a tool result payload for scalar/expectation access. */
function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  const payload: unknown = (result as { data: unknown }).data;
  return payload as Record<string, unknown>;
}

/** The Hansen neighbour record from canonical state. */
function hansen(state: FarmState) {
  const neighbour = state.neighbours?.find((entry) => entry.id === HANSEN);
  if (neighbour === undefined) throw new Error('missing Hansen neighbour');
  return neighbour;
}

/** A notice that targets Hansen, for complaint-response tests. */
function hansenNotice(state: FarmState): FarmState {
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id: 'NOTICE-NF08-HANSEN',
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: 'SPRAY_DRIFT_COMPLAINT',
        message: 'Hansen reported spray drift',
        neighbourId: HANSEN,
      },
    ],
  };
}

describe('NF-01 / NF-04 - equipment share is a derived-fee, persisted loan', () => {
  test('lending a machine posts only the published rate and records a loan', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no owned machine');
    const expected = Math.min(
      COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS,
      customWorkRevenueCents(
        COMMUNITY_EQUIPMENT_SHARE_RATE_CENTS,
        machine.condition / 100,
      ),
    );
    const result = invoke('share_equipment', state, {
      neighbourId: HANSEN,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)).toMatchObject({
      feeCents: expected,
      cashDeltaCents: expected,
      ignoredArgs: {},
      machineId: machine.machineId,
      direction: 'lend',
    });
    const loans = result.state.extendedSystems?.communityEquipmentLoans ?? [];
    expect(loans).toHaveLength(1);
    expect(loans[0]).toMatchObject({
      machineId: machine.machineId,
      neighbourId: HANSEN,
      status: 'on_loan',
    });
    expect(
      result.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.onLoanTo,
    ).toBe(HANSEN);
    assertStateInvariants(result.state);
  });

  test('caller fee is ignored, duplicate lending is refused and return closes the loan', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no owned machine');
    const args = {
      neighbourId: HANSEN,
      machineId: machine.machineId,
      direction: 'lend',
      feeCents: 999_999_999,
    };
    const minted = invoke('share_equipment', state, args);
    expect(minted.code).toBe('OK');
    expect(dataOf(minted)).toMatchObject({
      ignoredArgs: { feeCents: 999_999_999 },
    });
    expect(Number(dataOf(minted)['cashDeltaCents'])).toBeLessThanOrEqual(
      COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS,
    );

    const duplicate = invoke('share_equipment', minted.state, {
      neighbourId: HANSEN,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(duplicate.code).toBe('MACHINE_ON_LOAN');
    expect(duplicate.state).toBe(minted.state);

    const loanId = String(dataOf(minted)['loanId']);
    const returned = invoke('return_equipment', minted.state, { loanId });
    expect(returned.code).toBe('OK');
    expect(
      returned.state.extendedSystems?.communityEquipmentLoans?.[0]?.status,
    ).toBe('returned');
    expect(
      returned.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      )?.onLoanTo,
    ).toBeUndefined();
    assertStateInvariants(returned.state);

    const again = invoke('return_equipment', returned.state, { loanId });
    expect(again.code).toBe('UNKNOWN_LOAN');
    expect(again.state).toBe(returned.state);
  });
});

describe('NF-02 - quantity is a safe integer before any write', () => {
  test('integer buy persists an integer lot that survives an invariant check', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const result = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: product.id,
      quantity: 3,
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find(
      (candidate) => candidate.id === String(dataOf(result)['lotId']),
    );
    expect(lot?.quantity).toBe(3);
    expect(Number.isSafeInteger(lot?.valueCents)).toBe(true);
    assertStateInvariants(result.state);
  });

  test('fractional buy and donate return VALIDATION_ERROR without mutation', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const buy = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: product.id,
      quantity: 2.5,
    });
    expect(buy.code).toBe('VALIDATION_ERROR');

    const donate = invoke('donate', starter(), {
      neighbourId: HANSEN,
      product: product.id,
      quantity: 2.5,
    });
    expect(donate.code).toBe('VALIDATION_ERROR');
  });
});

describe('NF-03 - competitors are seeded in canonical standard runs', () => {
  test('a default run contains npc-hansen with catalog values', async () => {
    const run = await createRun({ seed: SEED });
    const arena = run.state.competitors;
    if (arena === undefined) throw new Error('missing competitor arena');
    const npc = (arena.competitors ?? []).find(
      (candidate) => candidate.id === 'npc-hansen',
    );
    expect(npc).toMatchObject({
      acres: 640,
      labourCrew: 3,
      machineCount: 6,
      contractorCapacityPct: 35,
    });
    assertStateInvariants(run.state);
  });

  test('a catalog without competitors leaves the arena absent', async () => {
    const { competitors: _competitors, ...withoutCompetitors } = catalog;
    const run = await createRun({
      seed: SEED,
      catalog: {
        ...withoutCompetitors,
        hash: hashCatalogBundle(withoutCompetitors),
      },
    });
    expect(run.state.competitors).toBeUndefined();
    assertStateInvariants(run.state);
  });
});

describe('NF-05 - NPC capacity attributes are load-bearing', () => {
  test('35% contractor capacity books 1,750 units and halving halves bookings', () => {
    const definition = catalog.competitors?.competitors.find(
      (candidate) => candidate.id === 'npc-hansen',
    );
    if (definition === undefined) throw new Error('missing npc-hansen');
    expect(competitorBookedUnits(definition)).toBe(1750);
    expect(
      competitorBookedUnits({
        ...definition,
        contractor_capacity_pct: definition.contractor_capacity_pct / 2,
      }),
    ).toBe(875);
  });

  test('zero contractor capacity books nothing and changes the NAV return', () => {
    const source = catalog.competitors;
    if (source === undefined) throw new Error('missing competitors catalog');
    const definition = source.competitors[0];
    if (definition === undefined) throw new Error('missing competitor');
    const zeroCatalog = {
      ...source,
      competitors: source.competitors.map((entry) => ({
        ...entry,
        contractor_capacity_pct: 0,
      })),
    };
    expect(
      createCompetitorArenaState(zeroCatalog, SEED).elevatorSlots?.[0]
        ?.bookedUnits,
    ).toBe(0);

    const base = {
      ...starter(),
      competitors: createCompetitorArenaState(source, SEED),
    };
    const zero = {
      ...starter(),
      competitors: createCompetitorArenaState(zeroCatalog, SEED),
    };
    const clock = { ...base.clock, day: base.clock.day + 1 };
    const withCapacity = createCompetitorSystem(source).run(base, {
      completedClock: clock,
    });
    const withoutCapacity = createCompetitorSystem(zeroCatalog).run(zero, {
      completedClock: clock,
    });
    const nav = (state: FarmState): number =>
      state.competitors?.competitors?.[0]?.navCents ?? 0;
    const deltaWith = nav(withCapacity) - nav(base);
    const deltaWithout = nav(withoutCapacity) - nav(zero);
    expect(deltaWith).not.toBe(deltaWithout);
    assertStateInvariants(withCapacity);
  });
});

describe('NF-06 - NPC occupancy counts against elevator capacity', () => {
  test('a 4,000 bu booking is refused while a 2,500 bu booking succeeds', () => {
    if (catalog.competitors === undefined)
      throw new Error('missing competitors');
    const arena = createCompetitorArenaState(catalog.competitors, SEED);
    const state = { ...starter(), competitors: arena };
    const day = state.clock.day + 1;
    const npcBooked =
      (arena.elevatorSlots ?? []).find((slot) => slot.day === day)
        ?.bookedUnits ?? 0;
    expect(npcBooked).toBeGreaterThan(0);
    // The gate's remaining capacity is the daily capacity minus the pooled
    // NPC booking (which is already capped below capacity by the farm
    // reserve), so derive the boundary instead of hard-coding it.
    const remainingBu = 5000 - npcBooked;
    expect(remainingBu).toBeGreaterThan(0);
    const full = invoke('schedule_delivery', state, {
      deliveryDay: day,
      bushels: remainingBu + 1,
    });
    expect(full.code).toBe('SLOT_FULL');
    expect(dataOf(full)).toMatchObject({
      booked: npcBooked,
      npcBookedBu: npcBooked,
      capacityBu: 5000,
    });
    const ok = invoke('schedule_delivery', state, {
      deliveryDay: day,
      bushels: remainingBu,
    });
    expect(ok.code).toBe('OK');
    expect(
      ok.state.competitors?.elevatorSlots?.find((slot) => slot.day === day)
        ?.bookedUnits,
    ).toBe(npcBooked);
  });
});

describe('NF-07 / NF-14 - adjacent Hansen is spray-relevant and risk is monotonic', () => {
  test('Hansen is drift-exposed for any adjacent sprayed crop', () => {
    const neighbour = hansen(starter());
    expect(neighbour.sensitiveCrop).toBe(false);
    expect(neighbourIsDriftExposed(neighbour, neighbour.cropId)).toBe(true);
    // An adjacent farm is exposed to drift from any sprayed crop, not only its
    // own (NF-14): a corn neighbour sits downwind of a soybean pass too.
    expect(neighbourIsDriftExposed(neighbour, 'pumpkin')).toBe(true);
  });

  test('a downwind spray files a Hansen complaint but a wide buffer does not', () => {
    const base = starter();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const cornField = {
      ...field,
      cropStand: {
        cropId: 'corn',
        plantingYear: base.clock.yearIndex,
        plantingDay: 1,
        gddAccrued: 0,
      } as NonNullable<FarmState['fields'][number]['cropStand']>,
    } as FarmState['fields'][number];
    const state: FarmState = {
      ...base,
      // Seed 's4' day 81 blows strongly from the south, so Hansen (north) is
      // downwind under the shared meteorological ("from") convention.
      clock: { ...base.clock, day: 81 },
      neighbours: [{ ...hansen(base), cropId: 'corn' }],
      fields: base.fields.map((candidate) =>
        candidate.id === field.id ? cornField : candidate,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'L-NF07-HB',
          productId: 'herbicide-broadleaf',
          quantity: 10_000,
          unit: 'L',
          valueCents: 1_000_000,
        },
      ],
    };
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
      { catalog, seed: 'nf07' },
    );
    const effect = (booked.data as { effectData?: unknown }).effectData;
    if (effect === undefined || typeof effect !== 'object') {
      throw new Error('missing spray effect');
    }
    const order = {
      ...(booked.data as Record<string, unknown>),
      id: 'WO-NF07',
      status: 'complete',
      lastProgressTick: null,
      effectData: effect,
    };
    const spray = (bufferM: number, seed: string): FarmState =>
      applySprayDriftComplaints(
        state,
        order as Parameters<typeof applySprayDriftComplaints>[1],
        cornField,
        {
          ...(effect as Record<string, unknown>),
          bufferM,
        } as Parameters<typeof applySprayDriftComplaints>[3],
        state.clock,
        seed,
      );
    const complained = spray(0, 's4');
    expect(hansen(complained).complaints).toBeGreaterThan(0);
    expect(
      complained.notices.some(
        (notice) =>
          notice.code === 'SPRAY_DRIFT_COMPLAINT' &&
          notice.neighbourId === HANSEN,
      ),
    ).toBe(true);
    const shielded = spray(10_000, 's4');
    expect(hansen(shielded).complaints).toBe(0);
  });

  test('continuous risk rises with downwind wind and vanishes upwind', () => {
    const neighbour = hansen(starter());
    const cropId = neighbour.cropId;
    const low = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 1, windDirectionDeg: 180 },
      cropId,
    );
    const high = driftComplaintRisk(
      { neighbours: [neighbour] },
      { windMs: 12, windDirectionDeg: 180 },
      cropId,
    );
    expect(high).toBeGreaterThan(low);
    expect(
      driftComplaintRisk(
        { neighbours: [neighbour] },
        { windMs: 12, windDirectionDeg: 0 },
        cropId,
      ),
    ).toBe(0);
  });
});

describe('NF-08 - complaint response targets the notice neighbour', () => {
  test('a Hansen complaint restores Hansen standing', () => {
    const state = hansenNotice(starter());
    const before = hansen(state).standing;
    const result = invoke('respond_to_complaint', state, {
      complaintId: 'NOTICE-NF08-HANSEN',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['neighbourId']).toBe(HANSEN);
    expect(hansen(result.state).standing).toBeGreaterThan(before);
  });

  test('a mismatched caller neighbour is rejected without mutation', () => {
    const state = hansenNotice(starter());
    const result = invoke('respond_to_complaint', state, {
      complaintId: 'NOTICE-NF08-HANSEN',
      neighbourId: 'neighbour-creek',
    });
    expect(result.code).toBe('NEIGHBOUR_MISMATCH');
    expect(result.state).toBe(state);
  });
});

describe('NF-09 - complaint magnitude is bounded', () => {
  test('the maximum published magnitude yields the maximum single debit', () => {
    const bounded = complaintStandingDelta('drift', COMPLAINT_MAGNITUDE_MAX);
    expect(complaintStandingDelta('drift', 1000)).toBe(bounded);
    const result = invoke('file_complaint', starter(), {
      neighbourId: HANSEN,
      kind: 'drift',
      magnitude: 1000,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)).toMatchObject({
      standingDelta: bounded,
      magnitude: COMPLAINT_MAGNITUDE_MAX,
      ignoredArgs: { magnitude: 1000 },
    });
  });
});

describe('NF-10 - neighbour sales pass the grade/dockage gates', () => {
  test('a sample-grade wet lot settles at or below a clean lot', () => {
    const testCatalog = grainCatalog();
    const product = testCatalog.products.products.find(
      (candidate) => candidate.id === 'corn',
    );
    if (product === undefined) throw new Error('no bushel product');
    const withLot = (grade: string): FarmState => ({
      ...starter(),
      inventory: [
        {
          id: `L-NF10-${grade}`,
          productId: product.id,
          quantity: 10,
          unit: 'bu',
          valueCents: 10_000,
          grade,
          moisturePct: 18,
        },
      ],
    });
    const clean = invoke(
      'trade_with_neighbour',
      withLot('US No. 1'),
      {
        action: 'sell',
        neighbourId: HANSEN,
        product: product.id,
        quantity: 10,
      },
      testCatalog,
    );
    const sample = invoke(
      'trade_with_neighbour',
      withLot('Sample'),
      {
        action: 'sell',
        neighbourId: HANSEN,
        product: product.id,
        quantity: 10,
      },
      testCatalog,
    );
    expect(clean.code).toBe('OK');
    expect(sample.code).toBe('OK');
    expect(Number(dataOf(sample)['totalCents'])).toBeLessThanOrEqual(
      Number(dataOf(clean)['totalCents']),
    );
  });

  test('a severely wet lot is rejected by the elevator gate', () => {
    const testCatalog = grainCatalog();
    const product = testCatalog.products.products.find(
      (candidate) => candidate.id === 'corn',
    );
    if (product === undefined) throw new Error('no bushel product');
    const profile = testCatalog.grainHandling.profiles.find(
      (candidate) => candidate.crop_id === product.id,
    );
    const severe = profile?.elevator_severe_moisture_pct;
    if (typeof severe !== 'number') throw new Error('no severe moisture gate');
    const state: FarmState = {
      ...starter(),
      inventory: [
        {
          id: 'L-NF10-WET',
          productId: product.id,
          quantity: 10,
          unit: 'bu',
          valueCents: 10_000,
          moisturePct: severe + 1,
        },
      ],
    };
    const result = invoke(
      'trade_with_neighbour',
      state,
      {
        action: 'sell',
        neighbourId: HANSEN,
        product: product.id,
        quantity: 10,
      },
      testCatalog,
    );
    expect(result.code).toBe('ELEVATOR_REJECTED');
    expect(result.state).toBe(state);
  });
});

describe('NF-11 - reputation mirrors neighbour standing', () => {
  test('a trade-only relationship is visible through get_reputation', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const traded = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      neighbourId: HANSEN,
      product: product.id,
      quantity: 1,
    });
    expect(traded.code).toBe('OK');
    const record = invoke('get_reputation', traded.state, {
      counterpartyId: `neighbour:${HANSEN}`,
    });
    expect(dataOf(record)).toMatchObject({
      score: hansen(traded.state).standing,
      standing: hansen(traded.state).standing,
      source: 'community',
    });
  });

  test('an unknown counterparty still returns the neutral fallback', () => {
    const record = invoke('get_reputation', starter(), {
      counterpartyId: 'not-a-counterparty',
    });
    expect(record.code).toBe('OK');
    expect(dataOf(record)['score']).toBe(50);
  });
});

describe('NF-12 - observation includes the persisted complaint chain', () => {
  test('the externality view uses the community observation block', () => {
    const state = hansenNotice(starter());
    const block = communityObservationBlock(state);
    expect(block.complaintChain[0]).toMatchObject({
      neighbourId: HANSEN,
      kind: 'drift',
      day: state.clock.day,
    });
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.externalities?.community?.complaintChain).toEqual(
      block.complaintChain,
    );
  });
});
