import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  identityPreservedSettlementCents,
  MAX_IP_PREMIUM_CENTS_PER_BU,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#ip-identity-preserved-settlement]]
type Session = ReturnType<typeof createSession>;

function recordOf(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

let callSequence = 0;
async function call(session: Session, name: string, args: unknown) {
  session.roundsUsed = 0;
  callSequence += 1;
  return invokeTool(session, name, args, `ip-identity-${callSequence}`);
}

const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};

const DELIVERY_DAY = 240;
const IDENTITY_READY = {
  programmeId: 'ip_corn',
  approvedSkuId: 'seed-corn',
  isolationDistanceM: 60,
  isolationRequiredM: 50,
  cleanoutHoursLogged: 4,
  cleanoutHoursRequired: 4,
  cleanoutEvidence: 'met' as const,
  offTypePct: 0.01,
  refugeAcres: 25,
  refugeTotalAcres: 100,
  stewardshipAuditPassed: true,
};

/** Evening session at the published delivery day with a staged corn lot. */
async function stagedSession(options: {
  readonly seed: string;
  readonly properties?: Record<string, unknown>;
  readonly contract?: Record<string, unknown>;
}) {
  const run = await createRun({ seed: options.seed });
  const clock = run.state.clock;
  const eveningTick = clock.yearIndex * 1460 + (DELIVERY_DAY - 1) * 4 + 2;
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        ...run.state.clock,
        phase: 'evening',
        day: DELIVERY_DAY,
        ticks: eveningTick,
      },
      market: { pricesCents: { corn: 500 } },
      inventory: [
        {
          id: 'LOT-IP',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          grade: 'No.2',
          moisturePct: 14,
          ...(options.properties ?? {}),
        },
      ],
      ...(options.contract === undefined
        ? {}
        : {
            extendedSystems: {
              ...run.state.extendedSystems,
              signedSpecialtyContracts: {
                contracts: [options.contract],
              },
            },
          }),
    },
  });
}

function signedContract(overrides: Record<string, unknown> = {}) {
  return {
    id: 'SPEC-IP-1',
    programmeId: 'ip_corn',
    status: 'signed' as const,
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: null,
    priceBasis: null,
    deliveryDay: DELIVERY_DAY,
    deliveryYearIndex: 0,
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'refuge_record',
    ],
    settledLotIds: [],
    premiumCentsPerBu: 50,
    ...overrides,
  };
}

function ethanolContract() {
  return {
    id: 'SPEC-IP-1',
    programmeId: 'ethanol_processor',
    status: 'signed' as const,
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: null,
    priceBasis: null,
    deliveryDay: DELIVERY_DAY,
    deliveryYearIndex: 0,
    documents: ['delivery_slot', 'moisture_record', 'test_weight_record'],
    settledLotIds: [],
    premiumCentsPerBu: 25,
  };
}

/** Adds a passing plant/harvest chain, isolated field and cleaned machine. */
function withPassingIdentityState(session: Session): Session {
  const state = session.run.state;
  const field = state.fields[0];
  const machine = state.machinery.machines[0];
  if (field === undefined || machine === undefined) return session;
  const makeOrder = (
    id: string,
    operation: 'plant' | 'harvest',
    effectData: Record<string, unknown>,
  ) => ({
    id,
    operation,
    fieldId: field.id,
    acres: field.acres,
    machineId: machine.machineId,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete' as const,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData,
  });
  session.run = {
    ...session.run,
    state: {
      ...state,
      fields: state.fields.map((candidate, index) =>
        index === 0
          ? {
              ...candidate,
              specialtyIdentity: {
                ...(candidate.specialtyIdentity ?? {}),
                isolationDistanceM: 60,
                isolationRequiredM: 50,
                ...(candidate.acres > 0
                  ? {
                      refugeAcres: candidate.acres * 0.25,
                      refugeTotalAcres: candidate.acres,
                    }
                  : {}),
              },
            }
          : candidate,
      ),
      inventory: state.inventory.map((lot) =>
        lot.id === 'LOT-IP' ? { ...lot, fieldId: field.id } : lot,
      ) as FarmState['inventory'],
      workOrders: [
        makeOrder('WO-IP-PLANT', 'plant', {
          kind: 'plant_crop',
          cropId: 'corn',
          seedUnits: 100,
          seedUnit: 'lb',
          populationFactor: 1,
          seedLotId: 'L-SEED-IP',
          seedLotSnapshot: {
            productId: 'seed-corn',
            purity: 0.99,
            traitLicensed: true,
            lotKey: 'SEED-IP-1',
          },
        }),
        makeOrder('WO-IP-HARVEST', 'harvest', {
          kind: 'harvest_crop',
          cropId: 'corn',
        }),
      ],
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.map((candidate) =>
          candidate.machineId === machine.machineId
            ? ({
                ...candidate,
                lastCleanoutYearIndex: state.clock.yearIndex,
                lastCleanoutDay: state.clock.day,
              } as FarmState['machinery']['machines'][number])
            : candidate,
        ),
      },
    },
  };
  return session;
}

describe('identity-preserved settlement readiness', () => {
  test('planted seed chain reaches the gates and settles a capped premium', async () => {
    const run = await createRun({
      seed: '1',
      spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
    });
    const session = createSession(run);
    const st = (): FarmState => session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((110 - 1) * 4),
        inventory: [
          ...st().inventory,
          {
            id: 'L-SEED-IP',
            productId: 'seed-corn',
            quantity: 1_340_000,
            unit: 'seeds',
            valueCents: 5_360_000,
            seedLot: {
              lotKey: 'SEED-IP-1',
              purity: 0.99,
              traitLicensed: true,
              certified: true,
            },
            specialtyIdentity: {
              refugeAcres: 25,
              refugeTotalAcres: 100,
            },
          },
        ],
      },
    };
    await call(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const planted = await call(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      seedLotId: 'L-SEED-IP',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    const plantOrderId = recordOf(planted.data)['id'];
    for (let i = 0; i < 10; i += 1) {
      tick(session);
      if (
        st().workOrders.find((order) => order.id === plantOrderId)?.status ===
        'complete'
      ) {
        break;
      }
    }
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: st().fields.map((field) => ({
          ...field,
          zones: (field.zones ?? []).map((zone) =>
            zone.cropStand === undefined
              ? zone
              : {
                  ...zone,
                  cropStand: {
                    ...zone.cropStand,
                    stage: 'mature' as const,
                    gddAccrued: zone.cropStand.gddTarget,
                    qualityAccumulator: null,
                    cumulativeQuality: 0.9,
                    yieldPotentialPerAcre: 200,
                    biologicalYieldPerAcre: 190,
                  },
                },
          ),
        })),
        // Day 245 = Oct 31: inside the published corn harvest window
        // (Sep 20 - Nov 10, run days ~249-255 of the calendar year).
        clock: clockAtTick((245 - 1) * 4),
        supplyShocks: { records: [] },
        extendedSystems: {
          ...st().extendedSystems,
          workWindow: {
            today: {
              yearIndex: 0,
              day: 245,
              smokeIndex: 0,
              lightningWindow: false,
              restartDelayHours: 0,
            },
          },
          wellbeing: { ...(st().extendedSystems?.wellbeing ?? {}), fatigue: 0 },
        },
        machinery: {
          ...st().machinery,
          machines: st().machinery.machines.map((machine) =>
            machine.machineId === 'combine_class7'
              ? {
                  ...machine,
                  condition: 95,
                  engineHours: 0,
                  lastServiceEngineHours: 0,
                }
              : machine,
          ),
        },
      },
    };
    await call(session, 'configure_machine', {
      machineId: 'combine_class7',
      attachmentId: 'corn_header_8row',
    });
    const harvested = await call(session, 'harvest_field', {
      field_id: 'F-001',
      machine_id: 'combine_class7',
      operator: 'W-owner',
      frostOverride: true,
    });
    expect(['OK', 'QUEUED']).toContain(harvested.code);
    const harvestOrderId = recordOf(harvested.data)['id'];
    for (let i = 0; i < 10; i += 1) {
      tick(session);
      const order = st().workOrders.find(
        (candidate) => candidate.id === harvestOrderId,
      );
      if (order?.status === 'complete' || order?.status === 'failed') break;
    }
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: st().inventory.map((lot) => {
          if (!(lot.productId === 'corn' && lot.harvestReport !== undefined)) {
            return lot;
          }
          const {
            wetHoldingHours: _wet,
            wetHoldingLimitHours: _limit,
            ...rest
          } = lot;
          return { ...rest, moisturePct: 14, grade: 'No.2' };
        }),
      },
    };
    const lot = st().inventory.find(
      (candidate) =>
        candidate.productId === 'corn' && candidate.harvestReport !== undefined,
    );
    expect(lot).toBeDefined();
    if (lot === undefined) return;

    const cleanPlanter = await call(session, 'clean_implement', {
      machineId: 'planter_8row',
    });
    const cleanCombine = await call(session, 'clean_implement', {
      machineId: 'combine_class7',
    });
    expect(cleanPlanter.code).toBe('OK');
    expect(cleanCombine.code).toBe('OK');
    await call(session, 'record_isolation', {
      lotId: lot.id,
      distanceM: 80,
      neighbouringCrop: 'soybean',
    });
    const deliveryDay = Math.max(240, st().clock.day);
    const sign = await call(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      quantity: 100,
      deliveryDay,
    });
    expect(sign.code).toBe('OK');
    const contractId = recordOf(sign.data)['contractId'];
    for (const document of [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'refuge_record',
    ]) {
      const filed = await call(session, 'file_specialty_document', {
        contractId,
        document,
      });
      expect(filed.code).toBe('OK');
    }
    const sample = await call(session, 'sample_lot', {
      lotId: lot.id,
      contractId,
    });
    expect(sample.code).toBe('OK');
    const sampleData = recordOf(sample.data);
    expect(sampleData['gates']).toMatchObject({
      allMet: true,
      approvedSku: true,
      isolation: true,
      cleanout: true,
      offType: true,
    });
    const identity = recordOf(sampleData['identity']);
    expect(identity['approvedSkuId']).toBe('seed-corn');
    expect(identity['offTypePct']).toBeCloseTo(0.01, 5);
    expect(identity['cleanoutHoursLogged']).toBe(4);
    expect(identity['cleanoutHoursRequired']).toBe(4);

    const cashBefore = st().finance.cashCents;
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: lot.id,
      quantity: 100,
      contractId,
    });
    expect(settled.code).toBe('OK');
    const settledData = recordOf(settled.data);
    expect(settledData['ipPremiumCentsPerBu']).toBe(50);
    const settlement = settledData['ipSettlementCents'] as number;
    const unitPrice = settledData['priceCentsPerUnit'] as number;
    expect(settlement - unitPrice * 100).toBe(50 * 100);
    expect(settledData['shortfallPenaltyCents']).toBe(0);
    expect(st().finance.cashCents).toBeGreaterThan(cashBefore);
  });

  test('a gate-waived lot still needs a signed contract for the premium', async () => {
    const session = await stagedSession({
      seed: 'ip-no-contract',
      properties: { specialtyIdentity: { programmeId: 'ethanol_processor' } },
    });
    const before = session.run.state.finance.cashCents;
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
    });
    expect(settled.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
    const data = recordOf(settled.data);
    expect(data['enablingTool']).toBe('sign_specialty_contract');
    expect(data['settlementCents']).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(before);
  });

  test('a caller contractKind cannot pick a different programme at settlement', async () => {
    const session = await stagedSession({
      seed: 'ip-contract-kind',
      properties: { specialtyIdentity: { programmeId: 'ethanol_processor' } },
      contract: ethanolContract(),
    });
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      contractKind: 'ip_corn',
    });
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(data['ipPremiumCentsPerBu']).toBe(25);
    expect(data['ignoredArgs']).toContain('contractKind');
  });

  test('observation publishes identity gates, samples and signed contracts', async () => {
    const session = await stagedSession({
      seed: 'ip-observation',
      properties: {
        specialtyIdentity: {
          ...IDENTITY_READY,
          sampleId: 'SAMPLE-0-240-LOT-IP',
        },
      },
      contract: signedContract({
        deliveryDay: 300,
        deliveryYearIndex: 0,
        committedQuantity: 100,
      }),
    });
    const obs = recordOf((await call(session, 'get_observation', {})).data);
    const sales = recordOf(obs['sales']);
    const credentials = recordOf(sales['credentials']);
    expect(credentials['identityPreserved']).toHaveLength(1);
    const identityRow = recordOf(
      (credentials['identityPreserved'] as unknown[])[0],
    );
    expect(identityRow).toMatchObject({
      lotId: 'LOT-IP',
      programmeId: 'ip_corn',
      sampleId: 'SAMPLE-0-240-LOT-IP',
      cleanoutEvidence: 'met',
      failed: [],
      enablingTool: 'settle_specialty_contract',
    });
    expect(identityRow['gates']).toMatchObject({ allMet: true });
    const contracts = credentials['specialtyContracts'] as unknown[];
    expect(contracts).toHaveLength(1);
    expect(recordOf(contracts[0])).toMatchObject({
      contractId: 'SPEC-IP-1',
      programmeId: 'ip_corn',
      deliveryDay: 300,
      committedQuantity: 100,
      committedPremiumCents: 5_000,
      documentsMissing: [],
      enablingTool: 'settle_specialty_contract',
    });

    const levers = recordOf(
      (await call(session, 'get_profit_levers', {})).data,
    );
    const leverIds = (
      (levers['levers'] as { id?: string }[] | undefined) ?? []
    ).map((lever) => lever.id);
    expect(leverIds).toContain('specialty_sale');
    expect(leverIds).toContain('sell_specialty_ip');
  });

  test('a failed lot takes the 40-cent feed diversion for any programme', async () => {
    const session = await stagedSession({
      seed: 'ip-failed-diversion',
      properties: {
        specialtyIdentity: { programmeId: 'ip_corn' },
      },
    });
    const blocked = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
    });
    expect(blocked.code).toBe('IDENTITY_GATES_FAILED');

    const diversion = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      diversion: 'feed',
    });
    expect(diversion.code).toBe('OK');
    const data = recordOf(diversion.data);
    expect(data['grade']).toBe('feed');
    expect(data['failedPriceCentsPerBu']).toBe(460);
    expect(data['payableCents']).toBe(46_000);
  });

  test('signing echoes the committed day and refuses a day before the window', async () => {
    const session = await stagedSession({ seed: 'ip-delivery-day' });
    const early = await call(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      deliveryDay: 10,
    });
    expect(early.code).toBe('VALIDATION_ERROR');
    const signed = await call(session, 'sign_specialty_contract', {
      programmeId: 'ip_corn',
      deliveryDay: 250,
      quantity: 100,
    });
    expect(signed.code).toBe('OK');
    const data = recordOf(signed.data);
    expect(data['deliveryDay']).toBe(250);
    expect(data['committedQuantity']).toBe(100);
    const persisted =
      session.run.state.extendedSystems?.signedSpecialtyContracts?.contracts[0];
    expect(persisted?.deliveryDay).toBe(250);
  });

  test('settlement prices from the contract premium and charges non-florist shortfall', async () => {
    const session = withPassingIdentityState(
      await stagedSession({
        seed: 'ip-contract-price',
        contract: signedContract({
          premiumCentsPerBu: 80,
          committedQuantity: 1_000,
        }),
      }),
    );
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
    });
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(data['ipPremiumCentsPerBu']).toBe(80);
    expect(data['shortfallQuantity']).toBe(900);
    expect(data['shortfallPenaltyCents']).toBe(900 * 15);
    expect(data['remainingCommitment']).toBe(900);
  });

  test('a late delivery moves counterparty standing down', async () => {
    const session = withPassingIdentityState(
      await stagedSession({
        seed: 'ip-late-standing',
        contract: signedContract({
          deliveryDay: DELIVERY_DAY - 5,
          deliveryYearIndex: 0,
        }),
      }),
    );
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      buyer: 'ip_processor',
    });
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(data['counterpartyStandingDelta'] as number).toBeLessThan(0);
    expect(data['counterpartyStanding'] as number).toBeLessThan(70);
    expect(
      session.run.state.extendedSystems?.marketSalePaths
        ?.counterpartyStanding?.['ip_processor'],
    ).toBe(data['counterpartyStanding']);
  });

  test('contamination downgrade comes from persisted lot state', async () => {
    const contaminated = await stagedSession({
      seed: 'ip-contaminated',
      properties: {
        fusariumRejected: true,
        specialtyIdentity: { programmeId: 'ethanol_processor' },
      },
      contract: ethanolContract(),
    });
    const settled = await call(contaminated, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      contaminated: false,
    });
    expect(settled.code).toBe('OK');
    expect(recordOf(settled.data)['grade']).toBe('No.2_downgraded');

    const clean = await stagedSession({
      seed: 'ip-clean',
      properties: {
        specialtyIdentity: { programmeId: 'ethanol_processor' },
      },
      contract: ethanolContract(),
    });
    const cleanSettled = await call(clean, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      contaminated: true,
    });
    expect(cleanSettled.code).toBe('OK');
    expect(recordOf(cleanSettled.data)['grade']).toBe('No.2');
  });

  test('a contract signed after its delivery day waits for the next delivery year', async () => {
    const session = await stagedSession({
      seed: 'ip-year-gate',
      contract: signedContract({ deliveryYearIndex: 1, signedDay: 250 }),
    });
    withPassingIdentityState(session);
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: clockAtTick((250 - 1) * 4 + 2) },
    };
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
    });
    expect(settled.code).toBe('DELIVERY_WINDOW_NOT_OPEN');
    expect(recordOf(settled.data)['deliveryYearIndex']).toBe(1);
  });

  test('identity gate failures publish a real per-gate remediation tool map', async () => {
    const session = await stagedSession({
      seed: 'ip-gate-map',
      properties: {
        specialtyIdentity: { programmeId: 'ip_corn' },
      },
      contract: signedContract(),
    });
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
    });
    expect(settled.code).toBe('IDENTITY_GATES_FAILED');
    const data = recordOf(settled.data);
    expect(data['enablingTool']).not.toBe('sample_lot');
    const tools = recordOf(data['enablingTools']);
    expect(tools['approvedSku']).toBe('order_input');
    expect(tools['isolation']).toBe('record_isolation');
    expect(tools['cleanout']).toBe('clean_implement');
    expect(tools['offType']).toBe('order_input');
  });

  test('record_isolation rejects unknown ids and geometry-impossible distances', async () => {
    const session = await stagedSession({ seed: 'ip-isolation-probe' });
    const unknownField = await call(session, 'record_isolation', {
      fieldId: 'F-NOPE',
      distanceM: 50,
    });
    expect(unknownField.code).toBe('UNKNOWN_FIELD');
    const unknownLot = await call(session, 'record_isolation', {
      lotId: 'L-NOPE',
      distanceM: 50,
    });
    expect(unknownLot.code).toBe('UNKNOWN_LOT');
    const impossible = await call(session, 'record_isolation', {
      fieldId: 'F-001',
      distanceM: 999,
    });
    expect(impossible.code).toBe('VALIDATION_ERROR');
    expect(recordOf(impossible.data)['maxDistanceM']).toBeGreaterThan(0);
    const valid = await call(session, 'record_isolation', {
      fieldId: 'F-001',
      distanceM: 50,
    });
    expect(valid.code).toBe('OK');
    expect(recordOf(valid.data)['evidenceKind']).toBe('operator_survey');
  });

  test('settlement echoes the bound contract programme, not a caller contractKind', async () => {
    const session = await stagedSession({
      seed: 'ip-echo-terms',
      contract: signedContract(),
    });
    withPassingIdentityState(session);
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      contractKind: 'malting_barley',
    });
    expect(settled.code).toBe('OK');
    const data = recordOf(settled.data);
    expect(recordOf(data['programmeTerms'])['programmeId']).toBe('ip_corn');
    expect(recordOf(data['ignoredArgs'])).toContain('contractKind');
    expect(data['premiumCentsPerUnit']).toBe(50);
    expect(data['premiumUnit']).toBe('bu');
  });

  test('a clamped caller discount is actually applied on the IP settlement branch', async () => {
    const baseline = await stagedSession({
      seed: 'ip-discount-base',
      contract: signedContract(),
    });
    withPassingIdentityState(baseline);
    const plain = await call(baseline, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
    });
    expect(plain.code).toBe('OK');

    const discounted = await stagedSession({
      seed: 'ip-discount-applied',
      contract: signedContract(),
    });
    withPassingIdentityState(discounted);
    const cut = await call(discounted, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
      discountCents: 1_000,
    });
    expect(cut.code).toBe('OK');
    expect(recordOf(cut.data)['payableCents']).toBe(
      (recordOf(plain.data)['payableCents'] as number) - 1_000,
    );
  });

  test('crop scope is enforced for non-flower programmes', async () => {
    const session = await stagedSession({
      seed: 'ip-crop-scope',
      contract: signedContract({
        programmeId: 'fresh_pumpkin',
        documents: [
          'cool_holding_log',
          'hand_harvest_labour_record',
          'grade_certificate',
        ],
      }),
    });
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
      contractId: 'SPEC-IP-1',
    });
    expect(settled.code).toBe('UNIT_MISMATCH');
    expect(recordOf(settled.data)['reason']).toContain('crop scope');
  });

  test('settlement fails closed without a contract or persisted programme identity', async () => {
    const session = await stagedSession({ seed: 'ip-no-programme' });
    const settled = await call(session, 'settle_specialty_contract', {
      lotId: 'LOT-IP',
      quantity: 100,
    });
    expect(settled.code).toBe('SPECIALTY_PROGRAMME_REQUIRED');
    expect(recordOf(settled.data)['settlementCents']).toBe(0);
  });

  test('get_specialty_terms list form carries programme summaries', async () => {
    const session = await stagedSession({ seed: 'ip-terms-list' });
    const listed = await call(session, 'get_specialty_terms', {});
    expect(listed.code).toBe('OK');
    const summaries = recordOf(listed.data)['programmeSummaries'] as
      | Record<string, unknown>[]
      | undefined;
    const corn = (summaries ?? []).find(
      (row) => row['programmeId'] === 'ip_corn',
    );
    expect(corn).toBeDefined();
    expect(corn?.['name']).toBeTruthy();
    expect(corn?.['premiumCentsPerUnit']).toBe(50);
    expect(corn?.['documents']).toContain('isolation_record');
  });

  test('pure helpers clamp the premium and keep allMet boolean', () => {
    expect(MAX_IP_PREMIUM_CENTS_PER_BU).toBe(500);
    expect(specialtyProgrammePremiumCentsPerBu('premium_alfalfa')).toBe(500);
    expect(
      identityPreservedSettlementCents({
        quantityBu: 1_000,
        commodityPriceCentsPerBu: 500,
        ipPremiumCentsPerBu: 800,
        passedSpec: true,
      }),
    ).toBe(1_000_000);
    const gates = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'seed-corn',
      isolationDistanceM: 60,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 0,
      cleanoutHoursRequired: 4,
      offTypePct: 0.01,
      stewardshipAuditPassed: true,
    });
    expect(typeof gates.allMet).toBe('boolean');
    expect(gates.allMet).toBe(false);
  });
});
