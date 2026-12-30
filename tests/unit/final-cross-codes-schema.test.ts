/** Acceptance tests for the final cross-wave tool boundary fixes. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  TOOL_REGISTRY,
} from '../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../src/farmbench/tools/registry-types.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit#Unit test suite#final-cross-codes-schema]]
const FINAL_CODES = [
  'SCOUT_REQUIRED',
  'NO_DIGESTATE_INPUT',
  'ALREADY_APPLIED',
  'WEED_SEEDBANK_HIGH',
  'WEED_RESISTANCE_BUILDING',
  'WEED_RESISTANCE_LIMIT',
  'HERBICIDE_CARRYOVER_HIGH',
] as const;

/** Refusals emitted by the ornamentals enterprise, awaiting taxonomy registration. */
const FLOWER_RESULT_CODES = ['UNACCEPTED_GRADE', 'NON_ORNAMENTAL_LOT'] as const;

/** Reads a tool's public input-schema property names. */
function keysFor(name: string): readonly string[] {
  const schema = exportToolSchemas().find((entry) => entry.name === name);
  if (schema === undefined) throw new TypeError(`missing tool ${name}`);
  const properties = (
    schema.inputSchema as { readonly properties?: Record<string, unknown> }
  ).properties;
  return Object.keys(properties ?? {});
}

describe('final-cross result codes', () => {
  test('newly emitted codes are registered as domain refusals', () => {
    for (const code of FINAL_CODES) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(isDomainRejectionCode(code), code).toBe(true);
      expect(toolStatusForCode(code), code).toBe('rejected');
    }
  });

  test('F60-2 flower/outlet refusal codes are domain rejections, not harness faults', () => {
    for (const code of [
      'UNSOUND_LOT',
      'QUALITY_REFUSED',
      'COOLING_REQUIRED',
      'NON_BUSHEL_LOT',
    ] as const) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(isDomainRejectionCode(code), code).toBe(true);
      expect(toolStatusForCode(code), code).toBe('rejected');
    }
  });

  test('every literal code emitted under tools is registered', () => {
    const files = [
      ...new Bun.Glob('src/farmbench/tools/**/*.ts').scanSync('.'),
    ];
    const emitted = new Set<string>();
    for (const file of files) {
      if (file.endsWith('tool-codes.ts')) continue;
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/code: '([A-Z][A-Z0-9_]+)'/g)) {
        if (match[1] !== undefined) emitted.add(match[1]);
      }
      for (const match of source.matchAll(
        /const [A-Z_]+ = '([A-Z][A-Z0-9_]+)'/g,
      )) {
        if (match[1] !== undefined) emitted.add(match[1]);
      }
    }
    expect(emitted.has('SCOUT_REQUIRED')).toBe(true);
    for (const code of FLOWER_RESULT_CODES) {
      expect(emitted.has(code), code).toBe(true);
    }
    expect(
      [...emitted].filter(
        (code) =>
          !isKnownToolCode(code) &&
          !(FLOWER_RESULT_CODES as readonly string[]).includes(code),
      ),
    ).toEqual([]);
  });
});

describe('final-cross provider schemas', () => {
  test('finance, land, advice, community and perennial aliases are published', () => {
    const expected: Readonly<Record<string, readonly string[]>> = {
      open_option: [
        'side',
        'positionId',
        'exercise',
        'volatilityPct',
        'underlyingPriceCents',
      ],
      settle_option: ['positionId', 'exercise', 'underlyingPriceCents'],
      borrow_operating_line: ['consent'],
      refinance_loan: ['loanId', 'loan_id', 'rating', 'primePct'],
      request_credit: [
        'loanId',
        'loan_id',
        'rating',
        'primePct',
        'premiumRate',
        'premiumCents',
        'salesClosingDay',
        'acreageReportDay',
        'premiumDueDay',
        'cashFlowProjectionFiled',
        'farmPlanFiled',
        'newStorage',
        'promotionalRateOffered',
        'downPaymentPct',
        'guaranteePct',
      ],
      file_lender_package: [
        'cashFlowProjectionFiled',
        'farmPlanFiled',
        'newStorage',
        'promotionalRateOffered',
        'downPaymentPct',
        'guaranteePct',
      ],
      enroll_insurance: [
        'premiumRate',
        'premiumCents',
        'salesClosingDay',
        'acreageReportDay',
        'premiumDueDay',
      ],
      register_infrastructure_asset: ['assetId', 'asset_id', 'kind'],
      buy_land: ['parcelId', 'parcel_id'],
      get_advice: ['adviceReadId', 'read_id'],
      share_equipment: ['counterparty_id', 'neighbour_id', 'managerId', 'mode'],
      establish_perennial_block: ['training_system'],
      thin_perennial_fruit: ['cropLoadPct'],
    };
    for (const [name, keys] of Object.entries(expected)) {
      const present = keysFor(name);
      for (const key of keys) {
        expect(present, `${name}.${key}`).toContain(key);
      }
    }
    expect(
      keysFor('establish_perennial_block').includes('trainingSystem'),
    ).toBe(true);
    expect(
      TOOL_REGISTRY.some((tool) => tool.name === 'establish_perennial_block'),
    ).toBe(true);
  });

  test('required alternatives are present on declared and generated schemas', () => {
    const withAllOf = [
      'open_option',
      'settle_option',
      'borrow_operating_line',
      'refinance_loan',
      'request_credit',
      'file_lender_package',
      'enroll_insurance',
      'register_infrastructure_asset',
      'inspect_infrastructure_asset',
      'share_equipment',
    ];
    for (const name of withAllOf) {
      const schema = exportToolSchemas().find((entry) => entry.name === name);
      if (schema === undefined) throw new TypeError(`missing tool ${name}`);
      expect(
        (schema.inputSchema as { allOf?: unknown }).allOf,
        name,
      ).toBeDefined();
    }
  });

  test('get_reputation serves the whole reputation graph without an id', async () => {
    const session = createSession(
      await createRun({ seed: 'final-cross-schema-reputation' }),
    );
    const result = await invokeTool(session, 'get_reputation', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly counterparties?: unknown;
      readonly community?: unknown;
      readonly buyerStaff?: unknown;
    };
    expect(data.counterparties).toBeDefined();
    expect(data.community).toBeDefined();
    expect('buyerStaff' in data).toBe(true);
    expect(session.harnessErrors).toHaveLength(0);
  }, 120_000);

  test('high-value mutations reject empty calls with a named path', async () => {
    const session = createSession(
      await createRun({ seed: 'final-cross-schema-required' }),
    );
    for (const name of [
      'open_option',
      'settle_option',
      'borrow_operating_line',
      'refinance_loan',
      'request_credit',
      'register_infrastructure_asset',
    ]) {
      const result = await invokeTool(session, name, {});
      expect(result.code, name).toBe('VALIDATION_ERROR');
      const issues = (
        result.data as {
          readonly issues: readonly { readonly message: string }[];
        }
      ).issues;
      expect(issues.some((issue) => issue.message.includes('required'))).toBe(
        true,
      );
    }
    expect(session.harnessErrors).toHaveLength(0);
  }, 120_000);
});
