/** Regressions for the agent-readiness v6 variety-selection-farmer findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { varietyOrderAvailability } from '../../src/farmbench/catalog/varieties.ts';
import {
  buildStripField,
  plantZone,
} from '../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { postStewardshipFine } from '../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function tool(name: string) {
  const found = findTool(name);
  if (found === undefined) throw new Error(`${name} is missing`);
  return found;
}

async function freshRun(seed = 'vs-v6'): Promise<FarmState> {
  return (await createRun({ seed })).state;
}

function withRefugeStand(state: FarmState, cropId = 'soybean'): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            cropStand: {
              ...(field.cropStand ?? {}),
              cropId,
              stage: 'planted',
            } as never,
          }
        : field,
    ),
  };
}

function signedRefugeContract(state: FarmState): FarmState {
  const signed = tool('sign_specialty_contract').invoke(
    state,
    { programmeId: 'ip_corn', quantity: 1000 },
    { catalog },
  );
  if (signed.code !== 'OK') throw new Error('contract did not sign');
  return signed.state;
}

describe('F-VS-01/F-VS-02 the variety/soil read surfaces admit their documented inputs', () => {
  test('get_variety_ranking schema admits remainingGdd, frostRisk and rejects unknown keys', () => {
    expect(
      validateToolArgs(tool('get_variety_ranking'), {
        crop_id: 'corn',
        remainingGdd: 900,
        frostRisk: 0.2,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool('get_variety_ranking'), { crop: 'corn' }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool('get_variety_ranking'), {
        crop_id: 'corn',
        bogus: 1,
      }).ok,
    ).toBe(false);
  });

  test('get_variety_ranking echoes supplied remainingGdd/frostRisk', async () => {
    const state = await freshRun('vs-fvs01');
    const result = tool('get_variety_ranking').invoke(
      state,
      { crop: 'corn', remainingGdd: 900, frostRisk: 0.2 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const assumptions = (result.data as Record<string, Record<string, unknown>>)
      .assumptions;
    expect(assumptions['remainingGdd']).toBe(900);
    expect(assumptions['frostRisk']).toBe(0.2);
  });

  test('get_soil_report accepts field_id and rejects an unknown field', async () => {
    const state = await freshRun('vs-fvs02');
    expect(
      validateToolArgs(tool('get_soil_report'), { field_id: 'F-001' }).ok,
    ).toBe(true);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const scoped = tool('get_soil_report').invoke(
      state,
      { field_id: fieldId },
      { catalog },
    );
    expect(scoped.code).toBe('OK');
    const missing = tool('get_soil_report').invoke(
      state,
      { field_id: 'NOT-A-FIELD' },
      { catalog },
    );
    expect(missing.code).toBe('VALIDATION_ERROR');
  });
});

describe('VS-01 ranking folds field stress and destination, and planting persists a decision', () => {
  test('class-B field scales every expectedYieldFactor by 0.85', async () => {
    const base = await freshRun('vs01-class');
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const withSoil = (soilClass: string): FarmState => ({
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id ? { ...candidate, soilClass } : candidate,
      ),
    });
    const neutralStress = {
      compaction: 0,
      stoneLoad: 0,
      limeStale: false,
      waterShortfall: 0,
      diseasePressure: 0,
    };
    const classB = tool('get_variety_ranking').invoke(
      withSoil('B'),
      { crop_id: 'corn', field_id: field.id, fieldStress: neutralStress },
      { catalog },
    );
    const classA = tool('get_variety_ranking').invoke(
      withSoil('A+'),
      { crop_id: 'corn', field_id: field.id, fieldStress: neutralStress },
      { catalog },
    );
    const assumptions = (classB.data as Record<string, Record<string, unknown>>)
      .assumptions;
    expect(assumptions['soilClassYieldMultiplier']).toBe(0.85);
    const rankingB = (classB.data as Record<string, unknown>)[
      'ranking'
    ] as readonly { id: string; expectedYieldFactor: number }[];
    const rankingA = (classA.data as Record<string, unknown>)[
      'ranking'
    ] as readonly { id: string; expectedYieldFactor: number }[];
    for (const row of rankingB) {
      const ref = rankingA.find((entry) => entry.id === row.id);
      if (ref === undefined) continue;
      expect(row.expectedYieldFactor).toBeCloseTo(
        Math.round(ref.expectedYieldFactor * 0.85 * 1000) / 1000,
        3,
      );
    }
  });

  test('fieldStress lowers expected yield and destination is consumed, not ignored', async () => {
    const state = await freshRun('vs01-stress');
    const stressed = tool('get_variety_ranking').invoke(
      state,
      {
        crop_id: 'corn',
        remainingGdd: 1500,
        frostRisk: 0,
        fieldStress: { waterShortfall: 0.8, compaction: 0.5 },
      },
      { catalog },
    );
    expect(stressed.code).toBe('OK');
    const stressedAssumptions = (
      stressed.data as Record<string, Record<string, unknown>>
    ).assumptions;
    expect(
      (stressedAssumptions['fieldStress'] as Record<string, unknown>)[
        'waterShortfall'
      ],
    ).toBe(0.8);
    const rows = (stressed.data as Record<string, unknown>)[
      'ranking'
    ] as readonly {
      stressPenalty?: number;
    }[];
    expect(rows.some((row) => (row.stressPenalty ?? 0) > 0)).toBe(true);

    const dest = tool('get_variety_ranking').invoke(
      state,
      { crop_id: 'corn', destination: 'ip_corn' },
      { catalog },
    );
    expect(dest.code).toBe('OK');
    const destAssumptions = (
      dest.data as Record<string, Record<string, unknown>>
    ).assumptions;
    expect(
      (destAssumptions['destination'] as Record<string, unknown>)[
        'programmeId'
      ],
    ).toBe('ip_corn');
    const unknown = tool('get_variety_ranking').invoke(
      state,
      { crop_id: 'corn', destination: 'not-a-programme' },
      { catalog },
    );
    expect(unknown.code).toBe('VALIDATION_ERROR');
  });

  test('planting persists the variety ranking decision keyed by year/field', async () => {
    const state = await freshRun('vs01-decision');
    const field = state.fields[0];
    if (field === undefined) throw new Error('no field');
    const lot = {
      id: 'L-VS01-SEED',
      productId: 'seed-corn::corn_full_110rm',
      quantity: 3_000_000,
      unit: 'seeds',
      valueCents: 3_000_000,
      seedLot: {
        lotKey: 'L-VS01-SEED',
        germinationPct: 96,
        vigor: 0.92,
        purity: 0.99,
        harvestYear: 0,
        storageCondition: 'climate_controlled' as const,
        certified: true,
        traitLicensed: true,
      },
    };
    const planted = tool('plant_field').invoke(
      { ...state, inventory: [...state.inventory, lot] },
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: Math.round(field.acres * 33500),
        variety: 'corn_full_110rm',
        frostOverride: true,
      },
      { catalog },
    );
    expect(['OK', 'QUEUED']).toContain(planted.code);
    const decision =
      planted.state.extendedSystems?.varietyRankingDecisions?.[
        `${planted.state.clock.yearIndex}:${field.id}`
      ];
    expect(decision?.varietyId).toBe('corn_full_110rm');
    expect(decision?.cropId).toBe('corn');
    expect(typeof decision?.expectedYieldFactor).toBe('number');
  });
});

describe('F-VS-03/F-VS-05 refuge requires planted cover and the order readout reflects it', () => {
  test('attested refuge without a planted refuge field is refused', async () => {
    const state = signedRefugeContract(await freshRun('vs03-unbacked'));
    const refused = tool('order_input').invoke(
      state,
      {
        product: 'seed-corn',
        quantity: 1000,
        refugeAcres: 20,
        refugeTotalAcres: 100,
      },
      { catalog },
    );
    expect(refused.code).toBe('REFUGE_REQUIRED');
  });

  test('a planted refuge cover admits the order and reports compliant', async () => {
    const signed = signedRefugeContract(await freshRun('vs03-backed'));
    const withRefuge = withRefugeStand(signed);
    const ordered = tool('order_input').invoke(
      withRefuge,
      {
        product: 'seed-corn',
        quantity: 1000,
        refugeAcres: 20,
        refugeTotalAcres: 100,
      },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const data = ordered.data as Record<string, unknown>;
    expect(data['refugeChecked']).toBe(true);
    expect(data['refugeCompliant']).toBe(true);
    expect(data['refugeRequired']).toBe(true);
  });

  test('a shortfall refuses with no scheduled item, ledger posting or cash debit', async () => {
    const state = signedRefugeContract(await freshRun('vs03-short'));
    const before = state.ledger.postings.length;
    const cashBefore = state.finance.cashCents;
    const short = tool('order_input').invoke(
      state,
      {
        product: 'seed-corn',
        quantity: 1000,
        refugeAcres: 10,
        refugeTotalAcres: 100,
      },
      { catalog },
    );
    expect(short.code).toBe('REFUGE_SHORTFALL');
    expect(short.state.scheduled.length).toBe(state.scheduled.length);
    expect(short.state.ledger.postings.length).toBe(before);
    expect(short.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('F-VS-04 the stewardship fine posts once per seed lot', () => {
  test('a second post for the same once-key charges nothing', async () => {
    const state = await freshRun('vs04-once');
    const key = 'saved-trait-seed-fine:L-ONCE';
    const first = postStewardshipFine(state, state.clock, true, key);
    const second = postStewardshipFine(
      first.state,
      first.state.clock,
      true,
      key,
    );
    expect(second.alreadyPosted).toBe(true);
    expect(second.state.ledger.postings.length).toBe(
      first.state.ledger.postings.length,
    );
  });
});

describe('F-VS-08 the variety sell-out branch is reachable through order_input', () => {
  test('a hot SKU after day 120 returns STOCK_OUT while a cool SKU orders', async () => {
    const base = await freshRun('vs08-stock');
    const late: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        day: 150,
        ticks: (base.clock.yearIndex * 365 + 149) * 4,
      },
    };
    const hot = tool('order_input').invoke(
      late,
      { product: 'seed-corn', quantity: 1000, variety: 'corn_full_110rm' },
      { catalog },
    );
    expect(hot.code).toBe('STOCK_OUT');
    const cool = tool('order_input').invoke(
      late,
      { product: 'seed-corn', quantity: 1000, variety: 'corn-105rm' },
      { catalog },
    );
    expect(cool.code).toBe('OK');
  });

  test('an early order still earns the early-order discount', () => {
    const availability = varietyOrderAvailability({
      varietyId: 'corn-105rm',
      orderDay: 30,
      yearIndex: 0,
    });
    expect(availability.available).toBe(true);
    expect(availability.discountPct).toBeGreaterThan(0);
  });
});

describe('F-VS-09 zoned planting resolves the same variety stress traits', () => {
  test('a drought-tolerant variety lowers the zone water sensitivity', () => {
    const { zones } = buildStripField({
      fieldId: 'F-ZONE',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    });
    const input = {
      fieldId: 'F-ZONE',
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 121,
      yearIndex: 0,
      zoneAcres: 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    };
    const neutral = plantZone(zones, input)[0]?.cropStand;
    if (neutral === undefined) throw new Error('no neutral stand');
    const tolerant = plantZone(zones, {
      ...input,
      varietyId: 'corn-115rm',
      varietyYieldFactor: 1.06,
    })[0]?.cropStand;
    if (tolerant === undefined) throw new Error('no tolerant stand');
    expect(tolerant.sensitivities[0]).toBeLessThan(neutral.sensitivities[0]);
    expect(tolerant.sensitivities[3]).toBeLessThanOrEqual(
      neutral.sensitivities[3],
    );
  });
});

describe('F-VS-06 the shared supplier fill helper is live on the order path', () => {
  test('an order above the seed stock cap returns PARTIAL_FILL', async () => {
    const base = await freshRun('vs06-cap');
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const ordered = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 25_000_000 },
      { catalog },
    );
    expect(ordered.code).toBe('PARTIAL_FILL');
    const data = ordered.data as Record<string, unknown>;
    expect(data['fulfilledQuantity']).toBe(20_000_000);
  });
});

describe('F-VS-10 v6 logistics pendingInputs counts input_delivery', () => {
  test('an order_input increments v6.logistics.pendingInputs', async () => {
    const state = await freshRun('vs10-pending');
    const ordered = tool('order_input').invoke(
      state,
      { product: 'seed-corn', quantity: 1000 },
      { catalog },
    );
    expect(ordered.code).toBe('OK');
    const observation = buildObservation(ordered.state, { catalog });
    expect(observation.v6?.logistics?.pendingInputs).toBe(1);
  });
});
