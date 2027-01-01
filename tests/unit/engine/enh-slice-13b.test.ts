/** Machinery slice round 2: calibration notices, auction listing integrity, sale echoes and quote labels. */

import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  AUCTION_MARKET_NOISE_PCT,
  auctionRealisedGrossCents,
  fullConditionValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-13b]]
const catalog = await loadCatalogBundle();

type Machine = FarmState['machinery']['machines'][number];
type CalibrationStamp = Machine['calibrationDays'];

/** Invokes a tool directly with the shared catalog and a stable seed. */
function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = 'slice13b',
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

/** Tool result payload as a plain record. */
function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

/** First machine of the opening fleet. */
function openingMachine(state: FarmState): Machine {
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('missing opening machine');
  return machine;
}

/**
 * Opening state with one completed till pass on a single staged machine.
 * `calibrated` stamps both kinds at the fixture clock day, so the overdue
 * predicate is false; otherwise the machine carries no calibration record.
 */
function tillOrderFixture(calibrated: boolean): {
  readonly state: FarmState;
  readonly clock: FarmState['clock'];
} {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  const machine = base.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new Error('starting farm is missing machinery fixtures');
  }
  const clock = { ...base.clock, day: 150, phase: 'morning' as const };
  const now = clock.yearIndex * 365 + clock.day;
  const calibrationDays: CalibrationStamp = calibrated
    ? { cultivator_depth: now, tyres: now }
    : undefined;
  const { calibrationDays: _existing, ...rest } = machine;
  const stagedMachine = {
    ...rest,
    ...(calibrationDays === undefined ? {} : { calibrationDays }),
  };
  const order = {
    ...createWorkOrder({
      id: 'WO-SLICE13B-CAL',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      plan: planOperation(
        { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
        { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
      ),
      createdTick: clock.ticks,
    }),
    status: 'complete' as const,
    machineId: stagedMachine.machineId,
    lastMachineId: stagedMachine.machineId,
    lastProgressTick: clock.ticks,
    lastProgressHours: 1,
  };
  return {
    state: {
      ...base,
      clock,
      machinery: { machines: [stagedMachine] },
      workOrders: [order],
    },
    clock,
  };
}

describe('calibration notices follow the fuel uplift for a never-calibrated till machine', () => {
  test('a till pass without a calibration record emits cultivator and tyre notices', () => {
    const { state, clock } = tillOrderFixture(false);
    const run = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: 'slice13b-calibration',
    });
    const codes = run.notices.map((notice) => notice.code);
    expect(codes).toContain('CULTIVATOR_DEPTH_UNCALIBRATED');
    expect(codes).toContain('TYRES_UNCALIBRATED');
  });

  test('fresh calibration stamps silence both notices', () => {
    const { state, clock } = tillOrderFixture(true);
    const run = createMachinerySystem().run(state, {
      completedClock: clock,
      seed: 'slice13b-calibration',
    });
    const codes = run.notices.map((notice) => notice.code);
    expect(codes).not.toContain('CULTIVATOR_DEPTH_UNCALIBRATED');
    expect(codes).not.toContain('TYRES_UNCALIBRATED');
  });
});

describe('machine auction listing integrity', () => {
  test('sell_machine echoes ignored price labels', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const forged = invoke('sell_machine', base, {
      machineId: machine.machineId,
      priceCents: 1,
    });
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['ignoredArgs']).toEqual(['priceCents']);
    const nextMachine = forged.state.machinery.machines[0];
    if (nextMachine === undefined)
      throw new Error('missing machine after sale');
    const plain = invoke('sell_machine', forged.state, {
      machineId: nextMachine.machineId,
    });
    expect(plain.code).toBe('OK');
    expect(dataOf(plain)['ignoredArgs']).toEqual([]);
  });

  test('a direct sale closes the open auction listing', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const listed = invoke('list_machine_auction', base, {
      machineId: machine.machineId,
    });
    expect(listed.code).toBe('OK');
    const listing = dataOf(listed)['listing'] as { readonly id: string };
    const sold = invoke('sell_machine', listed.state, {
      machineId: machine.machineId,
    });
    expect(sold.code).toBe('OK');
    const closed = (sold.state.machineAuctions ?? []).find(
      (entry) => entry.id === listing.id,
    );
    expect(closed?.status).toBe('withdrawn');
  });

  test('a failed listing blocks a duplicate listing until it is relisted', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const listed = invoke('list_machine_auction', base, {
      machineId: machine.machineId,
      reservePriceCents: 999_999_999,
    });
    const listing = dataOf(listed)['listing'] as { readonly id: string };
    const failed = invoke('settle_machine_auction', listed.state, {
      listingId: listing.id,
    });
    expect(failed.code).toBe('OK');
    expect(dataOf(failed)['sold']).toBe(false);
    const again = invoke('list_machine_auction', failed.state, {
      machineId: machine.machineId,
    });
    expect(again.code).toBe('ALREADY_LISTED');
  });

  test('relisting a ghost listing charges nothing and closes it', () => {
    const base = buildStartingState(catalog);
    const ghost = {
      id: 'MA-GHOST',
      machineId: 'M-GHOST',
      status: 'not_sold' as const,
      listedYearIndex: base.clock.yearIndex,
      listedDay: base.clock.day,
    };
    const state: FarmState = { ...base, machineAuctions: [ghost] };
    const cashBefore = state.finance.cashCents;
    const result = invoke('relist_machine_auction', state, {
      listingId: ghost.id,
    });
    expect(result.code).toBe('UNKNOWN_MACHINE');
    expect(result.state.finance.cashCents).toBe(cashBefore);
    expect(result.state.machineAuctions?.[0]?.status).toBe('withdrawn');
  });
});

describe('the reserve gates the gross hammer', () => {
  /** Auction realisation input exactly as the settle handler builds it. */
  function auctionInput(state: FarmState, machine: Machine, seed: string) {
    return {
      bookCents: fullConditionValueCents(machine),
      condition: machine.condition,
      engineHours: machine.engineHours,
      seed,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      machineId: machine.machineId,
      ...(machine.acquisitionYearIndex === undefined ||
      machine.acquisitionDay === undefined
        ? {}
        : {
            acquisitionYearIndex: machine.acquisitionYearIndex,
            acquisitionDay: machine.acquisitionDay,
          }),
    };
  }

  test('a reserve equal to the gross hammer sells and pays net less than gross', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const seed = 'slice13b-auction';
    const gross = auctionRealisedGrossCents(
      auctionInput(base, machine, seed),
    ).grossCents;
    const listed = invoke(
      'list_machine_auction',
      base,
      { machineId: machine.machineId, reservePriceCents: gross },
      seed,
    );
    expect(dataOf(listed)['reserveBasis']).toBe('gross');
    const listing = dataOf(listed)['listing'] as { readonly id: string };
    const settled = invoke(
      'settle_machine_auction',
      listed.state,
      { listingId: listing.id },
      seed,
    );
    expect(settled.code).toBe('OK');
    expect(dataOf(settled)['sold']).toBe(true);
    expect(dataOf(settled)['grossCents']).toBe(gross);
    expect(dataOf(settled)['proceedsCents']).toBeLessThan(gross);
  });

  test('a reserve one cent above the gross hammer fails', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const seed = 'slice13b-auction';
    const gross = auctionRealisedGrossCents(
      auctionInput(base, machine, seed),
    ).grossCents;
    const listed = invoke(
      'list_machine_auction',
      base,
      { machineId: machine.machineId, reservePriceCents: gross + 1 },
      seed,
    );
    const listing = dataOf(listed)['listing'] as { readonly id: string };
    const failed = invoke(
      'settle_machine_auction',
      listed.state,
      { listingId: listing.id },
      seed,
    );
    expect(failed.code).toBe('OK');
    expect(dataOf(failed)['sold']).toBe(false);
    expect(dataOf(failed)['reserveBasis']).toBe('gross');
  });

  test('the listing description documents the gross reserve basis', () => {
    const tool = findTool('list_machine_auction');
    if (tool === undefined) throw new Error('list_machine_auction is missing');
    expect(tool.description).toContain('gross hammer');
    expect(tool.description).not.toContain(
      'net of the 3% commission and transport',
    );
  });
});

describe('repair quote labels distinguish published from charged', () => {
  test('the repair result labels both quote bases', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const staged: FarmState = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? { ...candidate, condition: 60 }
            : candidate,
        ),
      },
    };
    const repaired = invoke('repair_machine', staged, {
      machineId: machine.machineId,
      conditionGain: 10,
    });
    expect(repaired.code).toBe('OK');
    const data = dataOf(repaired);
    expect(data['chargedQuoteBasis']).toBe('current_resale');
    expect(data['auditFullConditionQuoteBasis']).toBe('full_condition');
    expect(data['chargedQuoteCents']).toBe(data['costCents']);
    expect(data['quoteNote']).toContain('settlement authority');
  });
});

describe('F49-01 / F49-02 auction quote schema and NAV cap', () => {
  test('the provider schema admits machineId, speciesId and head', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_auction_quote',
    );
    expect(schema).toBeDefined();
    const properties =
      (schema?.inputSchema as { properties?: Record<string, unknown> })
        ?.properties ?? {};
    expect(properties).toHaveProperty('machine_id');
    expect(properties).toHaveProperty('speciesId');
    expect(properties).toHaveProperty('head');
    const tool = findTool('get_auction_quote');
    if (tool === undefined) throw new Error('get_auction_quote missing');
    expect(validateToolArgs(tool, { machineId: 'utility_tractor_75' }).ok).toBe(
      true,
    );
  });

  test('the auction quote is capped by the persisted NAV resale mark', () => {
    const base = buildStartingState(catalog);
    const machine = openingMachine(base);
    const quote = dataOf(
      invoke('get_auction_quote', base, { machineId: machine.machineId }),
    );
    const navMarkCents = Number(quote['navMarkCents']);
    const grossCents = Number(quote['grossCents']);
    expect(navMarkCents).toBe(machine.resaleValueCents);
    expect(grossCents).toBeLessThanOrEqual(
      Math.round(navMarkCents * (1 + AUCTION_MARKET_NOISE_PCT)),
    );
  });
});
