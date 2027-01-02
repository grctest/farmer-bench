/** Acceptance regressions for the final finance schema, alias and deadline findings. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { fsaPaymentReadout } from '../../src/farmbench/engine/fsa.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const schemas = new Map(
  exportToolSchemas().map((entry) => [
    entry.name,
    new Set(
      Object.keys(
        (entry.inputSchema['properties'] ?? {}) as Record<string, unknown>,
      ),
    ),
  ]),
);

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function at(day: number): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, clock: { ...base.clock, day } };
}

// @lat: [[tests/unit#Final finance schema, aliases and deadlines]]
describe('final finance: provider schema parity', () => {
  test('every audited handler key is expressible on the exported schema', () => {
    const expected: Readonly<Record<string, readonly string[]>> = {
      borrow_operating_line: ['consent', 'amountCents'],
      get_credit_status: ['amount', 'rating', 'whatIf'],
      file_lender_package: ['documents', 'projectionArtifactId'],
      clear_supplier_hold: ['all', 'reinstate'],
      apply_grant: ['programId', 'answers', 'approved', 'strict'],
      enroll_ecosystem_market_season: ['recordId', 'measurementUncertaintyPct'],
      sample_lot: ['contractKind', 'lotId'],
      settle_specialty_contract: [
        'diversion',
        'priceCentsPerUnit',
        'feedPriceCentsPerBu',
        'maltingPriceCentsPerBu',
      ],
      get_quality_schedule: ['cumulativeQuality', 'cropId'],
      get_cull_quote: ['avgWeightKg', 'herdId'],
      open_negotiation: ['reserve', 'profileId'],
      settle_negotiated_sale: ['priceCents', 'sessionId'],
      open_option: ['side', 'positionId', 'quantity', 'strikeCentsPerUnit'],
      settle_option: ['underlyingPriceCents', 'positionId', 'exercise'],
    };
    for (const [tool, keys] of Object.entries(expected)) {
      const properties = schemas.get(tool);
      expect(properties, `schema:${tool}`).toBeDefined();
      for (const key of keys) {
        expect(properties?.has(key), `${tool}.${key}`).toBe(true);
      }
    }
  });

  test('the advertised enabling tool resolves to a registered tool', () => {
    const result = findTool('get_contract_settlement')!.invoke(at(1), {}, {});
    const rows = dataOf(result)['settlements'] as readonly {
      readonly enablingTool: string;
    }[];
    expect(rows.length).toBeGreaterThanOrEqual(0);
    for (const row of rows) {
      expect(row.enablingTool).not.toBe('settle_forward_contract');
      expect(findTool(row.enablingTool)?.name).toBe(row.enablingTool);
    }
  });
});

describe('final finance: documented aliases and opener', () => {
  test('prompt-cited collateral aliases forward to the canonical handlers', () => {
    const pledge = findTool('record_collateral_pledge');
    const release = findTool('record_lien_release');
    expect(pledge?.name).toBe('record_collateral_pledge');
    expect(release?.name).toBe('record_lien_release');
    const missing = findTool('pledge_collateral')!.invoke(at(1), {}, {});
    const alias = pledge!.invoke(at(1), {}, {});
    expect(alias.code).toBe(missing.code);
    expect(dataOf(alias)['reason']).toBe(dataOf(missing)['reason']);
  });

  test('credit status names request_credit as the single loan opener', () => {
    const result = findTool('get_credit_status')!.invoke(at(1), {}, {});
    expect(dataOf(result)['enablingTool']).toBe('request_credit');
    expect(dataOf(result)['primePct']).toBeTypeOf('number');
    expect(dataOf(result)['nextDue']).toBeDefined();
  });
});

describe('final finance: named deadlines and signup window', () => {
  test('loan, covenant, option and futures terms reach the obligations readout', () => {
    const base = at(260);
    const state = {
      ...base,
      finance: {
        ...base.finance,
        termLoans: [
          {
            id: 'TL-TEST',
            balanceCents: 1000,
            annualInterestBps: 0,
            dueYearIndex: base.clock.yearIndex,
            dueDay: 265,
          },
        ],
      },
      options: {
        positions: [
          {
            id: 'OPT-TEST',
            underlyingCropId: 'corn',
            kind: 'call',
            side: 'long',
            quantity: 1,
            unit: 'bu',
            strikeCentsPerUnit: 400,
            premiumCentsPerUnit: 10,
            openedYearIndex: base.clock.yearIndex,
            openedDay: 1,
            expiresYearIndex: base.clock.yearIndex,
            expiresDay: 305,
            status: 'open',
          },
        ],
      },
      market: {
        ...base.market,
        positions: [
          {
            id: 'FUT-TEST',
            crop: 'corn',
            expiryDay: 310,
            expiryYearIndex: base.clock.yearIndex,
            quantityBu: 100,
            side: 'long',
            entryPriceCents: 400,
            marginCents: 1000,
          },
        ],
      } as unknown as FarmState['market'],
    } as unknown as FarmState;
    const result = findTool('get_upcoming_obligations')!.invoke(
      state,
      { horizonDays: 60 },
      {},
    );
    const deadlines = dataOf(result)['deadlines'] as readonly {
      readonly id: string;
      readonly enablingTool: string;
    }[];
    const byId = new Map(deadlines.map((entry) => [entry.id, entry]));
    expect(byId.get('lender:covenant:0')?.enablingTool).toBe(
      'get_lender_status',
    );
    expect(byId.get('lender:line:0')?.enablingTool).toBe('get_lender_status');
    expect(byId.get('term_loan:due:TL-TEST')?.enablingTool).toBe(
      'repay_term_loan',
    );
    expect(byId.get('option:expiry:OPT-TEST')?.enablingTool).toBe(
      'settle_option',
    );
    expect(byId.get('futures:expiry:FUT-TEST')?.enablingTool).toBe(
      'close_position',
    );
    for (const entry of deadlines) {
      expect(findTool(entry.enablingTool)?.name).toBe(entry.enablingTool);
    }
  });

  test('the signup window is enforced without a strict opt-in flag', () => {
    const rejection = findTool('apply_grant')!.invoke(
      at(100),
      { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn' } },
      { catalog, seed: 'final-finance' },
    );
    expect(rejection.code).toBe('DEADLINE_PASSED');
    expect(dataOf(rejection)['signupWindowOpen']).toBe(false);
    expect(dataOf(rejection)['signupStartDay']).toBe(200);
    expect(
      fsaPaymentReadout(at(1), { crop: 'corn' }).signupWindowUnenforced,
    ).toBe(false);
    const inWindow = findTool('apply_grant')!.invoke(
      at(259),
      { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn' } },
      { catalog, seed: 'final-finance' },
    );
    expect(inWindow.code).toBe('OK');
    expect(dataOf(inWindow)['signupBasis']).toBe(true);
  });

  test('program observation derives eligibility, deadlines and CRP terms', () => {
    const base = at(1);
    const state: FarmState = {
      ...base,
      programsState: {
        applications: ['arc_plc:PLC:corn', 'crp:home_place_40'],
        funds: {},
      },
    };
    const result = findTool('get_programs')!.invoke(state, {}, { catalog });
    const programs = dataOf(result)['programs'] as readonly Record<
      string,
      unknown
    >[];
    const fsa = programs.find((entry) => entry['programId'] === 'arc_plc');
    const crp = programs.find((entry) => entry['programId'] === 'crp');
    if (fsa === undefined || crp === undefined) {
      throw new Error('missing FSA or CRP readout');
    }
    expect((fsa['deadlines'] as readonly unknown[]).length).toBe(3);
    expect(fsa['payment']).toBeDefined();
    expect(crp['paymentMonth']).toBe(10);
    expect(crp['contractLengthYears']).toMatchObject({ min: 10, max: 15 });
    expect(crp['enablingTool']).toBe('enroll_crp');
  });
});

describe('final finance: prompt corrections', () => {
  test('the dryer prompt no longer cites invented effect rates', () => {
    const text = readFileSync(
      new URL(
        '../../plan-prompt/automation-06-grain-dryer-controller.md',
        import.meta.url,
      ),
      'utf8',
    );
    expect(text).not.toContain('0.5%/night');
    expect(text).not.toContain('1¢/bu-point');
    expect(text).toContain('AUTO_DRYER_TARGET_MOISTURE_PCT');
    expect(text).toContain('fuelDeliveryCostCents');
  });

  test('the lien prompt uses the verified call-site count and alias names', () => {
    const text = readFileSync(
      new URL(
        '../../plan-prompt/finance-07-collateral-lien.md',
        import.meta.url,
      ),
      'utf8',
    );
    expect(text).not.toContain('at 17 call sites');
    expect(text).toContain('record_collateral_pledge');
    expect(text).toContain('record_lien_release');
  });
});
