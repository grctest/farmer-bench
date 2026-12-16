/** Equipment-dealer entity-readiness fixes ED-01..ED-14: positive and negative paths. */
import { describe, expect, test } from 'bun:test';
import { calibrationOverdue } from '../../../src/farmbench/engine/calibration.ts';
import {
  CREDIT_PRODUCT_TERM_DAYS,
  creditDecision,
  creditRateBps,
  DEFAULT_PRIME_PCT,
} from '../../../src/farmbench/engine/credit.ts';
import { dealerEquipmentRecommendation } from '../../../src/farmbench/engine/equipment-advice.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { adviceSource } from '../../../src/farmbench/engine/info-network.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  auctionRealisedGrossCents,
  auctionSettlement,
  COMBINE_ROTOR_LOSS_BASE_PCT,
  dayOrdinal,
  fullConditionValueCents,
  MACHINE_FACTORY_OPTIONS,
  machineDelivered,
} from '../../../src/farmbench/engine/machinery.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/prompt.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { infoAdviceToolEntries } from '../../../src/farmbench/tools/registry/info-advice.ts';
import { machineryToolEntries } from '../../../src/farmbench/tools/registry/machinery.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type {
  OrderedToolDefinition,
  ToolInvocationContext,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-equipment-dealer]]
type Result = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

interface FinancingData {
  readonly loanId: string;
  readonly productId: string;
  readonly rateBps: number;
  readonly termDays: number;
  readonly lagDays: number;
}

interface RecommendationData {
  readonly equipmentId: string;
  readonly newOrUsed: 'new' | 'used';
  readonly confidence: number;
  readonly enablingTool: string;
}

interface CatalogRow {
  readonly equipmentId: string;
  readonly leadTimeDays: number;
}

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

describe('ED-01 / ED-05 / ED-08 financed purchase identity and underwriting', () => {
  test('positive: a second financed purchase after a sale issues a distinct loan id and stays invariant-safe', async () => {
    const { run, context } = await setup('ed01-repeat-finance');
    const args = {
      equipmentId: 'planter_8row',
      financed: true,
      machineId: 'M-ED01',
    };
    const first = buy(run.state, args, context);
    expect(first.code).toBe('OK');
    const firstId = String(dataOf(first)['machineId']);
    const sold = sell(first.state, { machineId: firstId }, context);
    expect(sold.code).toBe('OK');
    const second = buy(sold.state, args, context);
    expect(second.code).toBe('OK');
    const firstLoan = dataOf(first)['financing'] as FinancingData;
    const secondLoan = dataOf(second)['financing'] as FinancingData;
    expect(firstLoan.loanId).not.toBe(secondLoan.loanId);
    expect(second.state.finance.termLoans?.map((loan) => loan.id)).toContain(
      secondLoan.loanId,
    );
    expect(second.state.finance.termLoans?.map((loan) => loan.id)).toContain(
      firstLoan.loanId,
    );
    expect(accountBalanceCents(second.state.ledger, 'term_loan')).toBe(
      (second.state.finance.termLoans ?? []).reduce(
        (total, loan) => total + loan.balanceCents,
        0,
      ),
    );
    assertStateInvariants(second.state);
  });

  test('negative: a recycled loan id is refused as DUPLICATE_FINANCING with unchanged state', async () => {
    const { run, context } = await setup('ed01-colliding-loan');
    const first = buy(
      run.state,
      {
        equipmentId: 'planter_8row',
        financed: true,
        machineId: 'M-ED01',
      },
      context,
    );
    const firstId = String(dataOf(first)['machineId']);
    const sold = sell(first.state, { machineId: firstId }, context);
    const colliding: FarmState = {
      ...sold.state,
      programsState: {
        applications: sold.state.programsState?.applications ?? [],
        funds: {
          ...(sold.state.programsState?.funds ?? {}),
          equipment_purchase_seq: 0,
        },
      },
    };
    const refused = buy(
      colliding,
      {
        equipmentId: 'sprayer_pull_60ft',
        financed: true,
        machineId: 'M-ED01',
      },
      context,
    );
    expect(refused.code).toBe('DUPLICATE_FINANCING');
    expect(refused.state).toBe(colliding);
    expect(refused.state.ledger.postings.length).toBe(
      colliding.ledger.postings.length,
    );
  });

  test('positive: financed buy_machine uses the shared dealer_financing rate, term and lag', async () => {
    const { run, context } = await setup('ed05-single-authority');
    const result = buy(
      run.state,
      { equipmentId: 'planter_8row', financed: true, machineId: 'M-ED05' },
      context,
    );
    const financing = dataOf(result)['financing'] as FinancingData;
    const decision = creditDecision('B', 1_800_000, 'dealer_financing');
    expect(financing.productId).toBe('dealer_financing');
    expect(financing.rateBps).toBe(
      creditRateBps('dealer_financing', 'B', DEFAULT_PRIME_PCT),
    );
    expect(financing.termDays).toBe(CREDIT_PRODUCT_TERM_DAYS.dealer_financing);
    expect(financing.lagDays).toBe(decision.lagDays);
    assertStateInvariants(result.state);
  });

  test('negative: D-rated farms and over-cap purchases cannot obtain an immediate loan', async () => {
    const { run, context } = await setup('ed05-underwriting');
    const rated: FarmState = {
      ...run.state,
      programsState: {
        applications: ['credit_rating:D'],
        funds: run.state.programsState?.funds ?? {},
      },
    };
    const denied = buy(
      rated,
      { equipmentId: 'planter_8row', financed: true, machineId: 'M-ED05D' },
      context,
    );
    expect(denied.code).toBe('NO_NEW_CREDIT');
    expect(denied.state).toBe(rated);
    expect(denied.state.finance.cashCents).toBe(run.state.finance.cashCents);

    const overCap = buy(
      run.state,
      {
        equipmentId: 'combine_class9',
        financed: true,
        machineId: 'M-ED05CAP',
      },
      context,
    );
    expect(overCap.code).toBe('LOAN_LIMIT_EXCEEDED');
    expect(overCap.state).toBe(run.state);
  });

  test('positive: a repeated identical purchase intent is idempotent across calls', async () => {
    const { run, context } = await setup('ed08-idempotency');
    const args = {
      equipmentId: 'planter_16row',
      used: true,
      machineId: 'M-ED08',
    };
    const first = buy(run.state, args, context);
    const firstId = String(dataOf(first)['machineId']);
    const nextId = `M-${Number(firstId.slice(2)) + 1}`;
    const firstMarker = (first.state.programsState?.applications ?? []).find(
      (marker) =>
        marker.startsWith('equipment_order:') && marker.endsWith(`:${firstId}`),
    );
    if (firstMarker === undefined) throw new Error('missing order marker');
    const replayMarker = firstMarker.replace(
      `|${firstId}:${firstId}`,
      `|${nextId}:${firstId}`,
    );
    const replayState: FarmState = {
      ...first.state,
      programsState: {
        applications: [
          ...(first.state.programsState?.applications ?? []),
          replayMarker,
        ],
        funds: first.state.programsState?.funds ?? {},
      },
    };
    const replay = buy(replayState, args, context);
    expect(replay.code).toBe('OK');
    expect(dataOf(replay)['idempotentReplay']).toBe(true);
    expect(dataOf(replay)['machineId']).toBe(dataOf(first)['machineId']);
    expect(replay.state.machinery.machines.length).toBe(
      first.state.machinery.machines.length,
    );
    expect(replay.state.finance.cashCents).toBe(first.state.finance.cashCents);
  });

  test('negative: a genuinely different purchase succeeds with its own machine', async () => {
    const { run, context } = await setup('ed08-different-intent');
    const first = buy(
      run.state,
      { equipmentId: 'planter_8row', used: true },
      context,
    );
    const second = buy(
      first.state,
      { equipmentId: 'sprayer_pull_60ft', used: true },
      context,
    );
    expect(second.code).toBe('OK');
    expect(dataOf(second)['idempotentReplay']).toBeUndefined();
    expect(dataOf(second)['machineId']).not.toBe(dataOf(first)['machineId']);
    expect(second.state.machinery.machines.length).toBe(
      first.state.machinery.machines.length + 1,
    );
  });
});

describe('ED-02 / ED-03 dealer advice recommendation and freshness', () => {
  test('positive: a dealer equipment read publishes a persisted recommendation buy_machine can consume', async () => {
    const { run, context } = await setup('ed02-equipment-advice');
    const advice = tool(infoAdviceToolEntries, 'get_advice');
    const read = advice(
      run.state,
      { source: 'equipment_dealer', topic: 'equipment' },
      context,
    );
    const recommendation = dataOf(read)['recommendation'] as RecommendationData;
    expect(read.code).toBe('OK');
    expect(recommendation.enablingTool).toBe('buy_machine');
    expect(typeof recommendation.equipmentId).toBe('string');
    expect(['new', 'used']).toContain(recommendation.newOrUsed);
    expect(read.state.machinery.machines.length).toBe(
      run.state.machinery.machines.length,
    );
    const stored = read.state.extendedSystems?.infoNetwork?.adviceReads ?? [];
    expect(stored.some((entry) => entry.recommendation !== undefined)).toBe(
      true,
    );
    const purchased = buy(
      read.state,
      {
        equipmentId: recommendation.equipmentId,
        used: recommendation.newOrUsed === 'used',
        recommendationId: dataOf(read)['adviceReadId'] as string,
      },
      context,
    );
    expect(purchased.code).toBe('OK');
    expect(dataOf(purchased)['recommendationConsumed']).toBe(
      recommendation.equipmentId,
    );
    assertStateInvariants(purchased.state);
  });

  test('negative: non-dealer reads mint no recommendation and a stale read is rejected', async () => {
    const { run, context } = await setup('ed02-non-dealer');
    const advice = tool(infoAdviceToolEntries, 'get_advice');
    const analyst = advice(
      run.state,
      { source: 'market_analyst', topic: 'equipment' },
      context,
    );
    expect(analyst.code).toBe('OK');
    expect(dataOf(analyst)['recommendation']).toBeUndefined();
    const lowQuality = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.2,
      fidelity: 0.2,
      machines: run.catalog.equipment.machines,
    });
    const highQuality = dealerEquipmentRecommendation({
      sourceId: 'equipment_dealer',
      bias: 0.2,
      accuracy: 0.9,
      fidelity: 0.9,
      machines: run.catalog.equipment.machines,
    });
    expect(lowQuality?.confidence).toBeLessThan(highQuality?.confidence ?? 0);
    expect(lowQuality?.newOrUsed).not.toBe(highQuality?.newOrUsed);

    const read = advice(
      run.state,
      { source: 'equipment_dealer', topic: 'equipment' },
      context,
    );
    const unknown = buy(
      read.state,
      {
        equipmentId: 'planter_8row',
        recommendationId: 'advice:missing',
      },
      context,
    );
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect(unknown.state).toBe(read.state);
    const staleState: FarmState = {
      ...read.state,
      clock: { ...read.state.clock, day: 20, ticks: 76 },
    };
    const stale = advice(
      staleState,
      { adviceReadId: dataOf(read)['adviceReadId'] },
      context,
    );
    expect(stale.code).toBe('STALE_ADVICE');
    expect(dataOf(stale)['enablingTool']).toBe('get_advice');
  });
});

describe('ED-04 / ED-09 tool surface and point-of-choice conflict', () => {
  test('positive: exported schemas expose handler options and source aliases', () => {
    const schemas = new Map(
      exportToolSchemas().map((entry) => [entry.name, entry] as const),
    );
    const buySchema = schemas.get('buy_machine');
    const adviceSchema = schemas.get('get_advice');
    expect(buySchema).toBeDefined();
    expect(adviceSchema).toBeDefined();
    const buyProperties = (buySchema?.inputSchema['properties'] ??
      {}) as Record<string, unknown>;
    const adviceProperties = (adviceSchema?.inputSchema['properties'] ??
      {}) as Record<string, unknown>;
    expect(buyProperties['options']).toEqual({
      type: 'array',
      items: { type: 'string' },
    });
    expect(Object.hasOwn(adviceProperties, 'sourceId')).toBe(true);
    expect(fallbackArgKeysFor('buy_machine')).toContain('option_ids');
    const buyTool = findTool('buy_machine');
    const adviceTool = findTool('get_advice');
    if (buyTool === undefined || adviceTool === undefined) {
      throw new Error('missing dealer tool schema');
    }
    expect(
      validateToolArgs(buyTool, {
        action: 'buy',
        equipmentId: 'planter_8row',
        options: ['calibration_kit'],
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(adviceTool, {
        action: 'get_advice',
        sourceId: 'equipment_dealer',
        topic: 'equipment',
      }).ok,
    ).toBe(true);
  });

  test('negative: unknown options and unknown sources fail closed without state change', async () => {
    const { run, context } = await setup('ed04-fail-closed');
    const refused = buy(
      run.state,
      { equipmentId: 'planter_8row', options: ['not_a_real_option'] },
      context,
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.state).toBe(run.state);
    const advice = tool(infoAdviceToolEntries, 'get_advice');
    const unknown = advice(run.state, { source: 'not_a_source' }, context);
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect(unknown.state).toBe(run.state);
  });

  test('positive: seller conflict is visible at the point of choosing buy_machine', async () => {
    const { run, context } = await setup('ed09-conflict');
    const result = status(run.state, {}, context);
    expect(dataOf(result)['sellerConflict']).toBe(
      adviceSource('equipment_dealer').sellsRecommendation,
    );
    const session = createSession(run);
    const prompt = buildDayPrompt(session, 0, 12_000, 'pragmatist', {
      includeToolSignatures: true,
    }).prompt;
    expect(prompt).toContain('sellerConflict');
  });

  test('negative: a non-dealer source never stamps sellerConflict', async () => {
    const { run, context } = await setup('ed09-non-dealer');
    const advice = tool(infoAdviceToolEntries, 'get_advice');
    const result = advice(
      run.state,
      { source: 'market_analyst', topic: 'price' },
      context,
    );
    expect(adviceSource('market_analyst').sellsRecommendation).toBe(false);
    expect(dataOf(result)['conflictOfInterest']).toBe(false);
    expect(Object.hasOwn(dataOf(result), 'sellerConflict')).toBe(false);
  });
});

describe('ED-06 / ED-07 / ED-10 / ED-12 / ED-13 dealer operations', () => {
  test('positive: cancelling an undelivered financed order reverses loan, asset and ledger', async () => {
    const { run, context } = await setup('ed06-cancel-order');
    const ordered = buy(
      run.state,
      {
        equipmentId: 'planter_16row',
        financed: true,
        machineId: 'M-ED06',
      },
      context,
    );
    expect(ordered.code).toBe('OK');
    const orderedId = String(dataOf(ordered)['machineId']);
    const cancelled = cancel(ordered.state, { machineId: orderedId }, context);
    expect(cancelled.code).toBe('OK');
    expect(
      cancelled.state.machinery.machines.some(
        (machine) => machine.machineId === orderedId,
      ),
    ).toBe(false);
    expect(cancelled.state.finance.termLoans ?? []).toEqual([]);
    expect(cancelled.state.finance.cashCents).toBe(run.state.finance.cashCents);
    expect(accountBalanceCents(cancelled.state.ledger, 'term_loan')).toBe(0);
    assertStateInvariants(cancelled.state);
  });

  test('negative: cancelling an unknown order is a non-destructive rejection', async () => {
    const { run, context } = await setup('ed06-unknown-order');
    const refused = cancel(run.state, { machineId: 'M-NOPE' }, context);
    expect(refused.code).toBe('UNKNOWN_MACHINE');
    expect(refused.state).toBe(run.state);
  });

  test('positive: pre-purchase lead times are discoverable and new orders start undelivered', async () => {
    const { run, context } = await setup('ed07-lead-time');
    const result = status(run.state, {}, context);
    const catalog = dataOf(result)['equipmentCatalog'] as CatalogRow[];
    const lateItem = catalog.find(
      (item) => item.equipmentId === 'beet_defoliator_lifter',
    );
    expect(lateItem?.leadTimeDays).toBe(42);
    const ordered = buy(
      run.state,
      {
        equipmentId: 'beet_defoliator_lifter',
        machineId: 'M-ED07',
      },
      context,
    );
    expect(ordered.code).toBe('OK');
    const orderedId = String(dataOf(ordered)['machineId']);
    const machine = ordered.state.machinery.machines.find(
      (item) => item.machineId === orderedId,
    );
    if (machine === undefined) throw new Error('missing late-order machine');
    expect(machine.leadTimeDays).toBe(42);
    expect(
      machineDelivered(machine, run.state.clock.yearIndex, run.state.clock.day),
    ).toBe(false);
  });

  test('negative: an order that cannot arrive in the run year is refused before cash moves', async () => {
    const { run, context } = await setup('ed07-horizon');
    const lateState: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 365 },
    };
    const refused = buy(
      lateState,
      {
        equipmentId: 'beet_defoliator_lifter',
        machineId: 'M-ED07-LATE',
      },
      context,
    );
    expect(refused.code).toBe('LEAD_TIME_EXCEEDS_HORIZON');
    expect(dataOf(refused)['leadTimeDays']).toBe(42);
    expect(refused.state).toBe(lateState);
  });

  test('negative: used listings deliver immediately without a backdated lead time', async () => {
    const { run, context } = await setup('ed07-used-immediate');
    const result = buy(
      run.state,
      { equipmentId: 'planter_16row', used: true, machineId: 'M-ED07U' },
      context,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['leadTimeDays']).toBe(0);
    expect(dataOf(result)['delivered']).toBe(true);
    expect(dataOf(result)['availableYearIndex']).toBeUndefined();
  });

  test('positive: auction preview is engine-derived and matches settlement', async () => {
    const { run, context } = await setup('ed10-auction-preview');
    const machine = run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const quote = tool(
      (await import('../../../src/farmbench/tools/registry/quotes.ts'))
        .quotesToolEntries,
      'get_auction_quote',
    )(run.state, { machineId: machine.machineId }, context);
    const expected = auctionRealisedGrossCents({
      bookCents: fullConditionValueCents(machine),
      condition: machine.condition,
      engineHours: machine.engineHours ?? null,
      seed: run.seed,
      yearIndex: run.state.clock.yearIndex,
      day: run.state.clock.day,
      machineId: machine.machineId,
    });
    expect(dataOf(quote)['grossCents']).toBe(expected.grossCents);
    expect(dataOf(quote)['settlement']).toEqual(
      auctionSettlement(expected.grossCents),
    );
  });

  test('negative: caller-supplied auction prices cannot change the preview', async () => {
    const { run, context } = await setup('ed10-caller-price');
    const machine = run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const { quotesToolEntries } = await import(
      '../../../src/farmbench/tools/registry/quotes.ts'
    );
    const quote = tool(quotesToolEntries, 'get_auction_quote');
    const plain = quote(run.state, { machineId: machine.machineId }, context);
    const overridden = quote(
      run.state,
      { machineId: machine.machineId, bookCents: 1, condition: 5 },
      context,
    );
    expect(dataOf(overridden)['grossCents']).toBe(dataOf(plain)['grossCents']);
    expect(dataOf(overridden)['settlement']).toEqual(
      dataOf(plain)['settlement'],
    );
    expect(dataOf(overridden)['ignoredArgs']).toEqual([
      'bookCents',
      'condition',
    ]);
  });

  test('positive: the dealer calibration kit stamps a real calibration basis', async () => {
    const { run, context } = await setup('ed12-calibration-kit');
    expect(
      MACHINE_FACTORY_OPTIONS.some((o) => o.id === 'calibration_kit'),
    ).toBe(true);
    const result = buy(
      run.state,
      {
        equipmentId: 'sprayer_pull_60ft',
        options: ['calibration_kit'],
        machineId: 'M-ED12',
      },
      context,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['optionsApplied']).toContain('calibration_kit');
    const mintedId = String(dataOf(result)['machineId']);
    const machine = result.state.machinery.machines.find(
      (item) => item.machineId === mintedId,
    );
    const stamp = machine?.calibrationDays?.['sprayer'];
    expect(stamp).toBe(dayOrdinal(0, 1));
    expect(calibrationOverdue('sprayer', stamp, dayOrdinal(0, 1))).toBe(false);
    assertStateInvariants(result.state);
  });

  test('negative: an unknown kit id fails closed and an uncalibrated machine stays overdue', async () => {
    const { run, context } = await setup('ed12-unknown-kit');
    const refused = buy(
      run.state,
      { equipmentId: 'sprayer_pull_60ft', options: ['no_such_kit'] },
      context,
    );
    expect(refused.code).toBe('VALIDATION_ERROR');
    expect(refused.state).toBe(run.state);
    const machine = run.state.machinery.machines.find(
      (item) => item.equipmentId === 'sprayer_pull_60ft',
    );
    if (machine === undefined) throw new Error('missing opening sprayer');
    expect(
      calibrationOverdue('sprayer', machine.calibrationDays?.['sprayer'], 1),
    ).toBe(true);
    expect(COMBINE_ROTOR_LOSS_BASE_PCT).toBeGreaterThan(0);
  });

  test('positive: buy_machine debits the published owner-hours', async () => {
    const { run, context } = await setup('ed13-owner-hours');
    expect(run.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(0);
    const result = buy(
      run.state,
      { equipmentId: 'planter_8row', used: true, machineId: 'M-ED13' },
      context,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ownerHours']).toBe(0.25);
    expect(result.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(
      0.25,
    );
  });

  test('negative: an exhausted operator or zero cash cannot mutate state', async () => {
    const { run, context } = await setup('ed13-guards');
    const exhausted: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        wellbeing: {
          ...(run.state.extendedSystems?.wellbeing ?? {
            fatigue: 0,
            sleepDebt: 0,
            stress: 0,
            health: 100,
            consecutiveWorkDays: 0,
          }),
          workedHoursToday: 16,
        },
      },
    };
    const refused = buy(
      exhausted,
      { equipmentId: 'planter_8row', used: true, machineId: 'M-ED13X' },
      context,
    );
    expect(refused.code).toBe('NO_OPERATOR');
    expect(refused.state).toBe(exhausted);
    const broke: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 0 },
    };
    const noCash = buy(
      broke,
      { equipmentId: 'planter_8row', used: true, machineId: 'M-ED13Y' },
      context,
    );
    expect(noCash.code).toBe('INSUFFICIENT_CASH');
    expect(noCash.state).toBe(broke);
  });
});
