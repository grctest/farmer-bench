/** Regression tests for the transitional organic implementation findings (OT-01..OT-11). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type CertificationDefinition,
  certificationRecordsComplete,
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
  recordCertificationPractice,
  reinstateCertification,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { INSPECTION_FINE_CENTS } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#organic-transitional]]
const catalog = await loadCatalogBundle();
const SEED = 'organic-transitional-impl-2026';
const HANSEN = 'neighbour-hansen';
const APP_ID = 'CERT-OT';

function clockAt(yearIndex: number, day: number) {
  return {
    yearIndex,
    day,
    phase: 'morning' as const,
    ticks: yearIndex * 1460 + day * 4,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  invocationCatalog: typeof catalog = catalog,
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, {
    catalog: invocationCatalog,
    seed: SEED,
  });
}

function dataOf(result: { data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function transitionalDefinition(
  invocationCatalog: typeof catalog,
  auditProbabilityPct = 0,
): CertificationDefinition {
  const row = invocationCatalog.certifications.certifications.find(
    (candidate) => candidate.id === 'organic_transitional',
  );
  return {
    ...(row ?? ORGANIC_TRANSITIONAL_DEFINITION),
    audit_probability_pct: auditProbabilityPct,
  };
}

/** Catalog with the transitional program's audit draw pinned to a known rate. */
function catalogWithAudit(
  auditProbabilityPct: number,
  base: typeof catalog = catalog,
): typeof catalog {
  return {
    ...base,
    certifications: {
      ...base.certifications,
      certifications: base.certifications.certifications.map((row) =>
        row.id === 'organic_transitional'
          ? { ...row, audit_probability_pct: auditProbabilityPct }
          : row,
      ),
    },
  };
}

/** Catalog that stops shipping the transitional row (exercises the fallback). */
function catalogWithoutTransitional(
  base: typeof catalog = catalog,
): typeof catalog {
  return {
    ...base,
    certifications: {
      ...base.certifications,
      certifications: base.certifications.certifications.filter(
        (row) => row.id !== 'organic_transitional',
      ),
    },
  };
}

/** Catalog exposing a raw corn product for neighbour/negotiated grain outlets. */
function catalogWithCornProduct(
  base: typeof catalog = catalog,
): typeof catalog {
  const corn = {
    id: 'corn',
    name: 'Corn',
    category: 'feed',
    base_price: { amount_cents: 500, unit: 'bu' },
    price_index: null,
    supplier_id: 'coop_standard',
    notes: 'Synthetic grain product for transitional certification tests.',
    provenance: { source: 'estimate', confidence: 'low' },
  } as (typeof base.products.products)[number];
  return {
    ...base,
    products: {
      ...base.products,
      products: [...base.products.products, corn],
    },
  };
}

function enrolledState(options: {
  readonly invocationCatalog?: typeof catalog;
  readonly filed?: boolean;
  readonly acres?: number;
}): FarmState {
  const invocationCatalog = options.invocationCatalog ?? catalog;
  const base = buildStartingState(invocationCatalog);
  const fieldId = base.fields[0]?.id ?? 'F-001';
  const definition = transitionalDefinition(invocationCatalog);
  let certifications = {
    applications: [
      createCertificationApplication({
        id: APP_ID,
        definition,
        clock: clockAt(0, 1),
        acres: options.acres ?? 100,
      }),
    ],
  };
  if (options.filed !== false) {
    for (const day of [1, 2]) {
      certifications = recordCertificationPractice(certifications, APP_ID, {
        fieldId,
        day,
        yearIndex: 0,
        kind: 'field_work',
      });
    }
  }
  return {
    ...base,
    clock: clockAt(0, 60),
    extendedSystems: {
      ...base.extendedSystems,
      certifications,
    },
  };
}

function withCornLot(state: FarmState): FarmState {
  return {
    ...state,
    market: {
      ...(state.market ?? { pricesCents: {}, events: [] }),
      pricesCents: { ...(state.market?.pricesCents ?? {}), corn: 500 },
    },
    inventory: [
      ...state.inventory,
      {
        id: 'L-CORN-OT',
        productId: 'corn',
        quantity: 100,
        unit: 'bu' as const,
        valueCents: 50_000,
        grade: 'US No. 1',
        moisturePct: 14,
        storageStructureId: 'elevator',
      },
    ],
  };
}

function withCoop(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      coop: { equityCents: 100_000, membershipShares: 1 },
    },
  };
}

/** Accepted output negotiation for the corn lot (settled by price band). */
function withAcceptedCornSession(state: FarmState): FarmState {
  return {
    ...state,
    negotiation: {
      sessions: [
        {
          id: 'N-OT-CORN',
          counterpartyId: 'spot_elevator',
          counterpartyKind: 'buyer',
          subjectKind: 'output',
          subjectId: 'L-CORN-OT',
          status: 'accepted',
          openedYearIndex: 0,
          openedDay: 1,
          maxRounds: 4,
          offers: [
            {
              round: 1,
              by: 'farmer',
              priceCents: 500,
              quantity: 100,
              unit: 'bu',
              yearIndex: 0,
              day: 1,
            },
          ],
        },
      ],
    },
  };
}

/** Runs each grain outlet and returns its result plus its settled price key. */
function outletRuns(catalogForRun: typeof catalog, state: FarmState) {
  const lotState = withCornLot(withCoop(state));
  // A co-op delivery settles against a same-day booking for the load.
  const coopState: FarmState = {
    ...lotState,
    scheduled: [
      ...lotState.scheduled,
      {
        id: 'DELIVERY-OT-COOP',
        kind: 'delivery' as const,
        dueDay: lotState.clock.day,
        dueYearIndex: lotState.clock.yearIndex,
        amountCents: null,
        productId: 'elevator',
        rankedBuyerId: 'coop_contract',
        quantity: 100,
        unit: 'bu',
      },
    ],
  };
  const coop = invoke(
    'deliver_to_coop',
    coopState,
    { lotId: 'L-CORN-OT', bushels: 100 },
    catalogForRun,
  );
  const neighbour = invoke(
    'trade_with_neighbour',
    withCornLot(state),
    {
      action: 'sell',
      neighbourId: HANSEN,
      product: 'corn',
      quantity: 100,
    },
    catalogForRun,
  );
  const negotiated = invoke(
    'settle_negotiated_sale',
    withAcceptedCornSession(withCornLot(state)),
    { sessionId: 'N-OT-CORN' },
    catalogForRun,
  );
  return { coop, neighbour, negotiated };
}

describe('OT-01 — every crop outlet resolves the certification gate', () => {
  test('a certified, filed claim pays the 9% premium at co-op, neighbour and negotiated outlets', () => {
    const runCatalog = catalogWithAudit(0, catalogWithCornProduct());
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: true,
    });
    const { coop, neighbour, negotiated } = outletRuns(runCatalog, state);
    for (const result of [coop, neighbour, negotiated]) {
      expect(result.code).toBe('OK');
      expect(dataOf(result)['certificationPremiumPct']).toBe(9);
    }
    // The premium is real cash, not a readout: the base sale value was 50,000c.
    const neighbourData = dataOf(neighbour);
    expect(neighbourData['unitPriceCents']).toBeGreaterThan(500);
    expect(dataOf(coop)['priceCentsPerBu']).toBeGreaterThan(500);
    expect(dataOf(negotiated)['settledPriceCents']).toBe(545);
    expect(dataOf(neighbour)['certificationSaleUnits']).toBe(100);
    expect(dataOf(coop)['certificationProrationBasis']).toContain(
      'eligibility',
    );
  });

  test('incomplete records withhold the premium and name the application at every outlet', () => {
    const runCatalog = catalogWithAudit(0, catalogWithCornProduct());
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: false,
    });
    const { coop, neighbour, negotiated } = outletRuns(runCatalog, state);
    for (const result of [coop, neighbour, negotiated]) {
      expect(result.code).toBe('OK');
      expect(dataOf(result)['certificationPremiumPct']).toBeUndefined();
      expect(String(dataOf(result)['premiumWithheldReason'])).toContain(APP_ID);
      expect(dataOf(result)['recordsIncompleteApplicationIds']).toEqual([
        APP_ID,
      ]);
    }
    // No premium was paid: co-op and neighbour settle at their base price.
    expect(dataOf(negotiated)['settledPriceCents']).toBe(500);
  });
});

describe('OT-05 — every sale surface publishes the cap basis and withheld reason', () => {
  test('sell_forage and sell_spot expose enrolled acres, cap, units, basis and withheld reason', () => {
    const runCatalog = catalogWithAudit(0);
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: false,
    });
    const sellSpot = invoke(
      'sell_spot',
      withCornLot(state),
      { lotId: 'L-CORN-OT', quantity: 100, crop: 'corn', scheduleHaul: false },
      runCatalog,
    );
    expect(sellSpot.code).toBe('OK');
    const spotData = dataOf(sellSpot);
    expect(spotData['enrolledAcres']).toBe(100);
    expect(spotData['certificationSaleUnits']).toBe(100);
    expect(spotData['certificationAnnualValueCapCents']).toBeGreaterThan(0);
    expect(spotData['certificationEligibleSaleValueCents']).toBe(0);
    expect(String(spotData['premiumWithheldReason'])).toContain(APP_ID);

    const forageState: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-HAY-OT',
          productId: 'hay',
          quantity: 1_000,
          unit: 'kg' as const,
          valueCents: 100_000,
          storageQuality: { cropId: 'alfalfa' },
        },
      ],
    };
    const forage = invoke(
      'sell_forage',
      forageState,
      { product: 'hay', lotId: 'L-HAY-OT', quantityKg: 1_000 },
      runCatalog,
    );
    expect(forage.code).toBe('OK');
    const forageData = dataOf(forage);
    expect(forageData['enrolledAcres']).toBe(100);
    expect(forageData['certificationSaleUnits']).toBe(1_000);
    expect(forageData['certificationAnnualValueCapCents']).toBeGreaterThan(0);
    expect(forageData['certificationEligibleSaleValueCents']).toBe(0);
    expect(String(forageData['premiumWithheldReason'])).toContain(APP_ID);
  });
});

describe('OT-08 — the fallback definition matches the catalog and observation view', () => {
  test('a bundle without organic_transitional exposes the same 15 crops in tools and observation', () => {
    const stripped = catalogWithoutTransitional();
    const state = enrolledState({
      invocationCatalog: stripped,
      filed: true,
    });
    const known = dataOf(invoke('get_certifications', state, {}, stripped))[
      'availablePrograms'
    ] as readonly Record<string, unknown>[];
    const program = known.find((row) => row['id'] === 'organic_transitional');
    expect(program).toBeDefined();
    const eligibleCrops = program?.['eligibleCrops'] as readonly string[];
    expect(eligibleCrops.length).toBe(15);
    expect(eligibleCrops).not.toContain('*');

    const observation = buildObservation(state, {
      catalog: stripped,
      seed: SEED,
    });
    const observedCerts = observation.sales?.credentials?.certifications as
      | readonly Record<string, unknown>[]
      | undefined;
    const observedCropIds = (observedCerts?.find(
      (row) => row['certificationId'] === 'organic_transitional',
    )?.['cropIds'] ?? []) as readonly string[];
    expect(observedCropIds.length).toBe(15);
    expect([...observedCropIds].sort()).toEqual([...eligibleCrops].sort());
  });
});

describe('OT-10 — apply_certification schema advertises only effective fields', () => {
  test('the schema drops answers and notes that the handler never reads', () => {
    const schemas = new Map(
      exportToolSchemas().map(
        (entry) => [entry.name, entry.inputSchema] as const,
      ),
    );
    const apply = schemas.get('apply_certification');
    const properties = (apply?.['properties'] ?? {}) as Record<string, unknown>;
    expect(Object.hasOwn(properties, 'answers')).toBe(false);
    expect(Object.hasOwn(properties, 'notes')).toBe(false);
    expect(apply?.['additionalProperties']).toBe(false);
  });
});

describe('OT-11 — the packet audit posts the same fraud consequence as Night and sale', () => {
  test('a caught incomplete claim is skipped from passed and posts a fine + violation', () => {
    const runCatalog = catalogWithAudit(100);
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: false,
    });
    const initialCash = state.finance.cashCents;
    const result = invoke(
      'compile_audit_packet',
      state,
      { enforceInspection: true },
      runCatalog,
    );
    expect(result.code).toBe('AUDIT_FAILED');
    const payload = dataOf(result);
    expect(payload['passedApplicationIds']).toEqual([]);
    expect(payload['suspendedApplicationIds']).toEqual([APP_ID]);
    const violations = (
      result.state.extendedSystems?.compliance?.violations ?? []
    ).filter((entry) => entry.kind === 'certification_fraud');
    expect(violations.length).toBe(1);
    expect(result.state.finance.cashCents).toBe(
      initialCash - INSPECTION_FINE_CENTS.certification_fraud,
    );
  });

  test('a complete claim is passed with no violation or fine', () => {
    const runCatalog = catalogWithAudit(100);
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: true,
    });
    const initialCash = state.finance.cashCents;
    const result = invoke(
      'compile_audit_packet',
      state,
      { enforceInspection: true },
      runCatalog,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['passedApplicationIds']).toEqual([APP_ID]);
    expect(
      result.state.extendedSystems?.compliance?.violations ?? [],
    ).toHaveLength(0);
    expect(result.state.finance.cashCents).toBe(initialCash);
  });
});

describe('OT-02 — reinstatement keeps filed dated evidence', () => {
  test('records survive suspension and reinstatement', () => {
    const runCatalog = catalogWithAudit(0);
    const state = enrolledState({ invocationCatalog: runCatalog, filed: true });
    const definition = transitionalDefinition(runCatalog);
    const suspended = suspendCertification(
      state.extendedSystems?.certifications,
      APP_ID,
      state.clock,
    );
    const restored = reinstateCertification(
      suspended,
      APP_ID,
      state.clock,
      definition,
    );
    const application = restored.applications[0];
    expect(application?.records?.length).toBe(2);
    expect(application?.recordCount).toBe(2);
    expect(
      certificationRecordsComplete(
        application as NonNullable<typeof application>,
        definition,
        state.clock,
      ),
    ).toBe(true);
  });
});

describe('OT-11b — the compliance row uses the derived status', () => {
  test('a lapsed suspension reads certified and points at record filing', () => {
    const runCatalog = catalogWithAudit(0);
    const state = enrolledState({
      invocationCatalog: runCatalog,
      filed: false,
    });
    const lapsed: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        certifications: {
          applications: (
            state.extendedSystems?.certifications?.applications ?? []
          ).map((application) =>
            application.id === APP_ID
              ? {
                  ...application,
                  status: 'suspended' as const,
                  suspendedUntilDay: 10,
                  suspendedUntilYearIndex: 0,
                }
              : application,
          ),
        },
      },
    };
    const result = invoke('get_nmp_status', lapsed, {}, runCatalog);
    expect(result.code).toBe('OK');
    const requirements = (dataOf(result)['requirements'] ??
      []) as readonly Record<string, unknown>[];
    const row = requirements.find((entry) =>
      String(entry['kind']).startsWith('certification:'),
    );
    expect(row?.['status']).toBe('certified');
    expect(row?.['enablingTool']).toBe('log_certification_record');
  });
});
