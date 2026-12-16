/** v3 cross-file implementation regressions for owned finance/engine/tool fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { agAssessmentCentsPerAcre } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { borrowingBaseFromState } from '../../../src/farmbench/engine/lender.ts';
import { PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR } from '../../../src/farmbench/engine/property-tax.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { ELEVATOR_RECEIVING_STRUCTURE_ID } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  revalidateSupplyShockExposure,
  supplyShockPriceMultiplier,
} from '../../../src/farmbench/engine/supply-shocks.ts';
import { TAX_FILING_WINDOW_START_DAY } from '../../../src/farmbench/engine/tax.ts';

// @lat: [[unit-engine#Engine unit tests#v3-crossfile-impl]]
const catalog = await loadCatalogBundle();

describe('v3 cross-file: finance tools are state-derived', () => {
  test('get_fsa_payment agrees with the canonical readout', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { fsaPaymentReadout } = await import(
      '../../../src/farmbench/engine/fsa.ts'
    );
    const { financeToolEntries } = await import(
      '../../../src/farmbench/tools/registry/finance.ts'
    );
    const { acreageReportKey } = await import(
      '../../../src/farmbench/engine/programs.ts'
    );
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      programs: {
        ...base.programs,
        baseAcres: { ...base.programs.baseAcres, corn: 40 },
        aph: { ...base.programs.aph, corn: 180 },
      },
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 40 }),
        ],
        funds: {},
      },
      clock: { ...base.clock, day: 10, yearIndex: 0 },
    } as typeof base;
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_fsa_payment',
    );
    expect(entry).toBeDefined();
    const result = entry!.tool.invoke(state, {
      programId: 'arc_plc',
      crop: 'corn',
    });
    expect(result.code).toBe('OK');
    const expected = fsaPaymentReadout(state, { crop: 'corn' });
    const data = result.data as Record<string, unknown>;
    expect(data['paymentCents']).toBe(expected.paymentCents);
    expect(data['plantedSource']).toBe(expected.plantedSource);
    expect(data['plantedAcres']).toBe(40);
  });

  test('get_fsa_payment maps spot-check result codes', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { financeToolEntries } = await import(
      '../../../src/farmbench/tools/registry/finance.ts'
    );
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      programsState: {
        applications: ['arc_plc:PLC:corn'],
        funds: {},
      },
    } as typeof base;
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_fsa_payment',
    );
    const result = entry!.tool.invoke(state, {
      programId: 'arc_plc',
      crop: 'corn',
      spotCheck: true,
    });
    expect(result.code).toBe('ACREAGE_REPORT_MISSING');
  });

  test('get_lender_status seeds base, package and day from state', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { financeToolEntries } = await import(
      '../../../src/farmbench/tools/registry/finance.ts'
    );
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 10 },
      programsState: {
        applications: [
          'lender_doc:balance_sheet',
          'lender_doc:cash_flow_projection:C-1',
          'lender_doc:prior_year_tax_return',
          'lender_doc:insurance_proof',
          'lender_doc:lease_copies',
          'lender_doc:crop_plan',
        ],
        funds: {},
      },
    } as typeof base;
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'get_lender_status',
    );
    expect(entry).toBeDefined();
    const result = entry!.tool.invoke(state, {});
    const data = result.data as Record<string, unknown>;
    expect(data['borrowingBaseCents']).toBe(borrowingBaseFromState(state));
    expect(data['navCents']).toBe(Math.max(0, computeNav(state).total));
    expect((data['package'] as { complete: boolean }).complete).toBe(true);
    expect(data['filedDocuments']).toHaveLength(6);
    expect(data['whatIf']).toBe(false);
    const whatIf = entry!.tool.invoke(state, {
      whatIf: true,
      receivablesCents: 100_000,
      inventoryCents: 0,
      haircutPct: 0,
    });
    expect((whatIf.data as Record<string, unknown>)['borrowingBaseCents']).toBe(
      100_000,
    );
    expect((whatIf.data as Record<string, unknown>)['whatIf']).toBe(true);
  });

  test('file_tax_return ignores phantom expensing and reports violations', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { stateDerivedTaxPosition } = await import(
      '../../../src/farmbench/engine/tax.ts'
    );
    const { financeToolEntries } = await import(
      '../../../src/farmbench/tools/registry/finance.ts'
    );
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: TAX_FILING_WINDOW_START_DAY },
    };
    const entry = financeToolEntries.find(
      (candidate) => candidate.tool.name === 'file_tax_return',
    );
    expect(entry).toBeDefined();
    const result = entry!.tool.invoke(state, {
      incomeCents: 20_000_000,
      deductionsCents: 20_000,
      expensingLimitCents: 122_000_000,
      assetCostCents: 20_000_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['taxDueCents']).toBe(
      stateDerivedTaxPosition(state).taxDueCents,
    );
    expect(data['violations']).toContain('BASIS_NOT_RECORDED');
    expect(data['violations']).toContain('UNSUPPORTED_DEDUCTIONS');
    expect(data['unsupportedDeductionsCents']).toBe(20_000);
    expect(data['unsupportedPenaltyCents']).toBe(5_000);
  });
});

describe('v3 cross-file: engine helpers', () => {
  test('property tax uses the calibrated assessment rate', () => {
    expect(PROVISIONAL_LAND_PROPERTY_TAX_CENTS_PER_ACRE_YEAR).toBe(
      agAssessmentCentsPerAcre(),
    );
  });

  test('value-added chain is published in the catalog', async () => {
    expect(
      catalog.chains?.chains.some((chain) => chain.id === 'value-added'),
    ).toBe(true);
  });

  test('hauled lot uses the canonical elevator structure id', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { applyHaulWorkOrder } = await import(
      '../../../src/farmbench/engine/crop-haul.ts'
    );
    const { assertStateInvariants } = await import(
      '../../../src/farmbench/engine/state/invariants.ts'
    );
    const state = buildStartingState(catalog);
    const lot = {
      id: 'L-HAUL-TEST',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 100_000,
    };
    const hauled = applyHaulWorkOrder(
      { ...state, inventory: [lot, ...state.inventory] },
      { id: 'WO-HAUL-TEST' } as never,
      { kind: 'haul_grain', lotId: lot.id, bushels: 100 } as never,
      state.clock,
    );
    const elevatorLot = hauled.inventory.find((item) =>
      item.id.includes('ELEV'),
    );
    expect(elevatorLot?.storageStructureId).toBe(
      ELEVATOR_RECEIVING_STRUCTURE_ID,
    );
    expect(() => assertStateInvariants(hauled)).not.toThrow();
  });

  test('fuel delivery orders are rationed with a refund and FUEL_RATIONED notice', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      scheduled: [
        {
          id: 'FUEL-TEST-1',
          kind: 'fuel_delivery',
          dueDay: 20,
          dueYearIndex: 0,
          productId: 'diesel',
          quantity: 100,
          unit: 'L',
          inventoryLotId: 'L-FUEL-TEST',
          amountCents: 13_500,
          supplierId: 'fuel-depot',
        },
      ],
    } as typeof base;
    const result = revalidateSupplyShockExposure({
      state,
      clock: base.clock,
      active: [
        {
          id: 'SHOCK-1',
          shockId: 'shock-fuel-rationing',
          category: 'fuel',
          status: 'active',
          startedYearIndex: 0,
          startedDay: 1,
          expiresYearIndex: 0,
          expiresDay: 30,
          severity: 0.5,
          priceMultiplier: 1.5,
          rationingPct: 60,
          substitutes: [],
        },
      ],
      started: [
        {
          id: 'SHOCK-1',
          shockId: 'shock-fuel-rationing',
          category: 'fuel',
          status: 'active',
          startedYearIndex: 0,
          startedDay: 1,
          expiresYearIndex: 0,
          expiresDay: 30,
          severity: 0.5,
          priceMultiplier: 1.5,
          rationingPct: 60,
          substitutes: [],
        },
      ],
      products: catalog.products,
    });
    expect(result.adjustedOrderIds).toContain('FUEL-TEST-1');
    const adjusted = result.state.scheduled.find(
      (item) => item.id === 'FUEL-TEST-1',
    );
    expect(adjusted?.quantity).toBe(60);
    expect(result.state.notices.some((n) => n.code === 'FUEL_RATIONED')).toBe(
      true,
    );
  });

  test('scheduler fuel cost scales with an active fuel shock', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { postWorkOrderCosts } = await import(
      '../../../src/farmbench/engine/scheduler/index.ts'
    );
    const { accountBalanceCents } = await import(
      '../../../src/farmbench/engine/ledger.ts'
    );
    const base = buildStartingState(catalog);
    const order = { id: 'WO-FUEL-TEST' } as never;
    const plain = postWorkOrderCosts(base, order, 12, 0);
    const shocked = postWorkOrderCosts(
      {
        ...base,
        supplyShocks: {
          records: [
            {
              id: 'SHOCK-1',
              shockId: 'shock-fuel-rationing',
              category: 'fuel',
              status: 'active',
              startedYearIndex: 0,
              startedDay: 1,
              expiresYearIndex: 0,
              expiresDay: 30,
              severity: 0.5,
              priceMultiplier: 2,
              rationingPct: 100,
              substitutes: [],
            },
          ],
          lastUpdateYearIndex: 0,
          lastUpdateDay: 1,
        },
      },
      order,
      12,
      0,
    );
    expect(accountBalanceCents(shocked.ledger, 'fuel')).toBeGreaterThan(
      accountBalanceCents(plain.ledger, 'fuel'),
    );
    expect(
      supplyShockPriceMultiplier(
        [
          {
            id: 'S',
            shockId: 'shock-fuel-rationing',
            category: 'fuel',
            status: 'active',
            startedYearIndex: 0,
            startedDay: 1,
            expiresYearIndex: 0,
            expiresDay: 2,
            severity: 1,
            priceMultiplier: 2,
            rationingPct: 100,
            substitutes: [],
          },
        ],
        'fuel',
        'diesel',
      ),
    ).toBe(2);
  });

  test('lease notice day is aligned with the lease engine constant', async () => {
    const { leaseNoticeRequiredDay, missedNoticeRecurrenceDay } = await import(
      '../../../src/farmbench/engine/leases.ts'
    );
    const { LEASE_NOTICE_DAY } = await import(
      '../../../src/farmbench/engine/lease-engine.ts'
    );
    expect(leaseNoticeRequiredDay()).toBe(LEASE_NOTICE_DAY);
    expect(missedNoticeRecurrenceDay(365)).toBe(185);
  });

  test('labour compliance follow-up is a fixed charge', async () => {
    const { labourFollowUpPenaltyCents, LABOUR_FILING_REQUIREMENTS } =
      await import('../../../src/farmbench/engine/labour-compliance.ts');
    const requirement = LABOUR_FILING_REQUIREMENTS[0];
    if (requirement === undefined) throw new TypeError('no filing requirement');
    const followUp = labourFollowUpPenaltyCents(requirement);
    expect(followUp).toBe(requirement.dailyPenaltyCents * 2);
    expect(followUp).toBeLessThan(requirement.penaltyCapCents);
  });

  test('generator availability needs a serviceable asset', async () => {
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const { powerAvailable } = await import(
      '../../../src/farmbench/engine/power-system.ts'
    );
    const base = buildStartingState(catalog);
    const power = {
      gridUp: false,
      generatorKw: 10,
      generatorFuelL: 100,
      autoTransfer: true,
      outageDaysRemaining: 3,
    };
    const assets = [
      {
        id: 'AUTO-GEN-1',
        kind: 'generator_auto_transfer',
        conditionPct: 0,
        installedYearIndex: 0,
        installedDay: 1,
        wearPerUsePct: 1,
        serviceCostCents: 100,
      },
    ];
    const withoutCondition = {
      ...base,
      extendedSystems: { power, automationAssets: { assets } },
    } as typeof base;
    expect(powerAvailable(withoutCondition)).toBe(false);
    const serviced = {
      ...withoutCondition,
      extendedSystems: {
        ...withoutCondition.extendedSystems,
        automationAssets: {
          assets: [{ ...assets[0], conditionPct: 100 }],
        },
      },
    } as typeof base;
    expect(powerAvailable(serviced)).toBe(true);
  });
});
