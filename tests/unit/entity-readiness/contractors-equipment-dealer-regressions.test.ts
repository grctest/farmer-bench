/** EQD-01..EQD-08 regression tests for the equipment-dealer report. */
import { describe, expect, test } from 'bun:test';
import {
  CREDIT_PRODUCT_TERM_DAYS,
  creditRateBps,
  DEFAULT_PRIME_PCT,
} from '../../../src/farmbench/engine/credit.ts';
import { dealerEquipmentRecommendation } from '../../../src/farmbench/engine/equipment-advice.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createActiveSubscription } from '../../../src/farmbench/engine/info-subscriptions.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  dayOrdinal,
  dealerRepairQuoteCents,
  equipmentLeadTimeDays,
} from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  equipmentDealerPurchaseQuote,
  equipmentDealerQuote,
} from '../../../src/farmbench/engine/quote.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { recordedPurchaseBasisCents } from '../../../src/farmbench/engine/tax.ts';
import { infoAdviceToolEntries } from '../../../src/farmbench/tools/registry/info-advice.ts';
import { machineryToolEntries } from '../../../src/farmbench/tools/registry/machinery.ts';
import { repairToolEntries } from '../../../src/farmbench/tools/registry/machinery-repair.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationContext,
} from '../../../src/farmbench/tools/registry-types.ts';

type Result = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

type Handler = (
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
) => Result;

function tool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): Handler {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke as Handler;
}

function dataOf(result: Result): Record<string, unknown> {
  return result.data !== null && typeof result.data === 'object'
    ? (result.data as Record<string, unknown>)
    : {};
}

async function setup(seed: string) {
  const created = await createRun({ seed });
  const run = {
    ...created,
    state: {
      ...created.state,
      labour: {
        workers: [
          ...(created.state.labour?.workers ?? []),
          {
            id: 'W-equipment-trained',
            role: 'field',
            skill: 0.9,
            hourlyWageCents: 2_000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
            certifications: ['equipment_training'],
          },
        ],
        wagesPayableCents: created.state.labour?.wagesPayableCents ?? 0,
      },
    },
  };
  return { run, context: { catalog: run.catalog, seed: run.seed } };
}

const buy = (state: FarmState, args: unknown, context: ToolInvocationContext) =>
  tool(machineryToolEntries, 'buy_machine')(state, args, context);
const sell = (
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext,
) => tool(machineryToolEntries, 'sell_machine')(state, args, context);
const cancel = (
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext,
) => tool(machineryToolEntries, 'cancel_machine_order')(state, args, context);
const status = (
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext,
) => tool(machineryToolEntries, 'get_machinery_status')(state, args, context);
const advice = (
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext,
) => tool(infoAdviceToolEntries, 'get_advice')(state, args, context);
const repair = (
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext,
) => tool(repairToolEntries, 'repair_machine')(state, args, context);

describe('EQD-01 dealer purchase quote is the charge authority', () => {
  test('positive: buy_machine quote names the purchased equipment and matches the posted price', async () => {
    const { run, context } = await setup('eqd01-quote-authority');
    const result = buy(
      run.state,
      {
        equipmentId: 'stone_picker',
        options: ['guidance_rtk_kit'],
        priceCents: 1,
        newPriceCents: 1,
      },
      context,
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    const quote = data['dealerQuote'] as Record<string, unknown>;
    expect(quote['equipmentId']).toBe('stone_picker');
    expect(quote['newOrUsed']).toBe('new');
    expect(quote['totalPriceCents']).toBe(data['purchasePriceCents']);
    expect(quote['totalPriceCents']).toBe(1_500_000 + 120_000);
    expect(quote['ignoredArgs']).toEqual(
      expect.arrayContaining(['priceCents', 'newPriceCents']),
    );
    expect(
      accountBalanceCents(result.state.ledger, 'equipment') -
        accountBalanceCents(run.state.ledger, 'equipment'),
    ).toBe(1_620_000);
    expect(dataOf(result)['dealerMarketContext']).toBeDefined();
  });

  test('negative: a forged price cannot change the posted debit', async () => {
    const { run, context } = await setup('eqd01-forged-price');
    const plain = buy(run.state, { equipmentId: 'stone_picker' }, context);
    const forged = buy(
      run.state,
      { equipmentId: 'stone_picker', purchasePriceCents: 1, price: 1 },
      context,
    );
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['purchasePriceCents']).toBe(
      dataOf(plain)['purchasePriceCents'],
    );
    expect(
      accountBalanceCents(forged.state.ledger, 'equipment') -
        accountBalanceCents(run.state.ledger, 'equipment'),
    ).toBe(1_500_000);
  });

  test('positive: repair_machine publishes the same dealer repair quote it charges', async () => {
    const { run, context } = await setup('eqd01-repair-quote');
    const opening = run.state.machinery.machines[0];
    if (opening === undefined) throw new Error('missing opening machine');
    const damaged: FarmState = {
      ...run.state,
      machinery: {
        machines: run.state.machinery.machines.map((machine) =>
          machine.machineId === opening.machineId
            ? { ...machine, condition: 70 }
            : machine,
        ),
      },
    };
    const result = repair(
      damaged,
      { machineId: opening.machineId, conditionGain: 10, vendor: 'dealer' },
      context,
    );
    expect(result.code).toBe('OK');
    const quote = dataOf(result)['dealerQuote'] as Record<string, unknown>;
    const expected = dealerRepairQuoteCents(
      { ...opening, condition: 70 },
      10,
      false,
    );
    expect(quote['repairQuoteCents']).toBe(expected);
    const repairQuote = dataOf(result)['repairQuote'] as Record<
      string,
      unknown
    >;
    expect(repairQuote['labourCents']).toBe(expected);
  });
});

describe('EQD-02 recommendation precision and farm needs', () => {
  test('positive: a subscription raises confidence and picks an unowned machine', async () => {
    const { run, context } = await setup('eqd02-precision');
    const baseline = advice(
      run.state,
      { source: 'equipment_dealer', topic: 'equipment' },
      context,
    );
    const baseRec = dataOf(baseline)['recommendation'] as Record<
      string,
      unknown
    >;
    const owned = new Set(
      run.state.machinery.machines.map((machine) => machine.equipmentId),
    );
    expect(owned.has(String(baseRec['equipmentId']))).toBe(false);
    expect(
      (baseRec['matchedCapabilities'] as string[] | undefined)?.length ?? 0,
    ).toBeGreaterThan(0);

    const subscribedState: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        infoNetwork: {
          ...(run.state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          subscriptionRecords: [
            createActiveSubscription({
              subscriptionId: 'advisory_desk',
              startedAt: { yearIndex: 0, day: 1 },
            }),
          ],
        },
      },
    };
    const subscribed = advice(
      subscribedState,
      { source: 'equipment_dealer', topic: 'equipment' },
      context,
    );
    expect(subscribed.code).toBe('OK');
    const subRec = dataOf(subscribed)['recommendation'] as Record<
      string,
      unknown
    >;
    expect(Number(subRec['confidence'])).toBeGreaterThanOrEqual(
      Number(baseRec['confidence']),
    );
  });

  test('negative: an incompatible capability is never recommended', () => {
    const machines = [
      {
        id: 'only_harvest',
        purchase_price_cents: 1_000_000,
        used_price_cents: 500_000,
        capabilities: ['harvest'],
      },
      {
        id: 'only_plant',
        purchase_price_cents: 10,
        used_price_cents: 5,
        capabilities: ['plant'],
      },
    ];
    const picked = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.2,
      precision: 0.2,
      machines,
      farmNeeds: { neededCapabilities: ['harvest'] },
    });
    expect(picked?.equipmentId).toBe('only_harvest');
    expect(picked?.matchedCapabilities).toEqual(['harvest']);
  });
});

describe('EQD-04 quote financing refuses D-rated farms', () => {
  test('positive: B-rated quote matches the shared dealer_financing terms', async () => {
    const { run, context } = await setup('eqd04-b');
    const quote = equipmentDealerPurchaseQuote(run.state, run.catalog, {
      equipmentId: 'stone_picker',
    });
    expect(quote.financing?.rateBps).toBe(
      creditRateBps('dealer_financing', 'B', DEFAULT_PRIME_PCT),
    );
    expect(quote.financing?.termDays).toBe(
      CREDIT_PRODUCT_TERM_DAYS.dealer_financing,
    );
    expect(context.catalog).toBeDefined();
  });

  test('negative: a D-rated farm quote has no financing and a specific refusal', async () => {
    const { run } = await setup('eqd04-d');
    const rated: FarmState = {
      ...run.state,
      programsState: {
        applications: ['credit_rating:D'],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const quote = equipmentDealerPurchaseQuote(rated, run.catalog, {
      equipmentId: 'stone_picker',
    });
    expect(quote.financing).toBeNull();
    expect(
      (quote.financingRefusal as Record<string, unknown> | undefined)?.['code'],
    ).toBe('NO_NEW_CREDIT');
    const context = equipmentDealerQuote(rated, run.catalog);
    expect(context.financing).toBeNull();
    expect(
      (context.financingRefusal as Record<string, unknown> | undefined)?.[
        'code'
      ],
    ).toBe('NO_NEW_CREDIT');
  });
});

describe('EQD-05 cancellation and sale clear the tax basis', () => {
  test('positive: cancel removes the tax-basis marker and restores recorded basis', async () => {
    const { run, context } = await setup('eqd05-cancel-basis');
    const before = recordedPurchaseBasisCents(run.state);
    const bought = buy(
      run.state,
      { equipmentId: 'stone_picker', machineId: 'M-EQD05' },
      context,
    );
    expect(bought.code).toBe('OK');
    const id = String(dataOf(bought)['machineId']);
    expect(recordedPurchaseBasisCents(bought.state)).toBeGreaterThan(before);
    const cancelled = cancel(bought.state, { machineId: id }, context);
    expect(cancelled.code).toBe('OK');
    expect(recordedPurchaseBasisCents(cancelled.state)).toBe(before);
    expect(
      Object.keys(cancelled.state.programsState?.funds ?? {}).some((key) =>
        key.startsWith('tax_basis:'),
      ),
    ).toBe(false);
  });

  test('negative: selling one machine keeps another machine basis intact', async () => {
    const { run, context } = await setup('eqd05-sell-keeps-basis');
    const first = buy(
      run.state,
      { equipmentId: 'stone_picker', machineId: 'M-EQD05A' },
      context,
    );
    const second = buy(
      first.state,
      { equipmentId: 'subsoiler', machineId: 'M-EQD05B' },
      context,
    );
    expect(second.code).toBe('OK');
    const firstId = String(dataOf(first)['machineId']);
    const secondId = String(dataOf(second)['machineId']);
    const sold = sell(second.state, { machineId: firstId }, context);
    expect(sold.code).toBe('OK');
    const funds = sold.state.programsState?.funds ?? {};
    expect(Object.hasOwn(funds, `tax_basis:${firstId}`)).toBe(false);
    expect(Object.hasOwn(funds, `tax_basis:${secondId}`)).toBe(true);
  });
});

describe('EQD-06 recommendation read-back and observation projection', () => {
  test('positive: observation projects the recommendation and an active read id reads back free', async () => {
    const { run, context } = await setup('eqd06-readback');
    const read = advice(
      run.state,
      { source: 'equipment_dealer', topic: 'equipment' },
      context,
    );
    expect(read.code).toBe('OK');
    const readId = String(dataOf(read)['adviceReadId']);
    const observation = buildObservation(read.state);
    const reads = (observation.info as Record<string, unknown>)[
      'adviceReads'
    ] as Record<string, unknown>[];
    const projected = reads.find((entry) => entry['id'] === readId);
    expect(projected?.['recommendation']).toEqual(
      dataOf(read)['recommendation'],
    );
    const hoursBefore =
      read.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const replay = advice(read.state, { adviceReadId: readId }, context);
    expect(replay.code).toBe('OK');
    expect(dataOf(replay)['recommendation']).toEqual(
      dataOf(read)['recommendation'],
    );
    expect(dataOf(replay)['retainedRead']).toBe(true);
    expect(dataOf(replay)['costCents']).toBe(0);
    expect(replay.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0).toBe(
      hoursBefore,
    );
    expect(replay.state.ledger.postings.length).toBe(
      read.state.ledger.postings.length,
    );
  });

  test('negative: an unknown read id returns UNKNOWN_ID without charging', async () => {
    const { run, context } = await setup('eqd06-unknown-read');
    const result = advice(
      run.state,
      { adviceReadId: 'advice:missing' },
      context,
    );
    expect(result.code).toBe('UNKNOWN_ID');
    expect(result.state).toBe(run.state);
  });
});

describe('EQD-07 per-row lead-time map', () => {
  test('positive: status leadTimeDays equals the catalog row and a 42-day order arrives on the exact ordinal', async () => {
    const { run, context } = await setup('eqd07-lead-map');
    const result = status(run.state, {}, context);
    const catalog = dataOf(result)['equipmentCatalog'] as {
      readonly equipmentId: string;
      readonly leadTimeDays: number;
    }[];
    const byId = new Map(
      catalog.map((row) => [row.equipmentId, row.leadTimeDays]),
    );
    for (const row of run.catalog.equipment.machines) {
      expect(byId.get(row.id)).toBe(row.lead_time_days);
    }
    const ordered = buy(
      run.state,
      { equipmentId: 'beet_defoliator_lifter', machineId: 'M-EQD07' },
      context,
    );
    expect(ordered.code).toBe('OK');
    const id = String(dataOf(ordered)['machineId']);
    const machine = ordered.state.machinery.machines.find(
      (candidate) => candidate.machineId === id,
    );
    if (machine === undefined) throw new Error('missing ordered machine');
    expect(machine.leadTimeDays).toBe(42);
    expect(machine.availableDay).toBe(dayOrdinal(0, 1) + 42);
  });

  test('negative: an unknown tier falls back to the documented 0-day default', () => {
    expect(equipmentLeadTimeDays({ tier: 'T9' })).toBe(0);
  });
});

describe('EQD-08 used NAV mark is disclosed and anti-flip holds', () => {
  test('positive: quote and status publish the same immediate NAV mark the purchase books', async () => {
    const { run, context } = await setup('eqd08-nav-mark');
    const bought = buy(
      run.state,
      { equipmentId: 'stone_picker', used: true, machineId: 'M-EQD08' },
      context,
    );
    expect(bought.code).toBe('OK');
    const quote = dataOf(bought)['dealerQuote'] as Record<string, unknown>;
    const mark = quote['usedNavMark'] as Record<string, unknown>;
    const id = String(dataOf(bought)['machineId']);
    const machine = bought.state.machinery.machines.find(
      (candidate) => candidate.machineId === id,
    );
    if (machine === undefined) throw new Error('missing used machine');
    expect(mark['immediateResaleValueCents']).toBe(machine.resaleValueCents);
    expect(Number(mark['dayOneNavChangeCents'])).toBeLessThan(0);
    const statusResult = status(bought.state, {}, context);
    const row = (
      dataOf(statusResult)['equipmentCatalog'] as {
        readonly equipmentId: string;
        readonly usedNavMark?: Record<string, unknown>;
      }[]
    ).find((entry) => entry.equipmentId === 'stone_picker');
    expect(row?.usedNavMark?.['immediateResaleValueCents']).toBe(
      mark['immediateResaleValueCents'],
    );
  });

  test('negative: a buy-then-immediate-sell cycle never recovers the paid price', async () => {
    const { run, context } = await setup('eqd08-antiflip');
    const bought = buy(
      run.state,
      { equipmentId: 'stone_picker', used: true, machineId: 'M-EQD08F' },
      context,
    );
    expect(bought.code).toBe('OK');
    const id = String(dataOf(bought)['machineId']);
    const sold = sell(bought.state, { machineId: id }, context);
    expect(sold.code).toBe('OK');
    const paid = Number(dataOf(bought)['purchasePriceCents']);
    const proceeds = Number(dataOf(sold)['proceedsCents']);
    expect(proceeds).toBeLessThan(paid);
  });
});
