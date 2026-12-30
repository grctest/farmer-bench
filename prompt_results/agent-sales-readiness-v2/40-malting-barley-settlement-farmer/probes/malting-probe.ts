/**
 * Fixed-seed (seed 1) dispatcher probe for the malting barley settlement lens.
 *
 * Drives the real tool registry/dispatcher on deterministic seed-1 states.
 * Stages only the minimum persisted state needed to reach each public path
 * (a barley lot, its seed chain and a clean machine) so the probe runs in
 * seconds instead of minutes. No source, catalog or config is modified.
 *
 * Usage (from the repository root):
 *   bun prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer/probes/malting-probe.ts [case|all]
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  maltingBarleyQuality,
} from '../../../../src/farmbench/engine/crop-quality.ts';
import {
  maltingBarleyHarvestSettlement,
} from '../../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  barleyProteinPctFromNitrogen,
} from '../../../../src/farmbench/engine/crop-nutrients.ts';
import {
  maltingContractClaimStatus,
  maltingBarleySettlementCents,
} from '../../../../src/farmbench/engine/specialty-contracts.ts';
import {
  MALTING_PREMIUM_CENTS_PER_BU,
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
} from '../../../../src/farmbench/engine/market-sale-paths.ts';

type Session = ReturnType<typeof createSession>;

const DOCS = [
  'approved_seed_sku',
  'isolation_record',
  'cleanout_log',
  'off_type_sample',
  'malting_spec',
];

const show = (label: string, value: unknown) =>
  console.log(`${label} ${JSON.stringify(value)}`);

async function open(seed = '1'): Promise<Session> {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: { ...run.state.clock, phase: 'evening', ticks: 2 },
    },
  });
}

function seedLot(id: string, germinationPct: number) {
  return {
    id,
    productId: 'seed-barley',
    quantity: 1000,
    unit: 'lb',
    valueCents: 100000,
    seedLot: {
      lotKey: id,
      germinationPct,
      vigor: 0.92,
      purity: 0.99,
      storageCondition: 'climate_controlled',
      harvestYear: 0,
      traitLicensed: true,
    },
  };
}

function barleyLot(
  id: string,
  opts: {
    grade: string;
    proteinPct?: number;
    moisturePct?: number;
    germinationPct?: number;
    withReport?: boolean;
    withIdentity?: boolean;
    seedLotId?: string;
  },
) {
  const proteinPct = opts.proteinPct ?? 11;
  const germinationPct = opts.germinationPct ?? 96;
  const moisturePct = opts.moisturePct ?? 12;
  return {
    id,
    productId: 'barley',
    quantity: 1000,
    unit: 'bu',
    grade: opts.grade,
    moisturePct,
    valueCents: 1000 * 450,
    ...(opts.seedLotId === undefined ? {} : { seedLotId: opts.seedLotId }),
    ...(opts.withIdentity === true
      ? {
          specialtyIdentity: {
            programmeId: 'malting_barley',
            isolationDistanceM: 50,
          },
        }
      : {}),
    ...(opts.withReport === false
      ? {}
      : {
          harvestReport: {
            yieldPotentialPerAcre: 100,
            biologicalYieldPerAcre: 90,
            harvestedYieldPerAcre: 85,
            cumulativeDailyQuality: 0.9,
            qualityHistory: [],
            proteinPct,
            germinationPct,
          },
        }),
  };
}

function stage(
  session: Session,
  patch: Record<string, unknown>,
): void {
  session.run = {
    ...session.run,
    state: { ...session.run.state, ...patch } as never,
  };
}

function withChain(session: Session, lot: ReturnType<typeof barleyLot>) {
  const state = session.run.state as any;
  const seed = seedLot('SEED-BARLEY-1', 96);
  const plantOrder = {
    id: 'WO-PLANT-1',
    fieldId: state.fields[0].id,
    machineId: 'row_crop_tractor_150',
    status: 'complete',
    operation: 'plant',
    acres: state.fields[0].acres,
    priority: 1,
    createdTick: 0,
    dueDay: 1,
    dueYearIndex: state.clock.yearIndex,
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 2,
    startedTick: 0,
    lastProgressTick: 1,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    operatorId: 'W-owner',
    effectData: { kind: 'plant_crop', cropId: 'barley', seedUnits: 1000, seedUnit: 'lb', populationFactor: 1, seedLotId: seed.id },
  };
  const hygiene = {
    machines: [
      {
        machineId: 'row_crop_tractor_150',
        lastCleanoutYearIndex: state.clock.yearIndex,
        lastCleanoutDay: 1,
      },
    ],
    rinsate: [],
    notices: [],
    storage: [],
    contaminationByField: {},
  };
  stage(session, {
    inventory: [...state.inventory, seed, lot],
    workOrders: [...state.workOrders, plantOrder],
    extendedSystems: {
      ...state.extendedSystems,
      sprayerHygiene: hygiene,
    },
  });
}

async function signMalting(
  session: Session,
  extra: Record<string, unknown> = {},
): Promise<string | undefined> {
  const signed = await invokeTool(session, 'sign_specialty_contract', {
    programmeId: 'malting_barley',
    deliveryDay: 1,
    ...extra,
  });
  const contractId = (signed.data as Record<string, unknown>)?.['contractId'] as
    | string
    | undefined;
  show('SIGN', {
    code: signed.code,
    contractId,
    programmeId: (signed.data as any)?.programmeId,
    documents: (signed.data as any)?.documents,
    obligations: (signed.data as any)?.obligations,
    traps: (signed.data as any)?.traps,
    deliveryDay: (signed.data as any)?.deliveryDay,
  });
  if (contractId !== undefined) {
    for (const document of DOCS) {
      await invokeTool(session, 'file_specialty_document', {
        contractId,
        document,
      });
    }
  }
  return contractId;
}

const cases: Record<string, () => Promise<void>> = {
  async orient() {
    const s = await open('1');
    const state = s.run.state as any;
    const obs = await invokeTool(s, 'get_observation', {});
    const sales = (obs.data as any)?.sales;
    show('ORIENT_OBS_KEYS', {
      code: obs.code,
      salesKeys: sales === undefined ? null : Object.keys(sales),
      saleableLots: sales?.saleableLots ?? null,
      identityPreserved: sales?.identityPreserved ?? null,
    });
    const quality = await invokeTool(s, 'get_quality_schedule', { cropId: 'barley' });
    show('ORIENT_QUALITY_SCHEDULE', {
      code: quality.code,
      maltingPremiumCentsPerBu: (quality.data as any)?.maltingPremiumCentsPerBu,
      maltingProteinBandPct: (quality.data as any)?.maltingProteinBandPct,
      enablingTool: (quality.data as any)?.enablingTool,
      dataKeys: quality.data === null ? null : Object.keys(quality.data as object),
    });
    const terms = await invokeTool(s, 'get_specialty_terms', { programmeId: 'malting_barley' });
    show('ORIENT_SPECIALTY_TERMS', {
      code: terms.code,
      premiumCentsPerBu: (terms.data as any)?.premiumCentsPerBu,
      documents: (terms.data as any)?.documents,
      deliveryDay: (terms.data as any)?.deliveryDay,
      obligations: (terms.data as any)?.obligations,
    });
    const guidance = await invokeTool(s, 'get_malting_n_guidance', { fieldId: state.fields[0].id });
    show('ORIENT_N_GUIDANCE', {
      code: guidance.code,
      targetProteinPct: (guidance.data as any)?.targetProteinPct,
      rateBandLbAc: (guidance.data as any)?.rateBandLbAc,
      germinationPct: (guidance.data as any)?.germinationPct,
      enablingTool: (guidance.data as any)?.enablingTool,
      data: guidance.data,
    });
    const offers = await invokeTool(s, 'get_market_offers', {});
    show('ORIENT_MARKET_OFFERS', {
      code: offers.code,
      specialtyContractDocs: (offers.data as any)?.specialtyContractDocs?.filter(
        (row: any) => row.crop === 'malting_barley',
      ),
    });
    // Stage one in-spec and one out-of-spec barley lot and read the sale slice.
    withChain(s, barleyLot('L-MALT-IN', { grade: 'malting', proteinPct: 11, germinationPct: 96 }));
    const stateNow = s.run.state as any;
    stage(s, {
      inventory: [
        ...stateNow.inventory,
        barleyLot('L-MALT-OUT', { grade: 'feed', proteinPct: 14, germinationPct: 96 }),
      ],
    });
    const obs2 = await invokeTool(s, 'get_observation', {});
    const rows = ((obs2.data as any)?.sales?.saleableLots ?? []).filter((r: any) =>
      String(r.lotId).startsWith('L-MALT'),
    );
    show('ORIENT_OBS_LOTS', {
      code: obs2.code,
      message: (obs2.data as any)?.message ?? null,
      salesKeys: (obs2.data as any)?.sales === undefined ? null : Object.keys((obs2.data as any).sales),
      saleableCount: ((obs2.data as any)?.sales?.saleableLots ?? []).length,
      saleableIds: ((obs2.data as any)?.sales?.saleableLots ?? []).map((r: any) => r.lotId),
      identityPreserved: (obs2.data as any)?.sales?.identityPreserved ?? null,
      rows,
      dropped: (obs2.data as any)?.sales?.saleableLotsDropped ?? null,
    });
    const quoteIn = await invokeTool(s, 'get_spot_quote', { lotId: 'L-MALT-IN' });
    const quoteOut = await invokeTool(s, 'get_spot_quote', { lotId: 'L-MALT-OUT' });
    show('ORIENT_QUOTES', {
      inSpec: { code: quoteIn.code, data: quoteIn.data },
      outOfSpec: { code: quoteOut.code, data: quoteOut.data },
    });
  },

  async harvestChain() {
    // The N->protein->grade chain the harvest settlement runs, evaluated on
    // the published response surface for several N programs and no program.
    const programs = [
      { label: 'no_program', proteinInputs: undefined },
      { label: 'n_0', proteinInputs: { nitrogenRateLbAc: 0, soilNSupplyLbAc: 85 } },
      { label: 'n_80_pre', proteinInputs: { nitrogenRateLbAc: 80, soilNSupplyLbAc: 85 } },
      { label: 'n_110_top', proteinInputs: { nitrogenRateLbAc: 110, nitrogenTiming: 'top_dress', soilNSupplyLbAc: 85 } },
      { label: 'n_200', proteinInputs: { nitrogenRateLbAc: 200, soilNSupplyLbAc: 85 } },
    ];
    for (const program of programs) {
      const out = maltingBarleyHarvestSettlement({
        cropId: 'barley',
        ...(program.proteinInputs === undefined
          ? {}
          : { proteinInputs: program.proteinInputs as any }),
        harvestMoisturePct: 12,
        germinationPct: 96,
        cumulativeQuality: 0.9,
      });
      show('HARVEST_CHAIN', {
        label: program.label,
        proteinPct: out.proteinPct ?? null,
        grade: out.grade,
        factor: out.factor,
      });
    }
    show('PROTEIN_SURFACE', {
      n0: barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 0, soilNSupplyLbAc: 85 }),
      n80: barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 80, soilNSupplyLbAc: 85 }),
      n110top: barleyProteinPctFromNitrogen({
        nitrogenRateLbAc: 110,
        nitrogenTiming: 'top_dress',
        soilNSupplyLbAc: 85,
      }),
      n200: barleyProteinPctFromNitrogen({ nitrogenRateLbAc: 200, soilNSupplyLbAc: 85 }),
    });
  },

  async sellSpot() {
    const s = await open('1');
    const lot = {
      ...barleyLot('L-SPOT-MALT', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
        seedLotId: 'SEED-BARLEY-1',
      }),
      storageStructureId: 'elevator',
    };
    withChain(s, lot);
    const before = (s.run.state as any).finance.cashCents;
    const res = await invokeTool(s, 'sell_spot', {
      lotId: 'L-SPOT-MALT',
      crop: 'barley',
      quantity: 1000,
    });
    show('SELL_SPOT', {
      lotId: 'L-SPOT-MALT',
      code: res.code,
      cashDelta: (s.run.state as any).finance.cashCents - before,
      priceCentsPerUnit: (res.data as any)?.priceCentsPerUnit,
      effectivePriceCentsPerUnit: (res.data as any)?.effectivePriceCentsPerUnit,
      data: res.data,
    });
  },

  async lateSign() {
    const run = await createRun({ seed: '1' });
    const s = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, day: 250, phase: 'evening', ticks: 998 },
      },
    });
    const signed = await invokeTool(s, 'sign_specialty_contract', {
      programmeId: 'malting_barley',
    });
    const contractId = (signed.data as any)?.contractId;
    const state0 = s.run.state as any;
    const contract = state0.extendedSystems?.signedSpecialtyContracts?.contracts?.find(
      (c: any) => c.id === contractId,
    );
    show('LATE_SIGN_CONTRACT', {
      code: signed.code,
      contractId,
      signedDay: contract?.signedDay,
      deliveryDay: contract?.deliveryDay,
      deliveryYearIndex: contract?.deliveryYearIndex,
      clock: state0.clock,
    });
    for (const document of DOCS) {
      await invokeTool(s, 'file_specialty_document', { contractId, document });
    }
    withChain(
      s,
      barleyLot('L-MALT-LATE', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
        withIdentity: true,
        seedLotId: 'SEED-BARLEY-1',
      }),
    );
    const res = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-LATE',
      quantity: 1000,
    });
    show('LATE_SIGN_SETTLE', {
      code: res.code,
      payableCents: (res.data as any)?.payableCents ?? null,
      data: res.data,
    });
  },

  async seedGermination() {
    for (const germinationPct of [undefined, 99]) {
      const s = await open('1');
      const res = await invokeTool(s, 'order_input', {
        product: 'seed-barley',
        quantity: 3600,
        ...(germinationPct === undefined ? {} : { germinationPct }),
      });
      show('SEED_ORDER', {
        callerGerminationPct: germinationPct ?? null,
        code: res.code,
        quantity: (res.data as any)?.quantity,
        seedLotGerminationPct: (res.data as any)?.seedLot?.germinationPct,
        certified: (res.data as any)?.seedLot?.certified,
      });
    }
  },

  async saleSlice() {
    const s = await open('1');
    const st = s.run.state as any;
    const lot = {
      ...barleyLot('A-BARLEY', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
      }),
      germinationPct: 96,
    };
    stage(s, { inventory: [lot, ...st.inventory.slice(0, 3)] });
    const obs = await invokeTool(s, 'get_observation', {});
    const sales = (obs.data as any)?.sales;
    show('SALE_SLICE', {
      code: obs.code,
      saleableIds: (sales?.saleableLots ?? []).map((r: any) => r.lotId),
      row: (sales?.saleableLots ?? []).find((r: any) => r.lotId === 'A-BARLEY') ?? null,
      identityPreserved: sales?.identityPreserved ?? null,
    });
  },

  async fieldReads() {
    const s = await open('1');
    const state = s.run.state as any;
    const field = state.fields[0];
    show('FIELD_SHAPE', {
      fieldId: field.id,
      acres: field.acres,
      zoneCount: (field.zones ?? []).length,
      fieldCropStand: field.cropStand === undefined ? null : field.cropStand.cropId,
      soilN: field.soil.nitrogenKgHa,
      proteinInputs: field.proteinInputs ?? null,
    });
    const status = await invokeTool(s, 'get_field_status', { fieldId: field.id });
    const fieldRow = ((status.data as any)?.fields ?? [])[0] ?? {};
    show('FIELD_STATUS', {
      code: status.code,
      projectedGrainProteinPct: fieldRow.projectedGrainProteinPct ?? null,
      projectedGrainProteinHint: fieldRow.projectedGrainProteinHint ?? null,
      dataKeys: status.data === null ? null : Object.keys(status.data as object).slice(0, 40),
    });
    const guidance = await invokeTool(s, 'get_malting_n_guidance', {});
    show('N_GUIDANCE_NOARGS', {
      code: guidance.code,
      soilNSupplyLbAc: (guidance.data as any)?.soilNSupplyLbAc,
      rateBandLbAc: (guidance.data as any)?.rateBandLbAc,
      germinationPct: (guidance.data as any)?.germinationPct,
      enablingTool: (guidance.data as any)?.enablingTool,
    });
    const guidArgs = await invokeTool(s, 'get_malting_n_guidance', {
      fieldId: field.id,
      soilNSupplyLbAc: 80,
      nitrogenTiming: 'top_dress',
    });
    show('N_GUIDANCE_ARG_REJECTED', { code: guidArgs.code, data: guidArgs.data });
  },

  async helpers() {
    show('HELPER_CONSTANTS', {
      premium: MALTING_PREMIUM_CENTS_PER_BU,
      feedDiscount: MALTING_FEED_DISCOUNT_CENTS_PER_BU,
    });
    const inSpec = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    const outProtein = maltingBarleyQuality({
      proteinPct: 14,
      moisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    const outMoisture = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 15,
      germinationPct: 96,
      cumulativeQuality: 0.9,
    });
    const outGerm = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 92,
      cumulativeQuality: 0.9,
    });
    const donOut = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 96,
      cumulativeQuality: 0.9,
      donRiskPct: 50,
    });
    show('HELPER_QUALITY', { inSpec, outProtein, outMoisture, outGerm, donOut });
    show('HELPER_CLAIM', {
      missing: maltingContractClaimStatus({}),
      missingOne: maltingContractClaimStatus({ proteinPct: 11, moisturePct: 12 }),
      inSpec: maltingContractClaimStatus({
        proteinPct: 11,
        moisturePct: 12,
        germinationPct: 96,
      }),
      outProtein: maltingContractClaimStatus({
        proteinPct: 14,
        moisturePct: 12,
        germinationPct: 96,
      }),
      outGerm: maltingContractClaimStatus({
        proteinPct: 11,
        moisturePct: 12,
        germinationPct: 92,
      }),
    });
    show('HELPER_SETTLEMENT', {
      inSpec: maltingBarleySettlementCents({
        quantity: 1000,
        contractPriceCents: 600,
        feedPriceCents: 410,
        discountCents: 0,
        specsMet: true,
      }),
      outOfSpec: maltingBarleySettlementCents({
        quantity: 1000,
        contractPriceCents: 600,
        feedPriceCents: 410,
        discountCents: 0,
        specsMet: false,
      }),
      callerDiscountClamped: maltingBarleySettlementCents({
        quantity: 1000,
        contractPriceCents: 600,
        feedPriceCents: 410,
        discountCents: 9999,
        specsMet: false,
      }),
    });
  },

  async settle() {
    const s = await open('1');
    const contractId = await signMalting(s);
    // in-spec lot
    const inLot = barleyLot('L-MALT-IN', {
      grade: 'malting',
      proteinPct: 11,
      germinationPct: 96,
      withIdentity: true,
      seedLotId: 'SEED-BARLEY-1',
    });
    withChain(s, inLot);
    const state1 = s.run.state as any;
    stage(s, {
      inventory: [
        ...state1.inventory,
        barleyLot('L-MALT-OUT', {
          grade: 'feed',
          proteinPct: 14,
          germinationPct: 96,
          withIdentity: true,
          seedLotId: 'SEED-BARLEY-1',
        }),
      ],
    });
    const before = (s.run.state as any).finance.cashCents;
    const navBefore = computeNav(s.run.state as any).total;
    const settledIn = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-IN',
      quantity: 1000,
    });
    const afterIn = (s.run.state as any).finance.cashCents;
    const navAfterIn = computeNav(s.run.state as any).total;
    show('SETTLE_IN_SPEC', {
      code: settledIn.code,
      cashDelta: afterIn - before,
      navDelta: navAfterIn - navBefore,
      data: settledIn.data,
    });
    const navBeforeOut = computeNav(s.run.state as any).total;
    const settledOut = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-OUT',
      quantity: 1000,
    });
    const afterOut = (s.run.state as any).finance.cashCents;
    show('SETTLE_OUT_OF_SPEC', {
      code: settledOut.code,
      cashDelta: afterOut - afterIn,
      navDelta: computeNav(s.run.state as any).total - navBeforeOut,
      data: settledOut.data,
    });
  },

  async callerPrice() {
    const s = await open('1');
    const contractId = await signMalting(s);
    withChain(
      s,
      barleyLot('L-MALT-CALLER', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
        withIdentity: true,
        seedLotId: 'SEED-BARLEY-1',
      }),
    );
    const before = (s.run.state as any).finance.cashCents;
    const res = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-CALLER',
      quantity: 1000,
      maltingPriceCentsPerBu: 9999,
      feedPriceCentsPerBu: 9999,
      priceCentsPerUnit: 9999,
      discountCents: 9999,
      proteinPct: 12,
      moisturePct: 12,
      germinationPct: 99,
      malting: true,
    });
    show('CALLER_PRICE', {
      code: res.code,
      cashDelta: (s.run.state as any).finance.cashCents - before,
      data: res.data,
    });
  },

  async missingDoc() {
    const s = await open('1');
    const signed = await invokeTool(s, 'sign_specialty_contract', {
      programmeId: 'malting_barley',
      deliveryDay: 1,
    });
    const contractId = (signed.data as any)?.contractId;
    withChain(
      s,
      barleyLot('L-MALT-NODOC', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
        withIdentity: true,
        seedLotId: 'SEED-BARLEY-1',
      }),
    );
    const res = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-NODOC',
      quantity: 1000,
    });
    show('MISSING_DOC', { code: res.code, data: res.data });
  },

  async missingSpec() {
    const s = await open('1');
    const contractId = await signMalting(s);
    withChain(
      s,
      barleyLot('L-MALT-NOSPEC', {
        grade: 'malting',
        withReport: false,
        withIdentity: true,
        seedLotId: 'SEED-BARLEY-1',
      }),
    );
    const res = await invokeTool(s, 'settle_specialty_contract', {
      contractId,
      lotId: 'L-MALT-NOSPEC',
      quantity: 1000,
    });
    show('MISSING_SPEC', { code: res.code, data: res.data });
  },

  async noContract() {
    // A malting-grade lot settled with no signed contract and no contractId.
    const s = await open('1');
    const lot = barleyLot('L-MALT-NOCONTRACT', {
      grade: 'malting',
      proteinPct: 11,
      germinationPct: 96,
      withIdentity: true,
      seedLotId: 'SEED-BARLEY-1',
    });
    withChain(s, lot);
    const before = (s.run.state as any).finance.cashCents;
    const res = await invokeTool(s, 'settle_specialty_contract', {
      lotId: 'L-MALT-NOCONTRACT',
      quantity: 1000,
      contractKind: 'malting_barley',
    });
    show('NO_CONTRACT', {
      code: res.code,
      cashDelta: (s.run.state as any).finance.cashCents - before,
      data: res.data,
    });
  },

  async noContractOutOfSpec() {
    // A feed-grade, out-of-spec barley lot whose only evidence is a persisted
    // malting_barley identity record, with no signed contract.
    const s = await open('1');
    const lot = barleyLot('L-MALT-NOCONTRACT-OUT', {
      grade: 'feed',
      proteinPct: 14,
      germinationPct: 96,
      withIdentity: true,
      seedLotId: 'SEED-BARLEY-1',
    });
    withChain(s, lot);
    const before = (s.run.state as any).finance.cashCents;
    const res = await invokeTool(s, 'settle_specialty_contract', {
      lotId: 'L-MALT-NOCONTRACT-OUT',
      quantity: 1000,
    });
    show('NO_CONTRACT_OUT_OF_SPEC', {
      code: res.code,
      cashDelta: (s.run.state as any).finance.cashCents - before,
      data: res.data,
    });
  },

  async sampleBypass() {
    const s = await open('1');
    const lot = barleyLot('L-MALT-BYPASS', {
      grade: 'feed',
      proteinPct: 14,
      germinationPct: 92,
      seedLotId: 'SEED-BARLEY-1',
    });
    withChain(s, lot);
    // Public surface: record isolation, then sample the lot under the malting
    // programme WITHOUT signing a contract.
    const iso = await invokeTool(s, 'record_isolation', {
      lotId: 'L-MALT-BYPASS',
      distanceM: 50,
      neighbouringCrop: 'corn',
    });
    show('BYPASS_ISOLATION', { code: iso.code });
    const sample = await invokeTool(s, 'sample_lot', {
      lotId: 'L-MALT-BYPASS',
      programmeId: 'malting_barley',
    });
    show('BYPASS_SAMPLE', { code: sample.code, data: sample.data });
    const before = (s.run.state as any).finance.cashCents;
    const settled = await invokeTool(s, 'settle_specialty_contract', {
      lotId: 'L-MALT-BYPASS',
      quantity: 1000,
    });
    show('BYPASS_SETTLE', {
      code: settled.code,
      cashDelta: (s.run.state as any).finance.cashCents - before,
      data: settled.data,
    });
  },

  async elevator() {
    const s = await open('1');
    // No signed contract exists anywhere in this state.
    const inLot = {
      ...barleyLot('L-ELEV-MALT', {
        grade: 'malting',
        proteinPct: 11,
        germinationPct: 96,
        seedLotId: 'SEED-BARLEY-1',
      }),
      storageStructureId: 'elevator',
    };
    const outLot = {
      ...barleyLot('L-ELEV-FEED', {
        grade: 'feed',
        proteinPct: 14,
        germinationPct: 96,
        seedLotId: 'SEED-BARLEY-1',
      }),
      storageStructureId: 'elevator',
    };
    withChain(s, inLot);
    const st = s.run.state as any;
    stage(s, { inventory: [...st.inventory, outLot] });
    const before = (s.run.state as any).finance.cashCents;
    const resIn = await invokeTool(s, 'settle_elevator', {
      lotId: 'L-ELEV-MALT',
      crop: 'barley',
      quantity: 1000,
    });
    const afterIn = (s.run.state as any).finance.cashCents;
    show('ELEVATOR_MALT', {
      code: resIn.code,
      cashDelta: afterIn - before,
      maltingApplied: (resIn.data as any)?.maltingApplied,
      maltingRevenueCents: (resIn.data as any)?.maltingRevenueCents,
      price: (resIn.data as any)?.priceCentsPerUnit,
      ignoredArgs: (resIn.data as any)?.ignoredArgs,
      data: resIn.data,
    });
    const resOut = await invokeTool(s, 'settle_elevator', {
      lotId: 'L-ELEV-FEED',
      crop: 'barley',
      quantity: 1000,
    });
    show('ELEVATOR_FEED', {
      code: resOut.code,
      cashDelta: (s.run.state as any).finance.cashCents - afterIn,
      maltingApplied: (resOut.data as any)?.maltingApplied,
      maltingRevenueCents: (resOut.data as any)?.maltingRevenueCents,
      price: (resOut.data as any)?.priceCentsPerUnit,
      data: resOut.data,
    });
  },
};

const requested = process.argv[2] ?? 'all';
const names = requested === 'all' ? Object.keys(cases) : [requested];
for (const name of names) {
  const fn = cases[name];
  if (fn === undefined) {
    console.error(`unknown case ${name}`);
    process.exit(1);
  }
  await fn();
}
