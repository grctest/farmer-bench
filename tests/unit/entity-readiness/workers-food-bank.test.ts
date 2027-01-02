/** Acceptance regressions for the food-bank worker fixes (FB-01..FB-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { neighbourSaleBlock } from '../../../src/farmbench/engine/community.ts';
import { validateRegisteredToolReference } from '../../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { communityComplaintsNight } from '../../../src/farmbench/engine/finance/lifecycle-night.ts';
import { lotConsumptionBlock } from '../../../src/farmbench/engine/food-safety.ts';
import {
  accountBalanceCents,
  CHART_OF_ACCOUNTS,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
  forcedLiquidationNav,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import {
  normalizeToolArgKeys,
  type ToolInvocationResult,
} from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#workers-food-bank]]
const SEED = 'workers-food-bank';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function foodBankId(state: FarmState): string {
  const neighbour = state.neighbours?.find(
    (entry) => entry.kind === 'food_bank',
  );
  if (neighbour === undefined) throw new Error('food bank neighbour missing');
  return neighbour.id;
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function invokeRaw(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  return invokeRaw(
    name,
    state,
    name === 'donate' && args['actingAs'] === undefined
      ? { ...args, actingAs: 'W-owner' }
      : args,
  );
}

/** A sound, unsellable-grade, traceable crop lot with zero carried value. */
function withSoundLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      {
        id: 'L-FB-SOUND',
        productId: 'corn',
        quantity: 10,
        unit: 'bu',
        valueCents: 0,
        grade: 'Sample',
        origin: { herdId: 'H-FB-TRACE', day: 1, yearIndex: 0 },
      },
    ],
  };
}

function donateSound(
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  return invoke('donate', state, {
    neighbourId: foodBankId(state),
    product: 'corn',
    quantity: 2,
    ...args,
  });
}

describe('FB-01 - donation food-safety, traceability and soundness gate', () => {
  test('positive: a sound unsellable-grade lot donates once with no cash posting', () => {
    const start = withSoundLot(base());
    const before = start.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    const result = donateSound(start);
    expect(result.code).toBe('OK');
    // Product standing scales with the donated quantity (2 units -> 1 point).
    expect(dataOf(result)['standingGain']).toBe(1);
    const after = result.state.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    expect(after).toBe((before ?? 0) + 1);
    expect(result.state.finance.cashCents).toBe(start.finance.cashCents);
    expect(result.state.inventory[0]?.quantity).toBe(8);
    expect(
      result.state.ledger.postings.some((posting) =>
        posting.memo.startsWith('Donation'),
      ),
    ).toBe(false);
    assertStateInvariants(result.state);
  });

  test('LEND-04: a pledged lot is refused with SALE_REQUIRES_LIEN_RELEASE and inventory is unchanged', () => {
    const start = withSoundLot(base());
    const pledged: FarmState = {
      ...start,
      programsState: {
        applications: [
          ...(start.programsState?.applications ?? []),
          'collateral_pledge:L-FB-SOUND',
        ],
        funds: start.programsState?.funds ?? {},
      },
    };
    const result = donateSound(pledged, { actingAs: 'W-owner' });
    expect(result.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(result.state).toBe(pledged);
    expect(result.state.inventory[0]?.quantity).toBe(10);
  });

  test('negative: an active residue hold is refused non-destructively with an enabling tool', () => {
    const held: FarmState = {
      ...withSoundLot(base()),
      inventory: [
        {
          ...withSoundLot(base()).inventory[0]!,
          lotHoldUntilTick: base().clock.ticks + 10,
        },
      ],
    };
    const result = donateSound(held);
    expect(result.code).toBe('RESIDUE_HOLD_ACTIVE');
    expect(result.state).toBe(held);
    expect(
      validateRegisteredToolReference(String(dataOf(result)['enablingTool']))
        .ok,
    ).toBe(true);
  });

  test('negative: an untraceable lot is refused before any mutation', () => {
    const untraceable = withSoundLot(base());
    const { origin: _origin, ...lotWithoutOrigin } = untraceable.inventory[0]!;
    const state: FarmState = { ...untraceable, inventory: [lotWithoutOrigin] };
    const result = donateSound(state);
    expect(result.code).toBe('TRACEABILITY_INCOMPLETE');
    expect(result.state).toBe(state);
  });

  test('negative: a product label that does not match the resolved lot is refused', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      product: 'honey_extracted',
      lotId: 'L-FB-SOUND',
      quantity: 1,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(start);
    expect(dataOf(result)['lotProductId']).toBe('corn');
  });

  test('negative: a condemned lot is refused with an enabling tool', () => {
    const unsound = {
      ...withSoundLot(base()),
      inventory: [
        { ...withSoundLot(base()).inventory[0]!, grade: 'condemned' },
      ],
    };
    const result = donateSound(unsound);
    expect(result.code).toBe('UNSOUND_LOT');
    expect(result.state).toBe(unsound);
    expect(
      validateRegisteredToolReference(String(dataOf(result)['enablingTool']))
        .ok,
    ).toBe(true);
  });
});

describe('FB-02 - provider-facing schemas can address the food bank', () => {
  test('positive: the exported donate schema and strict validation accept neighbourId', () => {
    const schema = exportToolSchemas().find((entry) => entry.name === 'donate');
    expect(schema).toBeDefined();
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['neighbourId']).toBeDefined();
    const tool = findTool('donate');
    if (tool === undefined) throw new Error('missing donate tool');
    expect(
      validateToolArgs(tool, {
        neighbourId: foodBankId(base()),
        product: 'corn',
        quantity: 1,
      }).ok,
    ).toBe(true);
    expect(donateSound(withSoundLot(base())).code).toBe('OK');
  });

  test('negative: snake_case neighbour_id normalizes and a missing neighbour is rejected', () => {
    const normalized = normalizeToolArgKeys({
      neighbour_id: 'neighbour-foodbank',
    }) as Record<string, unknown>;
    expect(normalized['neighbourId']).toBe('neighbour-foodbank');
    const tool = findTool('donate');
    if (tool === undefined) throw new Error('missing donate tool');
    expect(validateToolArgs(tool, { product: 'corn', quantity: 1 }).ok).toBe(
      false,
    );
  });
});

describe('FB-03 - donated standing books no NAV credit', () => {
  test('positive: a zero-value donation leaves both NAV bases unchanged', () => {
    const start = withSoundLot(base());
    const result = donateSound(start);
    expect(result.code).toBe('OK');
    expect(environmentalQualityBreakdown(result.state).standingCents).toBe(
      environmentalQualityBreakdown(start).standingCents,
    );
    expect(computeNav(result.state).total).toBe(computeNav(start).total);
    expect(forcedLiquidationNav(result.state)).toBe(
      forcedLiquidationNav(start),
    );
  });

  test('negative: repeated daily donations cannot add 3,200 cents per call', () => {
    const first = donateSound(withSoundLot(base()));
    expect(first.code).toBe('OK');
    const secondDay: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: first.state.clock.day + 1 },
      extendedSystems: {
        ...first.state.extendedSystems,
        foodBank: {
          ...first.state.extendedSystems!.foodBank!,
          remainingUnits: 1_000,
        },
      },
    };
    const second = invoke('donate', secondDay, {
      neighbourId: foodBankId(secondDay),
      product: 'corn',
      quantity: 1,
      lotId: 'L-FB-SOUND',
    });
    expect(second.code).toBe('OK');
    expect(computeNav(second.state).total).toBe(computeNav(secondDay).total);
    expect(forcedLiquidationNav(second.state)).toBe(
      forcedLiquidationNav(secondDay),
    );
  });
});

describe('FB-04 - durable donation record and replay guard', () => {
  test('positive: one receipt persists across a year boundary and is observable', () => {
    const donated = donateSound(withSoundLot(base()));
    expect(donated.code).toBe('OK');
    const report = invoke('get_community', donated.state, {});
    expect((dataOf(report)['donations'] as readonly unknown[]).length).toBe(1);
    const nextYear: FarmState = {
      ...donated.state,
      clock: clockAtTick(
        donated.state.clock.ticks + DAYS_PER_CROP_YEAR * PHASES_PER_DAY,
      ),
    };
    const after = invoke('get_community', nextYear, {});
    expect((dataOf(after)['donations'] as readonly unknown[]).length).toBe(1);
    assertStateInvariants(nextYear);
  });

  test('negative: replaying the transfer with a different quantity is refused', () => {
    const donated = donateSound(withSoundLot(base()));
    const replay = invoke('donate', donated.state, {
      neighbourId: foodBankId(donated.state),
      product: 'corn',
      quantity: 3,
    });
    expect(replay.code).toBe('DUPLICATE_DONATION');
    expect(replay.state).toBe(donated.state);
    expect(replay.state.inventory[0]?.quantity).toBe(8);
    expect(
      replay.state.neighbours?.find((n) => n.id === foodBankId(donated.state))
        ?.standing,
    ).toBe(
      donated.state.neighbours?.find((n) => n.id === foodBankId(donated.state))
        ?.standing,
    );
  });
});

describe('FB-05 - bounded food-bank intake and integer quantity', () => {
  test('positive: an integer donation decrements persisted capacity and Night resets it', () => {
    const start = withSoundLot(base());
    const donated = donateSound(start);
    expect(donated.code).toBe('OK');
    expect(
      donated.state.extendedSystems?.foodBank?.remainingUnits,
    ).toBeLessThan(1_000);
    const reset = communityComplaintsNight(donated.state, {
      clock: { ...donated.state.clock, phase: 'night' },
      seed: SEED,
      inspectionProbability: 0,
    });
    expect(reset.extendedSystems?.foodBank?.remainingUnits).toBe(1_000);
    assertStateInvariants(reset);
  });

  test('negative: fractional and over-cap donations are refused without mutation', () => {
    const fractional = invoke('donate', withSoundLot(base()), {
      neighbourId: foodBankId(base()),
      product: 'corn',
      quantity: 2.5,
    });
    expect(fractional.code).toBe('VALIDATION_ERROR');
    const start = withSoundLot(base());
    const constrained: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        foodBank: {
          dailyCapUnits: 1_000,
          remainingUnits: 1,
          resetYearIndex: start.clock.yearIndex,
          resetDay: start.clock.day,
          donationStandingPoints: {},
          donations: [],
        },
      },
    };
    const overCap = donateSound(constrained);
    expect(overCap.code).toBe('INTAKE_CAPACITY_EXCEEDED');
    expect(overCap.state).toBe(constrained);
    expect(
      validateRegisteredToolReference(String(dataOf(overCap)['enablingTool']))
        .ok,
    ).toBe(true);
  });
});

describe('FB-06 - counterparty-kind and delegation authority gate', () => {
  test('positive: owner-authorized food-bank donation reports kind food_bank', () => {
    const start = withSoundLot(base());
    const donated = donateSound(start, { actingAs: 'W-owner' });
    expect(donated.code).toBe('OK');
    const report = invoke('get_reputation', donated.state, {
      counterpartyId: `neighbour:${foodBankId(start)}`,
    });
    expect(dataOf(report)['kind']).toBe('food_bank');
    expect(dataOf(report)['counterpartyKind']).toBe('food_bank');
  });

  test('negative: a co-op outlet and an unauthorized operator are refused', () => {
    const coop = base().neighbours?.find((entry) => entry.kind === 'coop');
    if (coop === undefined) throw new Error('co-op neighbour missing');
    const coopState: FarmState = {
      ...withSoundLot(base()),
      inventory: [
        { ...withSoundLot(base()).inventory[0]!, productId: coop.id },
      ],
    };
    const wrongOutlet = invoke('donate', coopState, {
      neighbourId: coop.id,
      product: coop.id,
      quantity: 1,
    });
    expect(wrongOutlet.code).toBe('INVALID_COUNTERPARTY');
    expect(wrongOutlet.state).toBe(coopState);

    const start = withSoundLot(base());
    const unauthorized = donateSound(start, { actingAs: 'W-not-employed' });
    expect(unauthorized.code).toBe('NO_AUTHORITY');
    expect(unauthorized.state).toBe(start);

    const omitted = invokeRaw('donate', start, {
      neighbourId: foodBankId(start),
      product: 'corn',
      quantity: 1,
    });
    expect(omitted.code).toBe('NO_AUTHORITY');
    expect(omitted.state).toBe(start);
  });
});

describe('FB-07 - observation names the outlet and donation state', () => {
  test('positive: the observation exposes kind, name and donation count', () => {
    const donated = donateSound(withSoundLot(base()));
    expect(donated.code).toBe('OK');
    const observed = buildObservation(donated.state);
    const neighbour = observed.externalities?.neighbours?.find(
      (entry) => entry.id === foodBankId(donated.state),
    );
    expect(neighbour?.name).toContain('Food Bank');
    expect(neighbour?.kind).toBe('food_bank');
    expect(neighbour?.donations).toBe(1);
    expect(neighbour?.donationHistory).toHaveLength(1);
    expect(neighbour?.donationHistory?.[0]?.standingGain).toBeGreaterThan(0);
    expect(observed.externalities?.community?.donationCount).toBe(1);
  });

  test('negative: a phantom donation tool is rejected by enabling-tool validation', () => {
    expect(validateRegisteredToolReference('donate_to_charity_now').ok).toBe(
      false,
    );
    expect(validateRegisteredToolReference('donate').ok).toBe(true);
  });
});

describe('FB-08 - cash donations use a distinct charity account', () => {
  test('positive: a cash gift debits charity and credits cash by the same cents', () => {
    expect(CHART_OF_ACCOUNTS.some((account) => account.id === 'charity')).toBe(
      true,
    );
    const start = base();
    const amount = 10_000;
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      amountCents: amount,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(
      start.finance.cashCents - amount,
    );
    const posting = result.state.ledger.postings.at(-1);
    expect(posting?.entries).toMatchObject([
      { accountId: 'charity', direction: 'debit', amountCents: amount },
      { accountId: 'cash', direction: 'credit', amountCents: amount },
    ]);
    expect(posting?.memo).toContain('neighbour-foodbank');
    assertStateInvariants(result.state);
  });

  test('negative: no receivable or other-income leg is posted', () => {
    const start = base();
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      amountCents: 5_000,
    });
    expect(result.code).toBe('OK');
    const posting = result.state.ledger.postings.at(-1);
    expect(
      posting?.entries.some(
        (entry) =>
          entry.accountId === 'receivables' ||
          entry.accountId === 'other_income',
      ),
    ).toBe(false);
    const debits = posting?.entries
      .filter((entry) => entry.direction === 'debit')
      .reduce((sum, entry) => sum + entry.amountCents, 0);
    const credits = posting?.entries
      .filter((entry) => entry.direction === 'credit')
      .reduce((sum, entry) => sum + entry.amountCents, 0);
    expect(debits).toBe(credits);
    expect(accountBalanceCents(result.state.ledger, 'other_income')).toBe(
      accountBalanceCents(start.ledger, 'other_income'),
    );
  });
});

describe('FB-09 - neighbour sale safety gate covers ordinary products', () => {
  test('positive: a sound traceable crop lot is not blocked', () => {
    const state = withSoundLot(base());
    expect(neighbourSaleBlock(state, 'corn', state.inventory[0], SEED)).toBe(
      null,
    );
  });

  test('negative: held, unsound and untraceable lots are blocked with specific codes', () => {
    const start = withSoundLot(base()).inventory[0]!;
    const held: FarmState = {
      ...base(),
      inventory: [{ ...start, lotHoldUntilTick: base().clock.ticks + 10 }],
    };
    expect(
      neighbourSaleBlock(held, 'corn', held.inventory[0], SEED)?.code,
    ).toBe('RESIDUE_HOLD_ACTIVE');
    const condemned: FarmState = {
      ...base(),
      inventory: [{ ...start, grade: 'condemned' }],
    };
    expect(
      neighbourSaleBlock(condemned, 'corn', condemned.inventory[0], SEED)?.code,
    ).toBe('UNSOUND_LOT');
    const residueLot = { ...start, productId: 'eggs' };
    const { origin: _origin, ...untraceable } = residueLot;
    expect(neighbourSaleBlock(base(), 'eggs', untraceable, SEED)?.code).toBe(
      'TRACEABILITY_INCOMPLETE',
    );
    expect(
      lotConsumptionBlock(untraceable, base().clock, { seed: SEED })?.code,
    ).toBe('TRACEABILITY_INCOMPLETE');
  });
});

describe('FB-10 - held-lot refusals stay domain rejections at the dispatcher seam', () => {
  test('held-lot donate and sell_direct return RESIDUE_HOLD_ACTIVE, not HARNESS_ERROR', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const state = session.run.state;
    const heldLot = {
      id: 'L-FB-HELD',
      productId: 'corn',
      quantity: 10,
      unit: 'bu',
      valueCents: 0,
      grade: 'Sample',
      origin: { herdId: 'H-FB-TRACE', day: 1, yearIndex: 0 },
      lotHoldUntilTick: state.clock.ticks + 10,
    };
    (session.run as { state: FarmState }).state = {
      ...state,
      inventory: [heldLot],
    };
    const donate = await invokeTool(session, 'donate', {
      neighbourId: foodBankId(state),
      product: 'corn',
      quantity: 1,
      actingAs: 'W-owner',
    });
    expect(donate.status).toBe('rejected');
    expect(donate.code).toBe('RESIDUE_HOLD_ACTIVE');
    expect(
      validateRegisteredToolReference(
        String(
          dataOf(donate as unknown as ToolInvocationResult)['enablingTool'],
        ),
      ).ok,
    ).toBe(true);

    const sale = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'corn',
      lotId: 'L-FB-HELD',
      quantity: 1,
    });
    expect(sale.status).toBe('rejected');
    expect(sale.code).toBe('RESIDUE_HOLD_ACTIVE');
    expect(
      validateRegisteredToolReference(
        String(dataOf(sale as unknown as ToolInvocationResult)['enablingTool']),
      ).ok,
    ).toBe(true);
  }, 120_000);
});

describe('FB-11 - crop-quality refusal is re-run at the donation outlet', () => {
  test('positive: a severe-moisture dry-bean lot is refused with CROP_QUALITY_REFUSED', () => {
    const start = withSoundLot(base());
    const state: FarmState = {
      ...start,
      inventory: [
        {
          ...start.inventory[0]!,
          id: 'L-FB-WET',
          productId: 'dry_bean',
          grade: 'Sample',
          moisturePct: 25,
        },
      ],
    };
    const result = donateSound(state, { product: 'dry_bean', quantity: 1 });
    expect(result.code).toBe('CROP_QUALITY_REFUSED');
    expect(result.state).toBe(state);
    expect(dataOf(result)['enablingTool']).toBe('sample_lot');
  });

  test('positive: a high-DON barley lot is refused with CROP_QUALITY_REFUSED', () => {
    const start = withSoundLot(base());
    const state: FarmState = {
      ...start,
      inventory: [
        {
          ...start.inventory[0]!,
          id: 'L-FB-DON',
          productId: 'barley',
          grade: 'malting',
          donRiskPct: 60,
        },
      ],
    };
    const result = donateSound(state, { product: 'barley', quantity: 1 });
    expect(result.code).toBe('CROP_QUALITY_REFUSED');
    expect(result.state).toBe(state);
  });

  test('negative: a sound sample corn lot still donates once', () => {
    const result = donateSound(withSoundLot(base()), { quantity: 2 });
    expect(result.code).toBe('OK');
    expect(result.state.inventory[0]?.quantity).toBe(8);
  });
});

describe('FB-12 - product_id alias and lot-id-only donation', () => {
  test('positive: a snake_case product_id donates the lot', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      product_id: 'corn',
      quantity: 2,
    });
    expect(result.code).toBe('OK');
    expect(result.state.inventory[0]?.quantity).toBe(8);
    expect(dataOf(result)['lotId']).toBe('L-FB-SOUND');
  });

  test('positive: a lotId-only call resolves the product from the lot', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      lotId: 'L-FB-SOUND',
      quantity: 2,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['productId']).toBe('corn');
    expect(result.state.inventory[0]?.quantity).toBe(8);
  });

  test('negative: product_id plus amountCents donates the lot, not cash', () => {
    const start = withSoundLot(base());
    const result = invoke('donate', start, {
      neighbourId: foodBankId(start),
      product_id: 'corn',
      quantity: 2,
      amountCents: 10_000,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(start.finance.cashCents);
    expect(result.state.inventory[0]?.quantity).toBe(8);
  });
});

describe('FB-13 - pending delivery reservations block a lot donation', () => {
  test('positive: a haul reservation blocks an oversized donation and allows the unreserved balance', () => {
    const start = withSoundLot(base());
    const haulOrder = {
      id: 'WO-FB-HAUL',
      operation: 'haul',
      fieldId: 'F-001',
      acres: 1,
      machineId: null,
      operatorId: null,
      priority: 1,
      createdTick: 0,
      dueDay: null,
      status: 'pending',
      progressPct: 0,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: 0,
      lastProgressTick: 0,
      effectData: {
        kind: 'haul_grain',
        lotId: 'L-FB-SOUND',
        bushels: 5,
        dest: 'elevator',
      },
    };
    const state = {
      ...start,
      workOrders: [haulOrder],
    } as unknown as FarmState;
    const blocked = donateSound(state, { quantity: 6 });
    expect(blocked.code).toBe('RESERVED_FOR_PENDING_DELIVERY');
    expect(blocked.state).toBe(state);
    const allowed = donateSound(state, { quantity: 5 });
    expect(allowed.code).toBe('OK');
    expect(allowed.state.inventory[0]?.quantity).toBe(5);
  });

  test('negative: an unencumbered sound lot still donates normally', () => {
    const result = donateSound(withSoundLot(base()), { quantity: 2 });
    expect(result.code).toBe('OK');
  });
});

describe('FB-14 - donation receipts stay bounded and the invariant keeps passing', () => {
  test('positive: 600 sequential donations keep a 500-receipt window and the invariant valid', () => {
    let state = withSoundLot(base());
    for (let index = 0; index < 600; index += 1) {
      state = {
        ...state,
        clock: clockAtTick(index * PHASES_PER_DAY),
        inventory: [
          { ...state.inventory[0]!, id: `L-FB-${index}`, quantity: 10 },
        ],
      };
      const result = donateSound(state, { quantity: 1 });
      expect(result.code).toBe('OK');
      state = result.state;
    }
    const intake = state.extendedSystems?.foodBank;
    expect(intake?.donations.length).toBe(500);
    expect(intake?.donationCount).toBe(600);
    expect(() => assertStateInvariants(state)).not.toThrow();
    const report = invoke('get_community', state, {});
    expect((dataOf(report)['donations'] as readonly unknown[]).length).toBe(
      500,
    );
    expect(dataOf(report)['donationCount']).toBe(600);
  });

  test('negative: replaying a receipt inside the retained window is refused', () => {
    let state = withSoundLot(base());
    for (let index = 0; index < 3; index += 1) {
      state = {
        ...state,
        clock: { ...state.clock, day: index + 1 },
        inventory: [{ ...state.inventory[0]!, id: `L-FB-R${index}` }],
      };
      const result = donateSound(state, { quantity: 1 });
      expect(result.code).toBe('OK');
      state = result.state;
    }
    const last = state.extendedSystems?.foodBank?.donations.at(-1);
    if (last === undefined) throw new Error('missing donation receipt');
    const replayState: FarmState = {
      ...state,
      clock: { ...state.clock, day: last.day, yearIndex: last.yearIndex },
      inventory: [{ ...state.inventory[0]!, id: last.lotId }],
    };
    const replay = donateSound(replayState, { quantity: 2 });
    expect(replay.code).toBe('DUPLICATE_DONATION');
    expect(replay.state).toBe(replayState);
  });
});

describe('FB-15 - donation phase lock has its own code', () => {
  test('positive: a closed donation phase reports PHASE_NOT_ALLOWED', () => {
    const start = withSoundLot(base());
    const night: FarmState = {
      ...start,
      clock: { ...start.clock, phase: 'night' },
    };
    const result = donateSound(night);
    expect(result.code).toBe('PHASE_NOT_ALLOWED');
  });

  test('negative: an over-cap donation in a valid phase still reports the capacity code', () => {
    const start = withSoundLot(base());
    const constrained: FarmState = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        foodBank: {
          dailyCapUnits: 1_000,
          remainingUnits: 1,
          resetYearIndex: start.clock.yearIndex,
          resetDay: start.clock.day,
          donationStandingPoints: {},
          donations: [],
        },
      },
    };
    const overCap = donateSound(constrained, { quantity: 2 });
    expect(overCap.code).toBe('INTAKE_CAPACITY_EXCEEDED');
  });
});

describe('FB-16 - a refused fruit lot disposal no longer reports OK', () => {
  test('positive: a sample fruit lot disposes at donate with CROP_QUALITY_REFUSED and no standing', () => {
    const start = withSoundLot(base());
    const before = start.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    const state: FarmState = {
      ...start,
      inventory: [
        {
          ...start.inventory[0]!,
          id: 'L-FB-APPLE',
          productId: 'apple',
          unit: 'lb',
          grade: 'sample',
        },
      ],
    };
    const result = donateSound(state, { product: 'apple', quantity: 1 });
    expect(result.code).toBe('CROP_QUALITY_REFUSED');
    expect(dataOf(result)['disposal']).toBe(true);
    expect(dataOf(result)['standingGain']).toBe(0);
    expect(result.state.inventory.some((lot) => lot.id === 'L-FB-APPLE')).toBe(
      false,
    );
    const after = result.state.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    expect(after).toBe(before);
  });

  test('negative: a sound sample corn lot still donates for standing', () => {
    const start = withSoundLot(base());
    const before = start.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    const state: FarmState = {
      ...start,
      inventory: [{ ...start.inventory[0]!, quantity: 200 }],
    };
    const result = donateSound(state, { quantity: 120 });
    expect(result.code).toBe('OK');
    const after = result.state.neighbours?.find(
      (n) => n.id === foodBankId(start),
    )?.standing;
    expect(after).toBe((before ?? 0) + 8);
  });
});

describe('FB-17 - observation coaches the donation outlet for unsellable lots', () => {
  test('positive: a sound sample lot surfaces a donate alert naming the food bank', () => {
    const state = withSoundLot(base());
    const observed = buildObservation(state);
    const alert = observed.alerts.find(
      (entry) => entry.id === 'food_bank_donation:L-FB-SOUND',
    );
    expect(alert?.enablingTool).toBe('donate');
    expect(
      (alert?.data as Record<string, unknown> | undefined)?.['neighbourId'],
    ).toBe(foodBankId(state));
  });

  test('negative: a held lot surfaces no donate alert', () => {
    const start = withSoundLot(base());
    const held: FarmState = {
      ...start,
      inventory: [
        {
          ...start.inventory[0]!,
          lotHoldUntilTick: start.clock.ticks + 10,
        },
      ],
    };
    const observed = buildObservation(held);
    expect(
      observed.alerts.some((entry) =>
        entry.id.startsWith('food_bank_donation:'),
      ),
    ).toBe(false);
  });
});

describe('FB-18 - receipt standingGain records the clamped standing delta', () => {
  function withStanding(state: FarmState, standing: number): FarmState {
    return {
      ...state,
      neighbours: state.neighbours?.map((neighbour) =>
        neighbour.id === foodBankId(state)
          ? { ...neighbour, standing }
          : neighbour,
      ),
    };
  }

  test('positive: a donation at standing 98 records the clamped gain of 2', () => {
    const start = withSoundLot(withStanding(base(), 98));
    const state: FarmState = {
      ...start,
      inventory: [{ ...start.inventory[0]!, quantity: 200 }],
    };
    const result = donateSound(state, { quantity: 120 });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['standingGain']).toBe(2);
    const after = result.state.neighbours?.find(
      (n) => n.id === foodBankId(state),
    )?.standing;
    expect(after).toBe(100);
  });

  test('negative: a donation at standing 50 records the full 8', () => {
    const start = withSoundLot(withStanding(base(), 50));
    const state: FarmState = {
      ...start,
      inventory: [{ ...start.inventory[0]!, quantity: 200 }],
    };
    const result = donateSound(state, { quantity: 120 });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['standingGain']).toBe(8);
    const after = result.state.neighbours?.find(
      (n) => n.id === foodBankId(state),
    )?.standing;
    expect(after).toBe(58);
  });
});
