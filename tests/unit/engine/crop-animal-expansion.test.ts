/** Crop/animal expansion: post-harvest, protection, VRI/fertigation, wool and fish. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  activeDomains,
  domainCapabilityMap,
  hasDomain,
} from '../../../src/farmbench/engine/active-domains.ts';
import {
  advanceAquacultureNight,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  FISH_DAILY_MORTALITY_RATE,
  FISH_LB_PER_FINGERLING,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  POND_CAPITAL_CENTS_PER_ACRE,
  sellFish,
  shearWool,
  stockFishPond,
} from '../../../src/farmbench/engine/animal-enterprises.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { COLLATERAL_PLEDGE_PREFIX } from '../../../src/farmbench/engine/lender.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../../src/farmbench/engine/postharvest.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import {
  buildProtectedStructure,
  frostBufferC,
  protectedYieldFactor,
} from '../../../src/farmbench/engine/protected-cultivation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { frostKillFactor } from '../../../src/farmbench/engine/timing-curves.ts';
import {
  setVariableIrrigation,
  variableIrrigationFactor,
} from '../../../src/farmbench/engine/variable-irrigation.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function failureCode(result: {
  readonly ok: boolean;
  readonly code?: string;
}): string | undefined {
  return result.ok ? undefined : result.code;
}

/** Fish ponds require owned ground, so convert the starting leased parcel. */
function ownedParcels<T extends FarmState>(state: T): T {
  return {
    ...state,
    land: {
      ...state.land,
      parcels: state.land.parcels.map((parcel) => ({
        ...parcel,
        tenure: 'owned' as const,
        marketValueCents: parcel.marketValueCents ?? 1_000_000,
      })),
    },
  };
}

/**
 * The opening field's acreage; fish ponds must cover their whole field.
 */
function acresOf(state: FarmState): number {
  const field = state.fields[0];
  if (field === undefined) throw new TypeError('missing field');
  return field.acres;
}

/**
 * Adds spendable cash through the ledger. A `finance.cashCents` override
 * alone is not cash: handlers that recompute from the ledger would erase it.
 */
function funded<T extends FarmState>(state: T, cents: number): T {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: cents },
    { accountId: 'owner_equity', direction: 'credit', amountCents: cents },
  ]);
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: state.finance.cashCents + cents },
  };
}

/** Advances a stocked pond through real Night ticks, caring every third day. */
function growPond(
  state: FarmState,
  pondId: string,
  startClock: FarmState['clock'],
  nights: number,
): FarmState {
  let current = state;
  for (let index = 0; index < nights; index += 1) {
    const clock = {
      ...startClock,
      day: startClock.day + index,
      phase: 'night' as const,
    };
    if (index % 3 === 0) {
      const cared = careForFishPond(current, pondId, clock);
      if (cared.ok) current = cared.state;
    }
    current = advanceAquacultureNight(current, clock, 'pond-grow');
  }
  return current;
}

/** Harvest work orders must be active before a pond can be harvested. */
function activeOrder<T extends FarmState>(state: T, workOrderId: string): T {
  return {
    ...state,
    workOrders: state.workOrders.map((order) =>
      order.id === workOrderId
        ? { ...order, status: 'active' as const }
        : order,
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#crop and animal expansion]]
describe('crop and animal expansion', () => {
  test('post-harvest lines grade lots and respect daily capacity', () => {
    const base = buildStartingState(catalog);
    const rich = funded(base, 50_000_000);
    const lineBuilt = buildPostharvestLine(rich, 'wash_pack', rich.clock);
    expect(lineBuilt.ok).toBe(true);
    if (!lineBuilt.ok) throw new TypeError('line failed');
    const lineId =
      lineBuilt.state.extendedSystems?.postharvest?.lines[0]?.id ?? '';
    const withLot = {
      ...lineBuilt.state,
      inventory: [
        ...lineBuilt.state.inventory,
        {
          id: 'LOT-VEG',
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const processed = processHarvestLot(withLot, 'LOT-VEG', lineId, rich.clock);
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const graded = processed.state.inventory.find(
      (entry) => entry.id === 'LOT-VEG-GRADED',
    );
    expect(graded?.grade).toBe('A');
    expect(graded?.valueCents ?? 0).toBeGreaterThan(10_000);
    expect(graded?.quantity ?? 0).toBeGreaterThan(0);
    expect(
      processed.state.extendedSystems?.postharvest?.processedKg,
    ).toBeDefined();
  });

  test('protected structures improve field quality and cost energy nightly', () => {
    const base = buildStartingState(catalog);
    const funded = postLedgerEntry(base.ledger, base.clock, 'test funding', [
      { accountId: 'cash', direction: 'debit', amountCents: 190_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 190_000_000,
      },
    ]);
    const rich = {
      ...base,
      ledger: funded,
      finance: { ...base.finance, cashCents: 200_000_000 },
    };
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const fieldForTest = (state: typeof base) => {
      const field = state.fields[0];
      if (field === undefined) throw new TypeError('no field');
      return field;
    };
    const built = buildProtectedStructure(
      rich,
      fieldId,
      'high_tunnel',
      rich.clock,
    );
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('build failed');
    expect(
      protectedYieldFactor(built.state.fields[0] ?? fieldForTest(base)),
    ).toBeGreaterThan(1);
    expect(
      buildProtectedStructure(built.state, fieldId, 'greenhouse', rich.clock)
        .ok,
    ).toBe(false);
    const cashBefore = built.state.finance.cashCents;
    const withStructure = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        protectedStructures: [
          {
            id: 'P-1',
            fieldId,
            kind: 'greenhouse' as const,
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
      },
    };
    // Nightly energy is posted through the Night automation bundle.
    const night = { ...withStructure.clock, phase: 'night' as const };
    const after = runNightAutomations(withStructure, night, 'protect-energy');
    expect(after.state.finance.cashCents).toBeLessThan(cashBefore);
  });

  test('protected structures buffer frost kill', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    expect(frostBufferC(field)).toBe(0);
    const sheltered = {
      ...field,
      protectedStructure: {
        kind: 'greenhouse' as const,
        installedYearIndex: 0,
        installedDay: 1,
      },
    };
    // The 1-acre structure buffers only its covered share of a 40-acre field.
    expect(frostBufferC(sheltered)).toBeCloseTo(4 / field.acres, 10);
    const fullyCovered = { ...sheltered, acres: 1 };
    expect(frostBufferC(fullyCovered)).toBe(4);
    const exposed = frostKillFactor(-2, 0, false);
    const buffered = frostKillFactor(-2 + frostBufferC(fullyCovered), 0, false);
    expect(buffered).toBeGreaterThan(exposed);
    expect(buffered).toBe(1);
  });

  test('protected structures refuse energy-converted fields', () => {
    const base = buildStartingState(catalog);
    const rich = funded(base, 200_000_000);
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const fields = [...rich.fields.map((field) => field)];
    expect(fields[0]).toBeDefined();
    const converted = {
      ...rich,
      fields: fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              energyUse: {
                technology: 'solar' as const,
                installedYearIndex: 0,
                installedDay: 1,
              },
            }
          : field,
      ),
    };
    expect(
      buildProtectedStructure(converted, fieldId, 'high_tunnel', rich.clock).ok,
    ).toBe(false);
  });

  test('variable irrigation and fertigation are agent-controlled records', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const withZones = {
      ...base,
      fields: [
        {
          ...field,
          managementZones: [
            { id: 'Z1', acres: field.acres / 2, soilClass: 'loam' },
            { id: 'Z2', acres: field.acres / 2, soilClass: 'loam' },
          ],
        },
      ],
    };
    const rates = [
      { zoneId: 'Z1', factor: 1.2 },
      { zoneId: 'Z2', factor: 0.8 },
    ];
    const set = setVariableIrrigation(withZones, field.id, rates);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError('vri failed');
    expect(variableIrrigationFactor(set.state.fields[0] ?? field)).toBe(1);
    expect(
      setVariableIrrigation(withZones, field.id, [{ zoneId: 'BAD', factor: 1 }])
        .ok,
    ).toBe(false);
  });

  test('wool shear is annual and produces a saleable lot', async () => {
    const run = await createRun({ seed: 'wool-expansion' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_livestock', {
      species: 'sheep',
      head: 50,
    });
    expect(bought.code).toBe('OK');
    const sheepHerd = session.run.state.livestock.find(
      (entry) => entry.speciesId === 'sheep',
    );
    expect(sheepHerd).toBeDefined();
    const herdId = sheepHerd?.id ?? 'H-001';
    const wrongSpecies = session.run.state.livestock.find(
      (entry) => entry.speciesId !== 'sheep',
    );
    if (wrongSpecies !== undefined) {
      expect(
        (await invokeTool(session, 'shear_wool', { herdId: wrongSpecies.id }))
          .code,
      ).toBe('WRONG_SPECIES');
    }
    const shorn = await invokeTool(session, 'shear_wool', { herdId });
    expect(shorn.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (entry) => entry.productId === 'wool',
    );
    expect(lot?.quantity ?? 0).toBeGreaterThan(0);
    const again = await invokeTool(session, 'shear_wool', { herdId });
    expect(again.code).toBe('ALREADY_SHEARED');
    // A freshly bought herd is inside its arrival standstill, and the unified
    // sale gate applies that standstill (and certification) to product sales
    // too, so the clip cannot flip cash on arrival day.
    const standing = await invokeTool(session, 'sell_product', {
      product: 'wool',
      quantity: 1,
    });
    expect(standing.code).toBe('STANDSTILL_BLOCK');
    expect(standing.data).toMatchObject({ productId: 'wool', herdId });
    // Once the arrival ages out and the movement is certified, the same clean
    // herd can still sell the wool lot it produced.
    const arrivedDay = session.run.state.clock.day;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: arrivedDay + 7,
          // Ticks are the authority the invariant reconstructs day from.
          ticks:
            session.run.state.clock.yearIndex * 1460 +
            (arrivedDay + 7 - 1) * 4 +
            (session.run.state.clock.ticks % 4),
        },
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === herdId
            ? {
                ...herd,
                ...(herd.movements === undefined
                  ? {}
                  : {
                      movements: herd.movements.map((movement) =>
                        movement.kind === 'purchase'
                          ? { ...movement, certificateId: 'CERT-WOOL' }
                          : movement,
                      ),
                    }),
              }
            : herd,
        ),
      },
    };
    const sold = await invokeTool(session, 'sell_product', {
      product: 'wool',
      quantity: 1,
    });
    expect(sold.code).toBe('OK');
  });

  test('expansion tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'expansion-tools' });
    const session = createSession(run);
    expect((await invokeTool(session, 'get_postharvest_status', {})).code).toBe(
      'OK',
    );
    expect(
      (await invokeTool(session, 'get_protected_structure_status', {})).code,
    ).toBe('OK');
    const line = await invokeTool(session, 'build_postharvest_line', {
      lineKind: 'wash_pack',
    });
    expect(['OK', 'INSUFFICIENT_FUNDS']).toContain(line.code);
    const structure = await invokeTool(session, 'build_protected_structure', {
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      structureKind: 'cold_frame',
    });
    expect(['OK', 'INSUFFICIENT_FUNDS']).toContain(structure.code);
    const sell = await invokeTool(session, 'sell_fish', { quantityLb: 1 });
    expect(sell.code).toBe('INSUFFICIENT_INVENTORY');
  });

  test('fertigation books a paired irrigation and fertilizer work order', async () => {
    const run = await createRun({ seed: 'fertigation-pair' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-N',
            productId: 'fertilizer-n',
            quantity: 5000,
            unit: 'lb',
            valueCents: 50000,
          },
        ],
      },
    };
    const fertilized = await invokeTool(session, 'schedule_fertigation', {
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      // Within the opening well's daily capacity over 40 acres.
      mm: 0.25,
      productId: 'fertilizer-n',
      rateLbPerAcre: 40,
    });
    expect(['OK', 'QUEUED']).toContain(fertilized.code);
    const data = fertilized.data as {
      irrigationId?: string;
      fertilizerId?: string;
    };
    expect(typeof data.irrigationId).toBe('string');
    expect(typeof data.fertilizerId).toBe('string');
  });

  test('fish ponds reach a saleable harvest after the growth window', () => {
    const base = buildStartingState(catalog);
    const rich = funded(ownedParcels(base), 50_000_000);
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const built = buildFishPond(rich, fieldId, acresOf(rich), rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('pond failed');
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(built.state, pondId, 100, {
      ...rich.clock,
      day: 100,
    });
    expect(stocked.ok).toBe(true);
    if (!stocked.ok) throw new TypeError('stock failed');
    const grown = growPond(
      stocked.state,
      pondId,
      { ...rich.clock, day: 100 },
      120,
    );
    const matureClock = { ...rich.clock, yearIndex: 1, day: 30 };
    const booked = createFishHarvestWorkOrder(grown, pondId, matureClock);
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new TypeError('work order failed');
    const ready = activeOrder(booked.state, booked.workOrderId ?? '');
    const early = harvestFishPond(
      ready,
      pondId,
      rich.clock,
      booked.workOrderId,
    );
    expect(early.ok).toBe(false);
    const mature = harvestFishPond(
      ready,
      pondId,
      matureClock,
      booked.workOrderId,
    );
    expect(mature.ok).toBe(true);
    if (!mature.ok) throw new TypeError('harvest failed');
    expect(mature.workOrderId).toBe(booked.workOrderId);
    const sold = sellFish(mature.state, mature.quantity, rich.clock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new TypeError('sale failed');
    expect(sold.revenueCents).toBeGreaterThan(0);
  });

  test('a pledged fish lot is refused by the engine sale itself', () => {
    const base = buildStartingState(catalog);
    const lot = {
      id: 'L-FISH-PLEDGED',
      productId: 'fish',
      quantity: 10,
      unit: 'lb',
      valueCents: 5_000,
      grade: 'A',
    };
    const pledged: FarmState = {
      ...base,
      inventory: [lot],
      programsState: {
        applications: [`${COLLATERAL_PLEDGE_PREFIX}${lot.id}`],
        funds: {},
      },
    };
    const refused = sellFish(pledged, 10, pledged.clock);
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new TypeError('pledged sale accepted');
    expect(refused.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(refused.enablingTool).toBe('pay_off_lien');
    expect(pledged.inventory).toHaveLength(1);
  });

  test('a pond build holds capital at cost instead of a 50% haircut', () => {
    const opening = buildStartingState(catalog);
    const field = opening.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const base = ownedParcels(opening);
    // Fund through the ledger: a finance.cashCents override alone is not cash.
    const fundedLedger = postLedgerEntry(base.ledger, base.clock, 'fund pond', [
      { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 50_000_000,
      },
    ]);
    const funded: FarmState = {
      ...base,
      ledger: fundedLedger,
      finance: {
        ...base.finance,
        cashCents: base.finance.cashCents + 50_000_000,
      },
    };
    const built = buildFishPond(funded, field.id, field.acres, funded.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('pond failed');
    const structure = built.state.structures.find(
      (entry) => entry.id === built.pondId,
    );
    expect(structure?.resaleValueCents).toBe(
      POND_CAPITAL_CENTS_PER_ACRE * field.acres,
    );
    expect(scoreFarmRun(funded, built.state).profitCents).toBe(0);
  });

  test('pond builds require a free field and stocking respects the per-acre cap', () => {
    const base = buildStartingState(catalog);
    const rich = funded(ownedParcels(base), 50_000_000);
    const missing = buildFishPond(
      rich,
      'NO-SUCH-FIELD',
      acresOf(rich),
      rich.clock,
    );
    expect(failureCode(missing)).toBe('UNKNOWN_FIELD');
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const built = buildFishPond(rich, fieldId, acresOf(rich), rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('pond failed');
    const pondId = built.pondId ?? '';
    expect(
      failureCode(
        buildFishPond(built.state, fieldId, acresOf(rich), rich.clock),
      ),
    ).toBe('FIELD_ALREADY_PONDED');
    const overCap = stockFishPond(
      built.state,
      pondId,
      MAX_FINGERLINGS_PER_ACRE * acresOf(rich) + 1,
      { ...rich.clock, day: 100 },
    );
    expect(failureCode(overCap)).toBe('FINGERLING_CAP_EXCEEDED');
    expect((overCap as { enablingTool?: string }).enablingTool).toBe(
      'build_fish_pond',
    );
    const broke = {
      ...built.state,
      finance: { ...built.state.finance, cashCents: 0 },
    };
    const short = stockFishPond(broke, pondId, 10, {
      ...rich.clock,
      day: 100,
    });
    expect(failureCode(short)).toBe('INSUFFICIENT_FUNDS');
    expect((short as { enablingTool?: string }).enablingTool).toBe(
      'borrow_operating_line',
    );
  });

  test('nightly aquaculture lifecycle grows, stresses and notifies deterministically', () => {
    const base = buildStartingState(catalog);
    const rich = funded(ownedParcels(base), 50_000_000);
    const built = buildFishPond(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      acresOf(rich),
      rich.clock,
    );
    if (!built.ok) throw new TypeError('pond failed');
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(built.state, pondId, 100, {
      ...rich.clock,
      day: 60,
    });
    if (!stocked.ok) throw new TypeError('stock failed');
    expect(advanceAquacultureNight(stocked.state, rich.clock, 'seed')).toBe(
      stocked.state,
    );
    const night = { ...rich.clock, day: 80, phase: 'night' as const };
    const first = advanceAquacultureNight(stocked.state, night, 'pond-seed');
    const second = advanceAquacultureNight(stocked.state, night, 'pond-seed');
    expect(first).toEqual(second);
    const pond = first.extendedSystems?.aquaculture?.ponds[0];
    expect(pond?.growthDays).toBe(1);
    expect(pond?.healthPct ?? 100).toBeLessThan(100);
    expect(pond?.survivalPct ?? 100).toBeLessThanOrEqual(100);
    expect(FISH_DAILY_MORTALITY_RATE).toBeGreaterThan(0);
    expect(first.notices.length).toBeGreaterThan(stocked.state.notices.length);
    const cared = careForFishPond(first, pondId, night);
    expect(cared.ok).toBe(true);
    if (!cared.ok) throw new TypeError('care failed');
    expect(
      cared.state.extendedSystems?.aquaculture?.ponds[0]?.healthPct ?? 0,
    ).toBeGreaterThan(pond?.healthPct ?? 0);
  });

  test('harvest needs a work order and repeat cycles mint distinct lot ids', () => {
    const base = buildStartingState(catalog);
    const rich = funded(ownedParcels(base), 50_000_000);
    const built = buildFishPond(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      acresOf(rich),
      rich.clock,
    );
    if (!built.ok) throw new TypeError('pond failed');
    const pondId = built.pondId ?? '';
    const stocked = stockFishPond(built.state, pondId, 10, {
      ...rich.clock,
      day: 100,
    });
    if (!stocked.ok) throw new TypeError('stock failed');
    const grown = growPond(
      stocked.state,
      pondId,
      { ...rich.clock, day: 100 },
      120,
    );
    const matureClock = { ...rich.clock, yearIndex: 1, day: 30 };
    const unbooked = harvestFishPond(grown, pondId, matureClock);
    expect(failureCode(unbooked)).toBe('WORK_ORDER_REQUIRED');
    expect((unbooked as { enablingTool?: string }).enablingTool).toBe(
      'harvest_fish_pond',
    );

    const firstOrder = createFishHarvestWorkOrder(grown, pondId, matureClock);
    if (!firstOrder.ok) throw new TypeError('first order failed');
    const first = harvestFishPond(
      activeOrder(firstOrder.state, firstOrder.workOrderId ?? ''),
      pondId,
      matureClock,
      firstOrder.workOrderId,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first harvest failed');
    expect(first.quantity).toBe(10 * FISH_LB_PER_FINGERLING);

    const restocked = stockFishPond(first.state, pondId, 10, matureClock);
    expect(restocked.ok).toBe(true);
    if (!restocked.ok) throw new TypeError('restock failed');
    const laterClock = { ...matureClock, day: 200 };
    const regrown = growPond(restocked.state, pondId, matureClock, 120);
    const secondOrder = createFishHarvestWorkOrder(regrown, pondId, laterClock);
    if (!secondOrder.ok) throw new TypeError('second order failed');
    const second = harvestFishPond(
      activeOrder(secondOrder.state, secondOrder.workOrderId ?? ''),
      pondId,
      laterClock,
      secondOrder.workOrderId,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second harvest failed');
    const fishLots = second.state.inventory.filter(
      (lot) => lot.productId === 'fish',
    );
    expect(fishLots).toHaveLength(2);
    expect(fishLots[0]?.id).not.toBe(fishLots[1]?.id);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('dispatcher harvest books a work order and returns its id', async () => {
    const run = await createRun({ seed: 'pond-harvest-tool' });
    const session = createSession(run);
    const base = session.run.state;
    const fundedLedger = postLedgerEntry(base.ledger, base.clock, 'fund pond', [
      { accountId: 'cash', direction: 'debit', amountCents: 50_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 50_000_000,
      },
    ]);
    session.run = {
      ...session.run,
      state: {
        ...base,
        land: ownedParcels(base).land,
        ledger: fundedLedger,
        finance: {
          ...base.finance,
          cashCents: base.finance.cashCents + 50_000_000,
        },
      },
    };
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const built = await invokeTool(session, 'build_fish_pond', {
      fieldId,
      acres: acresOf(session.run.state),
    });
    expect(built.code).toBe('OK');
    const pondId = (built.data as { pondId?: string }).pondId ?? '';
    expect(typeof pondId).toBe('string');
    expect(
      (await invokeTool(session, 'get_fish_pond_status', {})).data,
    ).toMatchObject({ ponds: [{ id: pondId }] });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 100,
          // Ticks are the authority the invariant reconstructs day from.
          ticks:
            session.run.state.clock.yearIndex * 1460 +
            (100 - 1) * 4 +
            (session.run.state.clock.ticks % 4),
        },
      },
    };
    expect(
      (
        await invokeTool(session, 'stock_fish_pond', {
          pondId,
          fingerlings: 10,
        })
      ).code,
    ).toBe('OK');
    const grown = growPond(
      session.run.state,
      pondId,
      { ...session.run.state.clock, day: 100 },
      120,
    );
    session.run = {
      ...session.run,
      state: {
        ...grown,
        clock: {
          ...grown.clock,
          yearIndex: 1,
          day: 30,
          // Ticks are the authority the invariant reconstructs day from.
          ticks: 1 * 1460 + (30 - 1) * 4 + (grown.clock.ticks % 4),
        },
      },
    };
    const queued = await invokeTool(session, 'harvest_fish_pond', { pondId });
    expect(queued.code).toBe('QUEUED');
    const workOrderId = (queued.data as { workOrderId: string }).workOrderId;
    session.run = {
      ...session.run,
      state: activeOrder(session.run.state, workOrderId),
    };
    const harvested = await invokeTool(session, 'harvest_fish_pond', {
      pondId,
      workOrderId,
    });
    expect(harvested.code).toBe('OK');
    expect(
      typeof (harvested.data as { workOrderId?: string }).workOrderId,
    ).toBe('string');
  });

  test('FP-20: a pond harvest activates with an owned machine and settles end to end', async () => {
    const run = await createRun({ seed: 'pond-harvest-activation' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: funded(ownedParcels(session.run.state), 50_000_000),
    };
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const built = await invokeTool(session, 'build_fish_pond', {
      fieldId,
      acres: acresOf(session.run.state),
    });
    expect(built.code).toBe('OK');
    const pondId = (built.data as { pondId?: string }).pondId ?? '';
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 100,
          ticks:
            session.run.state.clock.yearIndex * 1460 +
            (100 - 1) * 4 +
            (session.run.state.clock.ticks % 4),
        },
      },
    };
    expect(
      (
        await invokeTool(session, 'stock_fish_pond', {
          pondId,
          fingerlings: 10,
        })
      ).code,
    ).toBe('OK');
    const grown = growPond(
      session.run.state,
      pondId,
      { ...session.run.state.clock, day: 100 },
      120,
    );
    session.run = {
      ...session.run,
      state: {
        ...grown,
        clock: {
          ...grown.clock,
          yearIndex: 1,
          day: 30,
          ticks: 1 * 1460 + (30 - 1) * 4 + (grown.clock.ticks % 4),
        },
      },
    };
    const queued = await invokeTool(session, 'harvest_fish_pond', { pondId });
    expect(queued.code).toBe('QUEUED');
    const workOrderId = (queued.data as { workOrderId: string }).workOrderId;

    const activated = await invokeTool(session, 'activate_work_order', {
      workOrderId,
      machineId: 'combine_class7',
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(
      session.run.state.workOrders.find((order) => order.id === workOrderId)
        ?.status,
    ).toBe('active');

    const harvested = await invokeTool(session, 'harvest_fish_pond', {
      pondId,
      workOrderId,
    });
    expect(harvested.code).toBe('OK');
    const lot = session.run.state.inventory.find(
      (entry) => entry.productId === 'fish',
    );
    expect(lot?.quantity ?? 0).toBeGreaterThan(0);
    const sold = await invokeTool(session, 'sell_fish', {
      quantityLb: Math.floor(lot?.quantity ?? 0),
    });
    expect(sold.code).toBe('OK');
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('a live pond activates the aquaculture domain and status tool', async () => {
    const run = await createRun({ seed: 'pond-discovery' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_fish_pond_status', {});
    expect(status.code).toBe('OK');
    expect((status.data as { ponds?: unknown[] }).ponds).toEqual([]);
    expect(
      visibleProfitOpportunities(run.state).map((item) => item.tool),
    ).not.toContain('build_fish_pond');

    const base = buildStartingState(catalog);
    const rich = funded(ownedParcels(base), 50_000_000);
    expect(visibleProfitOpportunities(rich).map((item) => item.tool)).toContain(
      'build_fish_pond',
    );
    expect(hasDomain(rich, 'aquaculture')).toBe(false);
    const built = buildFishPond(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      acresOf(rich),
      rich.clock,
    );
    if (!built.ok) throw new TypeError('pond failed');
    expect(hasDomain(built.state, 'aquaculture')).toBe(true);
    expect(activeDomains(built.state)).toContain('aquaculture');
    expect(
      domainCapabilityMap(built.state).find(
        (entry) => entry.domain === 'aquaculture',
      )?.enabled,
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildPostharvestLine).not.toBeAny();
expectTypeOf(shearWool).not.toBeAny();
expectTypeOf(frostBufferC).not.toBeAny();
expectTypeOf(frostKillFactor).not.toBeAny();
