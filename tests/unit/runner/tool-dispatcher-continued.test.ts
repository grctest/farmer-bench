/** Runner tool dispatcher continued: bankruptcy, ledger balance, phenology, nutrients and work orders. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  dealerRepairQuoteCents,
  realisticResaleValueCents,
} from '../../../src/farmbench/engine/machinery.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
} from '../../../src/farmbench/engine/soil.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#tool dispatcher (tool-dispatcher-continued)]]
describe('tool dispatcher', () => {
  test('bankruptcy stops ticks and blocks further actions', async () => {
    const run = await createRun({ seed: 'terminal-bankruptcy-test' });
    const overdraftCents = run.state.finance.cashCents + 200_001;
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Automatic debit',
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: overdraftCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: overdraftCents,
        },
      ],
    );
    const bankruptRun = {
      ...run,
      state: {
        ...run.state,
        finance: {
          ...run.state.finance,
          cashCents: -200_001,
          debtCents: run.state.finance.operatingLineCents,
          negativeCashDays: 5,
        },
        ledger,
      },
    };
    const session = createSession(bankruptRun);
    const terminalState = session.run.state;

    expect(endPhase(bankruptRun).state).toBe(terminalState);
    expect(availableTools(session)).toEqual([]);
    expect((await invokeTool(session, 'end_phase')).code).toBe('BANKRUPT');
    expect((await invokeTool(session, 'end_day')).code).toBe('BANKRUPT');
    expect((await invokeTool(session, 'borrow_operating_line')).code).toBe(
      'BANKRUPT',
    );
    expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
    expect(session.run.state).toBe(terminalState);
  });

  test('registered work-order tools activate and progress an operation', async () => {
    const run = await createRun({ seed: 'wo-progress-seed' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.acres).toBe(40);

    const machineId = session.run.state.machinery.machines[1]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machineId
              ? { ...candidate, condition: 90 }
              : candidate,
          ),
        },
      },
    };
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    const tick = await invokeTool(session, 'end_phase');
    expect(tick.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.progressPct).toBeGreaterThan(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('activation rejects an out-of-service machine', async () => {
    const run = await createRun({ seed: 'broken-machine-activation' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');

    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });

    expect(activated.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(session.run.state.workOrders[0]?.status).toBe('proposed');
  });

  test('activation resumes a weather-paused work order', async () => {
    const run = await createRun({ seed: 'resume-weather-order-test' });
    const session = createSession(run);
    const machineId = session.run.state.machinery.machines[1]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');

    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [{ ...field, trafficable: false }],
      },
    };
    const paused = await invokeTool(session, 'end_phase');
    expect(paused.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('paused_weather');

    const pausedField = session.run.state.fields[0];
    if (pausedField === undefined) throw new Error('missing starting field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [{ ...pausedField, trafficable: true }],
        extendedSystems: {
          ...session.run.state.extendedSystems,
          workWindow: {
            today: {
              yearIndex: session.run.state.clock.yearIndex,
              day: session.run.state.clock.day,
              smokeIndex: 0,
              lightningWindow: false,
              restartDelayHours: 0,
            },
          },
        },
      },
    };
    const resumed = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(resumed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
  });

  test('spot sales use the commercial gate and post cash-basis revenue', async () => {
    const run = await createRun({ seed: 'tool-spot-sale-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { dry_bean: 725 } },
        inventory: [
          {
            id: 'L-DRY-BEAN',
            productId: 'dry_bean',
            quantity: 10,
            unit: 'bu',
            moisturePct: 16,
            valueCents: 4_600,
          },
        ],
      },
    };

    const priced = await invokeTool(session, 'sell_spot', {
      crop: 'dry_bean',
      quantity: 4,
      priceCentsPerUnit: 1_000_000,
    });
    // Caller price marks cannot set the engine-controlled commercial quote.
    expect(priced.code).toBe('INVALID_SALE');
    expect(priced.data).toMatchObject({
      rejectionCode: 'CALLER_PRICING_IGNORED',
      ignoredArgs: ['priceCentsPerUnit'],
      field: 'priceCentsPerUnit',
    });

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'dry_bean',
      quantity: 4,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toEqual({
      marketQuoteCentsPerUnit: 725,
      priceCentsPerUnit: 460,
      effectivePriceCentsPerUnit: 460,
      grade: 'US No. 1',
      mycotoxinRisk: 0,
      mycotoxinSuspect: false,
      grossQuantity: 4,
      paidQuantity: 4,
      scaleShrinkQuantity: 0,
      scaleShrinkPct: 0,
      grossRevenueCents: 1_840,
      marketQuoteUnit: 'bu',
      dryingFeeCents: 0,
      dryingFeeStatus: 'not_required',
      revenueCents: 1_840,
      frictionCents: 1_065,
      netRevenueCents: 775,
      deliveryEnforcementEnabled: false,
    });
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents + 775,
    );
    expect(session.run.state.inventory[0]?.quantity).toBe(6);
    expect(session.run.state.ledger.postings.at(-1)?.memo).toBe(
      'Spot sale friction: dry_bean',
    );
  });

  test('spot elevator sales deduct the provisional fee for wet grain', async () => {
    const run = await createRun({ seed: 'wet-elevator-sale' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-WET-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            moisturePct: 20,
            valueCents: 4_600,
          },
        ],
      },
    };
    const cashBeforeSale = session.run.state.finance.cashCents;

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toEqual({
      marketQuoteCentsPerUnit: 725,
      priceCentsPerUnit: 460,
      effectivePriceCentsPerUnit: 460,
      grade: 'US No. 1',
      mycotoxinRisk: 0,
      mycotoxinSuspect: false,
      grossQuantity: 4,
      paidQuantity: 3.73,
      scaleShrinkQuantity: 0.27,
      scaleShrinkPct: 6.75,
      grossRevenueCents: 1_716,
      marketQuoteUnit: 'bu',
      dryingFeeCents: 120,
      dryingFeeStatus: 'charged',
      revenueCents: 1_596,
      frictionCents: 992,
      netRevenueCents: 604,
      deliveryEnforcementEnabled: false,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale + 604);
    expect(accountBalanceCents(session.run.state.ledger, 'storage')).toBe(120);
    expect(accountBalanceCents(session.run.state.ledger, 'crop_sales')).toBe(
      1_716,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('spot elevator rejects lots above the severe moisture gate', async () => {
    const run = await createRun({ seed: 'severe-elevator-moisture' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-SEVERE-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            moisturePct: 23,
            valueCents: 4_600,
          },
        ],
      },
    };
    const cashBeforeSale = session.run.state.finance.cashCents;

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('ELEVATOR_REJECTED');
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale);
    expect(session.run.state.inventory[0]?.quantity).toBe(10);
  });

  test('spot elevator sales do not infer a fee for unknown moisture', async () => {
    const run = await createRun({ seed: 'unknown-moisture-elevator-sale' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-UNKNOWN-MOISTURE-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            valueCents: 4_600,
          },
        ],
      },
    };

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      grossRevenueCents: 1_840,
      dryingFeeCents: 0,
      dryingFeeStatus: 'unavailable',
      revenueCents: 1_840,
      effectivePriceCentsPerUnit: 460,
      frictionCents: 1_065,
      netRevenueCents: 775,
      deliveryEnforcementEnabled: false,
    });
  });

  test('forward contracts use engine quotes and reject caller-set prices', async () => {
    const run = await createRun({ seed: 'forward-contract-tool' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    expect(offers.data).toMatchObject({
      forwardOffers: expect.arrayContaining([
        expect.objectContaining({
          crop: 'corn',
          buyers: ['spot_elevator', 'coop_contract', 'feed_mill'],
        }),
      ]),
    });

    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
    });

    expect(signed.code).toBe('OK');
    expect(session.run.state.market?.contracts?.[0]).toMatchObject({
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 5,
      unit: 'bu',
      status: 'open',
    });
    const contractCount = session.run.state.market?.contracts?.length ?? 0;
    const spoofed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      priceCents: 1,
    });

    expect(spoofed.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.market?.contracts).toHaveLength(contractCount);

    const unknownBuyer = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'made-up-buyer',
      deliveryDay: 30,
    });
    expect(unknownBuyer.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.market?.contracts).toHaveLength(contractCount);
  });

  test('rejects unbacked ancillary income without changing cash or ledger', async () => {
    const run = await createRun({ seed: 'ancillary-income-exploit' });
    const session = createSession(run);
    const initialPostings = session.run.state.ledger.postings.length;
    const initialCash = session.run.state.finance.cashCents;

    const first = await invokeTool(session, 'record_ancillary_income', {
      amountCents: 500_000_000,
    });
    const second = await invokeTool(session, 'record_ancillary_income', {
      amountCents: 500_000_000,
    });

    expect(first.code).toBe('NO_OFFER');
    expect(second.code).toBe('NO_OFFER');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(initialPostings);
  });

  test('prices machine purchases and sales from the catalog, not caller values', async () => {
    const run = await createRun({ seed: 'machine-price-exploit' });
    const session = createSession(run);
    // The opening fleet already owns a utility tractor; drop it so the
    // catalog-priced purchase below is not a duplicate acquisition.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.filter(
            (machine) => machine.equipmentId !== 'utility_tractor_75',
          ),
        },
      },
    };
    const initialCash = session.run.state.finance.cashCents;

    // A caller-supplied purchase price or resale mark is refused before the
    // handler can honour it: the catalog owns both numbers.
    const forgedPurchase = await invokeTool(session, 'buy_machine', {
      equipmentId: 'utility_tractor_75',
      machineId: 'M-PRICE-TEST',
      costCents: 1,
      resaleValueCents: 900_000_000,
    });
    expect(forgedPurchase.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(initialCash);

    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'utility_tractor_75',
      machineId: 'M-PRICE-TEST',
    });

    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({
      purchaseCostCents: 2_800_000,
      resaleValueCents: 2_800_000,
      ignoredArgs: ['machineId'],
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash - 2_800_000);
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(
      2_800_000,
    );
    const purchasedId = (bought.data as { machineId: string }).machineId;

    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const reserved = reserveWorkOrder(
      createWorkOrder({
        id: 'WO-MACHINE-SALE',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: session.run.state.clock.ticks,
      }),
      purchasedId,
      'W-owner',
    );
    session.run = {
      ...session.run,
      state: { ...session.run.state, workOrders: [reserved] },
    };

    const blockedSale = await invokeTool(session, 'sell_machine', {
      machineId: purchasedId,
    });
    expect(blockedSale.code).toBe('MACHINE_IN_USE');

    session.run = {
      ...session.run,
      state: { ...session.run.state, workOrders: [] },
    };
    // A caller-supplied sale proceeds figure is refused before the handler
    // can honour it; the engine quote is the only price.
    const forgedSale = await invokeTool(session, 'sell_machine', {
      machineId: purchasedId,
      proceedsCents: 900_000_000,
    });
    expect(forgedSale.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.machinery.machines.some(
        (machine) => machine.machineId === purchasedId,
      ),
    ).toBe(true);

    const sold = await invokeTool(session, 'sell_machine', {
      machineId: purchasedId,
    });
    expect(sold.code).toBe('OK');
    // Auction settlement nets the 3% commission and flat transport maths.
    expect(sold.data).toEqual({
      machineId: purchasedId,
      proceedsCents: 2_022_000,
      grossCents: 2_100_000,
      commissionCents: 63_000,
      transportCents: 15_000,
      ageYears: 0,
      bookValueCents: 2_800_000,
      fullConditionValueCents: 2_800_000,
      conditionAppliedCents: 2_800_000,
      gainCents: 0,
      lossCents: 778_000,
      ignoredArgs: [],
    });
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(
      initialCash - 2_800_000 + 2_022_000,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('schedules machine maintenance for Night and exposes service status', async () => {
    const run = await createRun({ seed: 'machine-maintenance-tool' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? {
                  ...candidate,
                  lastServiceEngineHours: (candidate.engineHours ?? 0) - 150,
                }
              : candidate,
          ),
        },
      },
    };

    session.run = endPhase(session.run);
    session.run = endPhase(session.run);
    expect(session.run.state.clock.phase).toBe('evening');

    const scheduled = await invokeTool(session, 'schedule_maintenance', {
      machineId: machine.machineId,
    });
    expect(scheduled.code).toBe('OK');
    expect(scheduled.data).toMatchObject({
      machineId: machine.machineId,
      costCents: expect.any(Number),
      scheduledFor: 'night',
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const status = await invokeTool(session, 'get_machinery_status');
    expect(status.data).toMatchObject({
      machines: expect.arrayContaining([
        expect.objectContaining({
          machineId: machine.machineId,
          outOfService: true,
          maintenanceScheduled: true,
        }),
      ]),
    });

    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.reflectionPhase).toBe(true);
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      ),
    ).toMatchObject({
      condition: 99.8,
      maintenanceScheduled: false,
      outOfService: false,
    });
  });

  test('equipment financing creates a capped, dated term loan', async () => {
    const run = await createRun({ seed: 'equipment-loan-tool' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        // The opening fleet already owns a planter; drop it so the financed
        // purchase below is not a duplicate acquisition.
        machinery: {
          ...session.run.state.machinery,
          operatorQualifiedTiers: ['T2', 'T3'],
          machines: session.run.state.machinery.machines.filter(
            (machine) => machine.equipmentId !== 'planter_8row',
          ),
        },
      },
    };
    const overLimit = await invokeTool(session, 'buy_machine', {
      equipmentId: 'combine_class9',
      machineId: 'M-OVER-LIMIT',
      financed: true,
    });
    expect(overLimit.code).toBe('LOAN_LIMIT_EXCEEDED');
    expect(session.run.state.finance.termLoans).toEqual([]);

    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_8row',
      machineId: 'M-FINANCED',
      financed: true,
    });

    expect(bought.code).toBe('OK');
    const financing = (
      bought.data as {
        financing: {
          loanId: string;
          rateBps: number;
          dueYearIndex: number;
          dueDay: number;
        };
      }
    ).financing;
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
    expect(session.run.state.finance.termLoans).toEqual([
      {
        id: financing.loanId,
        balanceCents: 1_800_000,
        annualInterestBps: financing.rateBps,
        dueYearIndex: financing.dueYearIndex,
        dueDay: financing.dueDay,
      },
    ]);
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      1_800_000,
    );
  });

  test('repair cost is derived from machine condition and free leasing is rejected', async () => {
    const run = await createRun({ seed: 'machine-repair-exploit' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 100,
      costCents: -1_000_000,
    });
    expect(repaired.code).toBe('OK');
    expect(session.run.state.machinery.machines[0]?.condition).toBe(100);
    // Repair is scheduled downtime now: condition is restored at once, but
    // the machine stays down until its ready tick (dealer queue + parts).
    expect(session.run.state.machinery.machines[0]?.outOfService).toBe(true);
    expect(session.run.state.machinery.machines[0]?.readyTick).toBeGreaterThan(
      session.run.state.clock.ticks,
    );
    expect(session.run.state.machinery.machines[0]?.resaleValueCents).toBe(
      realisticResaleValueCents(machine, 100),
    );
    // The dealer charge is struck on the machine's current condition-scaled
    // resale basis, not its full-condition value, so cash and NAV agree.
    expect(accountBalanceCents(session.run.state.ledger, 'repairs')).toBe(
      dealerRepairQuoteCents(machine, 100 - machine.condition, false),
    );

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? {
                  ...candidate,
                  outOfService: true,
                  readyTick: session.run.state.clock.ticks,
                }
              : candidate,
          ),
        },
      },
    };
    const fullConditionRepair = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
    });
    expect(fullConditionRepair.code).toBe('OK');
    expect(session.run.state.machinery.machines[0]?.outOfService).toBe(true);

    const machineCount = session.run.state.machinery.machines.length;
    const leased = await invokeTool(session, 'lease_machine', {
      equipmentId: 'subsoiler',
      machineId: 'M-LEASED',
    });
    expect(leased.code).toBe('OK');
    expect(session.run.state.machinery.machines).toHaveLength(machineCount + 1);
    expect(
      session.run.state.scheduled.filter(
        (scheduledItem) => scheduledItem.kind === 'lease_payment',
      ),
    ).toHaveLength(11);
  });

  test('input orders are prepaid and delivered next morning across year rollover', async () => {
    const run = await createRun({ seed: 'tool-input-order-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 365, phase: 'evening' },
        livestock: [],
      },
    };

    const ordered = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 500,
    });
    expect(ordered.code).toBe('PARTIAL_FILL');
    expect(ordered.data).toMatchObject({
      costCents: 15_390,
      dueYearIndex: 1,
      dueDay: 1,
      productId: 'layer-ration',
      requestedQuantity: 500,
      fulfilledQuantity: 450,
    });
    expect(
      session.run.state.inventory.some((lot) => lot.id.startsWith('L-PO-')),
    ).toBe(false);
    const cashAfterOrder = accountBalanceCents(
      session.run.state.ledger,
      'cash',
    );
    expect(cashAfterOrder).toBe(run.state.finance.cashCents - 15_390);

    const delivered = await invokeTool(session, 'advance_one_day');
    expect(delivered.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
    });
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      productId: 'layer-ration',
      quantity: 450,
      unit: 'kg',
      valueCents: 15_390,
    });
    expect(session.run.state.scheduled).toHaveLength(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'prepaid_expenses'),
    ).toBe(0);
    const receipt = session.run.state.ledger.postings.find((posting) =>
      posting.memo.startsWith('Receive input order'),
    );
    expect(receipt?.entries).toEqual([
      { accountId: 'inventory', direction: 'debit', amountCents: 15_390 },
      {
        accountId: 'prepaid_expenses',
        direction: 'credit',
        amountCents: 15_390,
      },
    ]);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('input orders reject unsupported delivery and unaffordable quantities', async () => {
    const run = await createRun({ seed: 'tool-input-order-validation-test' });
    const session = createSession(run);

    // feed_mill now offers next-morning delivery, so a category mismatch
    // (hatchery does not sell feed) is the unsupported-supplier case.
    const unsupported = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 500,
      supplier: 'hatchery',
    });
    expect(unsupported.code).toBe('VALIDATION_ERROR');

    const unaffordable = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 1_000_000,
    });
    expect(unaffordable.code).toBe('INSUFFICIENT_FUNDS');
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
    expect(session.run.state.scheduled).toHaveLength(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('livestock products are collected and sold at catalog prices only', async () => {
    const run = await createRun({ seed: 'tool-livestock-product-test' });
    const session = createSession(run);
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('missing starting herd');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [{ ...herd, productUnits: 51.75 }],
      },
    };

    const collected = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: herd.id,
      product: 'eggs',
    });
    expect(collected.code).toBe('OK');
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      productId: 'eggs',
      quantity: 51,
      unit: 'egg',
      valueCents: 1_360,
    });
    expect(session.run.state.livestock[0]?.productUnits).toBeCloseTo(0.75);

    const rejectedPrice = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      qty: 51,
      priceCents: 1,
    });
    expect(rejectedPrice.code).toBe('INVALID_SALE');

    const cashBeforeSale = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      qty: 51,
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerUnit: 320,
      priceUnit: 'dozen',
      revenueCents: 1_406,
      frictionCents: 4,
      netRevenueCents: 1_402,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale + 1_402);
    expect(session.run.state.inventory.at(-1)?.quantity).toBe(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'livestock_sales'),
    ).toBe(1_406);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('planting completion establishes a catalog-backed crop stand', async () => {
    const run = await createRun({ seed: 'crop-plant-tool-test' });
    const session = createSession(run);
    const tractorId = session.run.state.machinery.machines[1]?.machineId;
    if (tractorId === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 60,
        },
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === tractorId
              ? { ...candidate, condition: 90 }
              : candidate,
          ),
        },
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-SEED-CORN',
            productId: 'seed-corn',
            quantity: 1_340_000,
            unit: 'seeds',
            valueCents: 100_000,
          },
        ],
      },
    };
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: tractorId,
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');
    const proposed = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: tractorId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    const seedCostCents = accountBalanceCents(session.run.state.ledger, 'seed');
    expect(seedCostCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
    expect(session.run.state.workOrders[0]?.effectData).toMatchObject({
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 1_340_000,
      populationFactor: 1,
    });
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }
    expect(session.run.state.workOrders[0]?.status).toBe('complete');
    expect(session.run.state.fields[0]?.cropStand).toMatchObject({
      cropId: 'corn',
      plantingYear: 0,
    });
    expect(
      session.run.state.fields[0]?.cropStand?.populationFactor,
    ).toBeGreaterThan(0);
    expect(
      session.run.state.fields[0]?.cropStand?.populationFactor,
    ).toBeLessThanOrEqual(1);
    expect(typeof session.run.state.fields[0]?.cropStand?.stage).toBe('string');
    const observed = await invokeTool(session, 'get_fields');
    const observedField = (observed.data as Array<Record<string, unknown>>)[0];
    expect(observedField?.['cropStand']).not.toHaveProperty(
      'cumulativeQuality',
    );
  });

  test('plants alfalfa with a perennial valuation and per-cut yield', async () => {
    const run = await createRun({ seed: 'alfalfa-plant-tool-test' });
    const session = createSession(run);
    const tractorId = session.run.state.machinery.machines[1]?.machineId;
    if (tractorId === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 60 },
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === tractorId
              ? { ...candidate, condition: 90 }
              : candidate,
          ),
        },
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-SEED-ALFALFA',
            productId: 'seed-alfalfa',
            quantity: 700,
            unit: 'lb',
            valueCents: 480_000,
          },
        ],
      },
    };
    const configured = await invokeTool(session, 'configure_machine', {
      machineId: tractorId,
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    expect(configured.code).toBe('OK');

    const proposed = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'alfalfa',
      seed_units: 700,
      machine_id: tractorId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }

    expect(session.run.state.fields[0]?.cropStand).toMatchObject({
      cropId: 'alfalfa',
      valuation: {
        kind: 'perennial',
        expectedCutsPerYear: 4,
        standLifeYears: 4,
      },
    });
    expect(
      session.run.state.fields[0]?.cropStand?.yieldPotentialPerAcre,
    ).toBeGreaterThan(0);
    expect(accountBalanceCents(session.run.state.ledger, 'seed')).toBe(480_000);
  });

  test('mature harvest completion creates deterministic inventory with its crop report', async () => {
    const run = await createRun({ seed: 'crop-harvest-tool-test' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const soilUptakeKgHa = {
      nitrogenKgHa: 180,
      phosphorusKgHa: 40,
      potassiumKgHa: 60,
    };
    const soilAfterUptake = applyNutrientFlux(
      applyNutrients(field.soil, {
        nitrogenKgHa: 500,
        phosphorusKgHa: 500,
        potassiumKgHa: 500,
      }),
      { applied: {}, cropUptake: soilUptakeKgHa, losses: {} },
    );
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1000,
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
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1000,
      cumulativeQuality: 0.8,
      dailyQuality: 0.8,
      biologicalYieldPerAcre: 160,
      soilNutrientUptakeKgHa: soilUptakeKgHa,
    };
    const machineId = session.run.state.machinery.machines[3]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 60,
        },
        machinery: {
          ...session.run.state.machinery,
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machineId
              ? { ...candidate, condition: 90 }
              : candidate,
          ),
        },
        fields: [{ ...field, soil: soilAfterUptake, cropStand }],
      },
    };
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'corn_header_8row',
      operation: 'harvest',
    });
    expect(configured.code).toBe('OK');

    const proposed = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }
    expect(session.run.state.workOrders[0]?.status).toBe('complete');
    expect(session.run.state.fields[0]?.cropStand).toBeUndefined();
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      id: 'L-WO-001',
      productId: 'corn',
      // Moisture coupling: 24% moisture versus 15% safe gives
      // 2 + 9 * 0.4 = 5.6 points of harvest loss (160 -> 151.04 bu/ac).
      quantity: 6_042,
      unit: 'bu',
      moisturePct: 24,
      valueCents: 2_779_320,
      harvestReport: {
        yieldPotentialPerAcre: 200,
        biologicalYieldPerAcre: 160,
        harvestedYieldPerAcre: 151.04,
        cumulativeDailyQuality: 0.8,
      },
    });
  });

  test('activation queues work when configured machine capacity is full', async () => {
    const run = await createRun({ seed: 'tool-capacity-test' });
    const session = createSession(run);
    const firstWorker = {
      id: 'W-002',
      role: 'tractor_operator',
      skill: 1,
      hourlyWageCents: 2_500,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        labour: { workers: [firstWorker], wagesPayableCents: 0 },
        workerSeams: [
          { workerId: firstWorker.id, specialty: 'machine_operator' },
        ],
        extendedSystems: {
          ...session.run.state.extendedSystems,
          labourCompliance: {
            ...(session.run.state.extendedSystems?.labourCompliance ?? {
              filings: [],
            }),
            ppe: [{ ppeId: 'gloves', quantity: 2 }],
          },
        },
        machinery: {
          ...session.run.state.machinery,
          machines: [
            ...session.run.state.machinery.machines.map((candidate) =>
              candidate.machineId === 'row_crop_tractor_150'
                ? { ...candidate, condition: 90 }
                : candidate,
            ),
            {
              machineId: 'M-TILL-2',
              equipmentId: 'row_crop_tractor_150',
              condition: 90,
              engineHours: 0,
              lastServiceEngineHours: 0,
              fullConditionValueCents: 3_800_000,
              resaleValueCents: 3_800_000,
              fuelTankL: 250,
              fuelCapacityL: 250,
            } as never,
            {
              machineId: 'M-PLOW-2',
              equipmentId: 'field_cultivator_15ft',
              condition: 90,
              engineHours: 0,
              lastServiceEngineHours: 0,
              fullConditionValueCents: 2_400_000,
              resaleValueCents: 2_400_000,
            } as never,
          ],
        },
      },
    };

    const first = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const second = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');

    const machines = session.run.state.machinery.machines;
    const firstMachine = machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    const secondMachine = machines.find(
      (candidate) => candidate.machineId === 'M-TILL-2',
    );
    if (firstMachine === undefined || secondMachine === undefined) {
      throw new Error('missing starting machines');
    }
    const firstConfigured = await invokeTool(session, 'configure_machine', {
      machineId: firstMachine.machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(firstConfigured.code).toBe('OK');
    const secondConfigured = await invokeTool(session, 'configure_machine', {
      machineId: secondMachine.machineId,
      attachmentId: 'M-PLOW-2',
      operation: 'till',
    });
    expect(secondConfigured.code).toBe('OK');
    const firstActivation = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: firstMachine.machineId,
      operatorId: 'W-owner',
    });
    const secondActivation = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: secondMachine.machineId,
      operatorId: 'W-002',
    });

    expect(firstActivation.code).toBe('OK');
    expect(secondActivation.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[1]).toMatchObject({
      status: 'active',
      machineId: secondMachine.machineId,
      operatorId: 'W-002',
      pausedReason: null,
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(applyNutrientFlux).not.toBeAny();
expectTypeOf(applyNutrients).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(availableTools).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
