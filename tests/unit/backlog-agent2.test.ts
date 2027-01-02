/** Regression tests for the Agent 2 (business/livestock) backlog drain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { crpPaymentDay } from '../../src/farmbench/engine/calibrated-finance.ts';
import type { FinanceNightContext } from '../../src/farmbench/engine/finance/night-context.ts';
import { crpRentalNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { crpPaidForYear } from '../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { leasesToolEntries } from '../../src/farmbench/tools/registry/leases.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-backlog-agent2#Backlog agent2 regressions]]
const SEED = 'backlog-agent2';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const entry = leasesToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, { seed: SEED, catalog });
}

function nightContext(state: FarmState): FinanceNightContext {
  return { clock: state.clock, seed: SEED, inspectionProbability: 0 };
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function ownedCrpParcel(state: FarmState): FarmState {
  return {
    ...state,
    land: {
      parcels: [
        ...state.land.parcels,
        {
          parcelId: 'crp_ready_strip_35',
          acres: 35,
          soilClass: 'silt_loam',
          tenure: 'owned',
          annualRentCents: 0,
        } as FarmState['land']['parcels'][number],
      ],
    },
    programsState: {
      applications: ['acreage_report:0:cover_mix:35:5'],
      funds: {},
    },
  };
}

describe('CO-14 CRP year marker only stamps on a processed enrollment', () => {
  test('an empty October sweep leaves no paid marker', () => {
    const state: FarmState = {
      ...base(),
      clock: { ...base().clock, yearIndex: 0, day: crpPaymentDay() },
    };
    const next = crpRentalNight(state, nightContext(state));
    expect(crpPaidForYear(next.programsState?.funds, 0)).toBe(false);
  });

  test('enroll_crp discloses the next payment day', () => {
    const state = ownedCrpParcel(base());
    const result = invoke('enroll_crp', state, {
      parcelId: 'crp_ready_strip_35',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['nextPaymentDay']).toBe(crpPaymentDay());
  });

  test('a real enrollment still pays and stamps the year', () => {
    const state = ownedCrpParcel(base());
    const enrolled = invoke('enroll_crp', state, {
      parcelId: 'crp_ready_strip_35',
    });
    expect(enrolled.code).toBe('OK');
    const atSweep: FarmState = {
      ...enrolled.state,
      clock: { ...enrolled.state.clock, yearIndex: 0, day: crpPaymentDay() },
    };
    const next = crpRentalNight(atSweep, nightContext(atSweep));
    expect(crpPaidForYear(next.programsState?.funds, 0)).toBe(true);
    expect(next.finance.cashCents).toBeGreaterThan(atSweep.finance.cashCents);
  });
});

describe('IPM-07 scouting projection uncertainty follows the published precision', () => {
  test('uncertainty is 1 − precision, not a flat noise fraction', async () => {
    const { toScoutingObservationState } = await import(
      '../../src/farmbench/tools/registry/info-records.ts'
    );
    const record = {
      id: 'SCOUT-F-1-0-100-1-W',
      fieldId: 'F-1',
      focus: 'pest' as const,
      observedAt: { yearIndex: 0, day: 100 },
      costCents: 0,
      ownerHours: 0,
      noiseMultiplier: 0.5,
      observation: {
        focus: 'pest' as const,
        values: { insects: 0.4, disease: 0.2, weeds: 0.1 },
        precision: 0.725,
        errorBand: { insects: 0.1, disease: 0.05, weeds: 0.02 },
      },
    };
    const observation = toScoutingObservationState(record);
    expect(observation.pressure).toBeCloseTo(0.4, 5);
    expect(observation.uncertainty).toBeCloseTo(0.275, 5);
  });
});

describe('F24-07 root storage quality reaches settlement with a bounded, non-stacking dock', () => {
  test('lotQualityPricingInputs forwards the persisted storageQuality', async () => {
    const { lotQualityPricingInputs } = await import(
      '../../src/farmbench/engine/market-sale-paths.ts'
    );
    const inputs = lotQualityPricingInputs(
      {
        id: 'LOT-1',
        productId: 'potato',
        storageQuality: { clampCondition: 'wet', cellarRotPct: 10 },
      },
      false,
    );
    expect(inputs.storageQuality).toEqual({
      clampCondition: 'wet',
      cellarRotPct: 10,
    });
  });

  test('a wet clamp docks the payable and a protected clamp does not', async () => {
    const { settledLotPriceCents } = await import(
      '../../src/farmbench/engine/market-sale-paths.ts'
    );
    const wet = settledLotPriceCents({
      quantity: 100,
      valueCents: 100_000,
      basePriceCentsPerUnit: 1_000,
      marketPriceCentsPerUnit: 1_000,
      grade: 'US No. 1',
      cropId: 'potato',
      hasStateSignedBuyer: true,
      storageQuality: { clampCondition: 'wet' },
    });
    expect(wet.priceCentsPerUnit).toBe(930);
    const protectedLot = settledLotPriceCents({
      quantity: 100,
      valueCents: 100_000,
      basePriceCentsPerUnit: 1_000,
      marketPriceCentsPerUnit: 1_000,
      grade: 'US No. 1',
      cropId: 'potato',
      hasStateSignedBuyer: true,
      storageQuality: { clampCondition: 'protected' },
    });
    expect(protectedLot.priceCentsPerUnit).toBe(1_000);
  });

  test('the dock does not stack on a Night-rewritten value', async () => {
    const { settledLotPriceCents } = await import(
      '../../src/farmbench/engine/market-sale-paths.ts'
    );
    const alreadyDecayed = settledLotPriceCents({
      quantity: 100,
      valueCents: 93_000,
      basePriceCentsPerUnit: 1_000,
      marketPriceCentsPerUnit: 1_000,
      grade: 'US No. 1',
      cropId: 'potato',
      hasStateSignedBuyer: true,
      storageQuality: { clampCondition: 'wet', storageLossPct: 0.07 },
    });
    expect(alreadyDecayed.priceCentsPerUnit).toBe(930);
  });
});

describe('VA-03 value-added production duty accepts state-derived batch evidence', () => {
  test('a produced batch with lineage completes the duty without a work order', async () => {
    const { recordChainAudit } = await import(
      '../../src/farmbench/engine/chain-audit.ts'
    );
    const { VALUE_ADDED_CHAIN, VALUE_ADDED_PRODUCTION_DUTY_ID } = await import(
      '../../src/farmbench/engine/lifecycle-chains.ts'
    );
    const state = base();
    const withBatch: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 0, day: 100 },
      inventory: [
        ...state.inventory,
        {
          id: 'VAL-LOT-TEST',
          productId: 'processed_dairy',
          quantity: 10,
          unit: 'kg',
          valueCents: 5000,
          processedFromLotId: 'SRC-LOT-1',
        } as FarmState['inventory'][number],
      ],
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [],
          batches: [
            {
              id: 'VAL-BATCH-TEST',
              lineId: 'line-1',
              outputLotId: 'VAL-LOT-TEST',
              sourceLotId: 'SRC-LOT-1',
              sourceProductId: 'milk',
              kind: 'cheese',
              producedYearIndex: 0,
              producedDay: 100,
              shelfLifeDays: 30,
              spoiled: false,
            },
          ],
        },
      },
    };
    const next = recordChainAudit(withBatch, {
      chainId: VALUE_ADDED_CHAIN.id,
      dutyId: VALUE_ADDED_PRODUCTION_DUTY_ID,
      status: 'complete',
      evidenceTool: 'process_value_added_batch',
      note: 'test batch',
    });
    expect(next.chainAudit?.records?.[0]?.status).toBe('complete');
  });
});

describe('OLC-17 cash-flow projection publishes available line credit', () => {
  test('line headroom is shown separately from the cash-only shortfall', async () => {
    const { financeToolEntries } = await import(
      '../../src/farmbench/tools/registry/finance.ts'
    );
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'project_cash_flow',
    );
    if (entry === undefined) throw new Error('project_cash_flow missing');
    const state = base();
    const withObligation: FarmState = {
      ...state,
      finance: {
        ...state.finance,
        cashCents: 100,
        operatingLineCents: 100_000,
        debtCents: 0,
      },
      scheduled: [
        ...state.scheduled,
        {
          id: 'test-payable',
          kind: 'lease_payment',
          dueYearIndex: state.clock.yearIndex,
          dueDay: state.clock.day,
          amountCents: 1_000,
          status: 'scheduled',
        } as FarmState['scheduled'][number],
      ],
    };
    const result = entry.tool.invoke(
      withObligation,
      {},
      {
        seed: SEED,
        catalog,
      },
    );
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['availableCreditCents']).toBe(100_000);
    expect(data['projectedBalanceCents']).toBe(
      100 - (data['obligations'] as { totalCents: number }).totalCents,
    );
    expect(data['projectedBalanceWithCreditCents']).toBe(
      (data['projectedBalanceCents'] as number) + 100_000,
    );
    expect(data['coveredByLineCredit']).toBe(true);
  });
});

describe('BR-07 hatchery egg cost is capitalised into the placed herd value', () => {
  test('placement raises herd value by the eggs-set cost', async () => {
    const { clockAtTick } = await import('../../src/farmbench/engine/clock.ts');
    const poultry = await import('../../src/farmbench/engine/poultry.ts');
    const state = base();
    const herdId = state.livestock[0]?.id ?? '';
    const registered = poultry.registerPoultryCycle(state, herdId);
    if (!registered.ok) throw new Error(registered.code);
    const set = poultry.setIncubatorEggs(
      registered.state,
      herdId,
      60,
      registered.state.clock,
    );
    if (!set.ok) throw new Error(set.code);
    const laterClock = clockAtTick(
      (set.state.clock.yearIndex * 365 + set.state.clock.day - 1 + 21) * 4 + 3,
    );
    const atNight = { ...set.state, clock: laterClock };
    const hatched = poultry.advanceHatcheryNight(atNight, laterClock, SEED);
    const batch = hatched.livestock
      .find((herd) => herd.id === herdId)
      ?.poultryCycle?.batches.find(
        (candidate) => !candidate.id.endsWith('-SEED'),
      );
    if (batch === undefined) throw new Error('no batch after hatch');
    const before = hatched.livestock.find((herd) => herd.id === herdId);
    const placed = poultry.placeChicks(hatched, herdId, batch.id, laterClock);
    expect(placed.ok).toBe(true);
    const after = placed.state.livestock.find((herd) => herd.id === herdId);
    expect((after?.valueCents ?? 0) - (before?.valueCents ?? 0)).toBe(
      batch.eggsSet * poultry.HATCHING_EGG_COST_CENTS,
    );
  });
});

describe('BR-08 broiler finish, process readiness and late-sale alerts', () => {
  function broilerState(ageDays: number): FarmState {
    const state = base();
    const herd = {
      id: 'H-BROILER',
      speciesId: 'broiler',
      head: 300,
      valueCents: 120_000,
      feedReserveKg: 100,
      feedReserveValueCents: 3_000,
      waterReserveL: 100,
      healthPct: 100,
      productUnits: 0,
      manureKg: 0,
      daysSinceBirth: ageDays,
      avgWeightKg: ageDays >= 63 ? 3.5 : 0.2,
      conditionScore: 5,
      housing: 'confined',
      poultryCycle: { batches: [], incubatorCapacityEggs: 500, moltCount: 0 },
    } as unknown as FarmState['livestock'][number];
    return { ...state, livestock: [herd] };
  }

  test('a day-63 broiler offers a send_to_processing next action', async () => {
    const { poultryNextActions } = await import(
      '../../src/farmbench/engine/poultry.ts'
    );
    const actions = poultryNextActions(broilerState(63));
    const process = actions.find((action) =>
      action.id.startsWith('poultry:next:process:'),
    );
    expect(process?.enablingTool).toBe('send_to_processing');
  });

  test('a day-78 broiler raises a late-sale alert', async () => {
    const { poultryAlerts } = await import(
      '../../src/farmbench/engine/poultry.ts'
    );
    const alerts = poultryAlerts(broilerState(78));
    expect(
      alerts.some((alert) => alert.id.startsWith('poultry:late-sale:')),
    ).toBe(true);
  });

  test('a day-10 broiler raises neither', async () => {
    const { poultryAlerts, poultryNextActions } = await import(
      '../../src/farmbench/engine/poultry.ts'
    );
    const alerts = poultryAlerts(broilerState(10));
    const actions = poultryNextActions(broilerState(10));
    expect(
      alerts.some((alert) => alert.id.startsWith('poultry:late-sale:')),
    ).toBe(false);
    expect(
      actions.some((action) => action.id.startsWith('poultry:next:process:')),
    ).toBe(false);
  });
});

describe('BR-18 a full liquidation keeps the poultry cycle row', () => {
  async function cullAll(state: FarmState, herdId: string) {
    const { animalCareToolEntries } = await import(
      '../../src/farmbench/tools/registry/animal-care.ts'
    );
    const entry = animalCareToolEntries.find(
      (candidate) => candidate.tool.name === 'cull_livestock',
    );
    if (entry === undefined) throw new Error('cull_livestock missing');
    const herd = state.livestock.find((candidate) => candidate.id === herdId);
    return entry.tool.invoke(
      state,
      { herdId, headCount: herd?.head ?? 0 },
      { seed: SEED, catalog },
    );
  }

  test('a poultry-cycle herd survives at zero head and keeps its cycle', async () => {
    const poultry = await import('../../src/farmbench/engine/poultry.ts');
    const state = base();
    const herdId = state.livestock[0]?.id ?? '';
    const registered = poultry.registerPoultryCycle(state, herdId);
    if (!registered.ok) throw new Error(registered.code);
    const result = await cullAll(registered.state, herdId);
    expect(result.code).toBe('OK');
    const herd = result.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    expect(herd).toBeDefined();
    expect(herd?.head).toBe(0);
    expect(herd?.poultryCycle).toBeDefined();
  });

  test('a herd with no poultry cycle is still removed at zero head', async () => {
    const state = base();
    const herdId = state.livestock[0]?.id ?? '';
    const result = await cullAll(state, herdId);
    expect(result.code).toBe('OK');
    expect(
      result.state.livestock.find((candidate) => candidate.id === herdId),
    ).toBeUndefined();
  });
});

describe('OLC-03/OLC-07 the published line rate is the charged banded rate', () => {
  test('operating line rate sits inside the calibrated band', async () => {
    const { operatingLineRateBps } = await import(
      '../../src/farmbench/engine/finance/lending-night.ts'
    );
    const state = base();
    const rate = operatingLineRateBps(state);
    expect(rate).toBeGreaterThanOrEqual(775);
    expect(rate).toBeLessThanOrEqual(875);
  });

  test('get_lender_status publishes the charged line rate', async () => {
    const { operatingLineRateBps } = await import(
      '../../src/farmbench/engine/finance/lending-night.ts'
    );
    const { financeToolEntries } = await import(
      '../../src/farmbench/tools/registry/finance.ts'
    );
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_lender_status',
    );
    if (entry === undefined) throw new Error('get_lender_status missing');
    const state = base();
    const result = entry.tool.invoke(state, {}, { seed: SEED, catalog });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['rateBps']).toBe(operatingLineRateBps(state));
  });

  test('get_credit_status publishes the charged line rate', async () => {
    const { operatingLineRateBps } = await import(
      '../../src/farmbench/engine/finance/lending-night.ts'
    );
    const { financeToolEntries } = await import(
      '../../src/farmbench/tools/registry/finance.ts'
    );
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_credit_status',
    );
    if (entry === undefined) throw new Error('get_credit_status missing');
    const state = base();
    const result = entry.tool.invoke(state, {}, { seed: SEED, catalog });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['lineRateBps']).toBe(operatingLineRateBps(state));
  });
});

describe('OLC-08 pay_off_lien insufficiency names a non-circular cash source', () => {
  test('with zero cash the refusal does not point at borrow_operating_line', async () => {
    const { postLedgerEntry } = await import(
      '../../src/farmbench/engine/ledger.ts'
    );
    const { financeCreditToolEntries } = await import(
      '../../src/farmbench/tools/registry/finance-credit.ts'
    );
    const entry = financeCreditToolEntries.find(
      (candidate) => candidate.tool.name === 'pay_off_lien',
    );
    if (entry === undefined) throw new Error('pay_off_lien missing');
    const state = base();
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Operating line draw',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 10_000 },
        {
          accountId: 'operating_loan',
          direction: 'credit',
          amountCents: 10_000,
        },
      ],
    );
    const pledged: FarmState = {
      ...state,
      ledger,
      finance: { ...state.finance, cashCents: 0, debtCents: 10_000 },
      programsState: {
        applications: ['collateral_pledge:C-1'],
        funds: state.programsState?.funds ?? {},
      },
    };
    const result = entry.tool.invoke(
      pledged,
      { collateralId: 'C-1' },
      {
        seed: SEED,
        catalog,
      },
    );
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    expect(dataOf(result)['enablingTool']).toBe('sell_spot');
  });
});

describe('OLC-14 a full operating-line payoff recovers lender standing once', () => {
  test('payoff raises the lender reputation score by a bounded amount', async () => {
    const { repayOperatingLine } = await import(
      '../../src/farmbench/engine/finance.ts'
    );
    const { postLedgerEntry } = await import(
      '../../src/farmbench/engine/ledger.ts'
    );
    const { getReputationScore, LENDER_REPUTATION_KEY } = await import(
      '../../src/farmbench/engine/reputation.ts'
    );
    const state = base();
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Operating line draw',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 1_000 },
        {
          accountId: 'operating_loan',
          direction: 'credit',
          amountCents: 1_000,
        },
      ],
    );
    const indebted: FarmState = {
      ...state,
      ledger,
      finance: { ...state.finance, cashCents: 1_000, debtCents: 1_000 },
    };
    const before = getReputationScore(indebted, LENDER_REPUTATION_KEY);
    const repaid = repayOperatingLine(indebted, 1_000);
    expect(repaid.finance.debtCents).toBe(0);
    expect(getReputationScore(repaid, LENDER_REPUTATION_KEY)).toBe(before + 3);
  });
});

describe('VA-09 finished-good shelf life follows the holding structure', () => {
  function withBatchInCooler(cooler: boolean): FarmState {
    const state = base();
    const clock = { ...state.clock, yearIndex: 0, day: 12 };
    const batch = {
      id: 'VAL-BATCH-COOL',
      lineId: 'line-1',
      outputLotId: 'VAL-LOT-COOL',
      sourceLotId: 'SRC-1',
      kind: 'butter',
      producedYearIndex: 0,
      producedDay: 1,
      shelfLifeDays: 10,
      spoiled: false,
    };
    const lot = {
      id: 'VAL-LOT-COOL',
      productId: 'processed_butter',
      quantity: 10,
      unit: 'kg',
      valueCents: 1_000,
      ...(cooler ? { storageStructureId: 'cooler-1' } : {}),
    };
    return {
      ...state,
      clock,
      inventory: [
        ...state.inventory,
        lot as unknown as FarmState['inventory'][number],
      ],
      structures: cooler
        ? [
            ...state.structures,
            {
              id: 'cooler-1',
              name: 'Cooler',
              capacity: 100,
              capacityUnit: 'kg',
              condition: 100,
              resaleValueCents: 100_000,
              holdingTempC: 3.5,
            } as unknown as FarmState['structures'][number],
          ]
        : state.structures,
      extendedSystems: {
        ...state.extendedSystems,
        valueAdded: {
          lines: [],
          batches: [batch as never],
        },
      },
    };
  }

  test('butter in a working cooler outlives butter on a bench', async () => {
    const { advanceProcessingNight } = await import(
      '../../src/farmbench/engine/value-added-processing.ts'
    );
    const bench = withBatchInCooler(false);
    const cooled = withBatchInCooler(true);
    const benchAfter = advanceProcessingNight(bench, bench.clock);
    const coolAfter = advanceProcessingNight(cooled, cooled.clock);
    const benchBatch = benchAfter.extendedSystems?.valueAdded?.batches.find(
      (candidate) => candidate.id === 'VAL-BATCH-COOL',
    );
    const coolBatch = coolAfter.extendedSystems?.valueAdded?.batches.find(
      (candidate) => candidate.id === 'VAL-BATCH-COOL',
    );
    expect(benchBatch?.spoiled).toBe(true);
    expect(coolBatch?.spoiled).toBe(false);
  });

  test('an already-spoiled batch is not revived by a cooler', async () => {
    const { advanceProcessingNight } = await import(
      '../../src/farmbench/engine/value-added-processing.ts'
    );
    const cooled = withBatchInCooler(true);
    const spoiled: FarmState = {
      ...cooled,
      extendedSystems: {
        ...cooled.extendedSystems,
        valueAdded: {
          ...cooled.extendedSystems?.valueAdded,
          lines: [],
          batches: (cooled.extendedSystems?.valueAdded?.batches ?? []).map(
            (batch) => ({ ...batch, spoiled: true }),
          ),
        },
      },
    };
    const after = advanceProcessingNight(spoiled, spoiled.clock);
    const batch = after.extendedSystems?.valueAdded?.batches.find(
      (candidate) => candidate.id === 'VAL-BATCH-COOL',
    );
    expect(batch?.spoiled).toBe(true);
  });
});

describe('BEE-A1 pollination offer fee is an exported engine symbol', () => {
  test('the offer fee helper prices a positive per-hive quote', async () => {
    const { pollinationOfferFeeCentsPerHive } = await import(
      '../../src/farmbench/engine/bees.ts'
    );
    const fee = pollinationOfferFeeCentsPerHive(SEED, 0);
    expect(Number.isSafeInteger(fee)).toBe(true);
    expect(fee).toBeGreaterThan(0);
    expect(pollinationOfferFeeCentsPerHive('', 0)).toBeGreaterThan(0);
  });
});

describe('VA-06 finished-good channel discovery lists direct channels', () => {
  test('processed_cheese returns the direct channels', async () => {
    const { quotesToolEntries } = await import(
      '../../src/farmbench/tools/registry/quotes.ts'
    );
    const entry = quotesToolEntries.find(
      (candidate) => candidate.tool.name === 'get_market_channels',
    );
    if (entry === undefined) throw new Error('get_market_channels missing');
    const state = base();
    const result = entry.tool.invoke(
      state,
      { cropId: 'processed_cheese' },
      {
        seed: SEED,
        catalog,
      },
    );
    expect(result.code).toBe('OK');
    const rows = (dataOf(result)['channels'] ?? []) as readonly {
      channel_type: string;
      enablingTool: string;
    }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.channel_type === 'direct')).toBe(true);
    expect(rows.every((row) => row.enablingTool === 'sell_direct')).toBe(true);
  });

  test('a raw crop still lists only channels that name it', async () => {
    const { quotesToolEntries } = await import(
      '../../src/farmbench/tools/registry/quotes.ts'
    );
    const entry = quotesToolEntries.find(
      (candidate) => candidate.tool.name === 'get_market_channels',
    );
    if (entry === undefined) throw new Error('get_market_channels missing');
    const state = base();
    const result = entry.tool.invoke(
      state,
      { cropId: 'corn' },
      {
        seed: SEED,
        catalog,
      },
    );
    const rows = (dataOf(result)['channels'] ?? []) as readonly {
      crop_ids: readonly string[];
    }[];
    expect(rows.every((row) => row.crop_ids.includes('corn'))).toBe(true);
  });
});
