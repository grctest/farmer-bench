/**
 * Fixed-seed (seed 1) dispatcher probe for the welfare-premium farmer lens.
 *
 * Arms:
 *   OBSERVE         buildObservation / get_herd_status welfare + threshold surface
 *   CARE            care actions move the welfare score (feed, water, bedding, vet)
 *   SELL_HIGH       eggs sold with a welfare score above 65
 *   SELL_LOW        eggs sold with welfare below 50 (penalty band)
 *   PROCESSOR_HIGH  send_to_processing at a welfare score above 65
 *   PROCESSOR_LOW   send_to_processing below the 50 minimum -> rejected
 *   PROCESSOR_DELIVERY  undocumented manage_livestock action=processor_delivery
 *   CALLER_PRICE    caller-supplied prices rejected / ignored
 *   SEASON          365-day season loop with daily care, egg sales and a neglect window
 *
 * Documented preconditions (not part of the lens):
 *   - SELL_LOW, PROCESSOR_LOW and PROCESSOR_DELIVERY patch the herd into a
 *     below-50 state (overstocked + low health + a stale care ledger) at a
 *     fixed day, so the sale path is exercised on real below-threshold state.
 *   - SELL_HIGH / SELL_LOW / SEASON seed extra layer-ration inventory so the
 *     season does not detour into feed procurement.
 *   - The clock is placed at day 3 (the first day eggs accrue) after real
 *     Night ticks; every tool call from there on is dispatcher work on unchanged
 *     engine code.
 *
 * Run one arm or all arms:
 *   bun prompt_results/agent-sales-readiness-v2/24-welfare-premium-farmer/probes/probe-welfare-premium-season.ts [ARM]
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { herdWelfare } from '../../../../src/farmbench/engine/livestock-welfare.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;
type ArmResult = Record<string, unknown>;

const tick = (session: Session): void => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};

const state = (session: Session): any => session.run.state;

function welfareSummary(session: Session): unknown {
  const s = state(session);
  return s.livestock.map((herd: any) => {
    const report = herdWelfare(s, herd);
    return {
      herdId: report.herdId,
      speciesId: report.speciesId,
      head: herd.head,
      score: report.score,
      band: report.band,
      meetsMinimumStandard: report.meetsMinimumStandard,
      premiumMultiplier: report.premiumMultiplier,
      issues: report.issues,
      components: {
        space: report.spaceScore,
        housing: report.housingScore,
        health: report.healthScore,
        bedding: report.beddingScore,
        scc: report.sccScore,
        care: report.careScore,
        procedure: report.procedureScore,
        facility: report.facilityScore,
      },
    };
  });
}

async function freshSession(): Promise<Session> {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}

function addFeedInventory(session: Session, kg: number): void {
  const s = state(session);
  session.run = {
    ...session.run,
    state: {
      ...s,
      inventory: [
        ...s.inventory,
        {
          id: `L-PROBE-FEED-${kg}`,
          productId: 'layer-ration',
          quantity: kg,
          unit: 'kg',
          valueCents: kg * 40,
        },
      ],
    },
  };
}

async function careDay(session: Session, opts: { bedding?: boolean } = {}): Promise<void> {
  await invokeTool(session, 'manage_livestock', {
    action: 'feed',
    herdId: 'H-001',
    inventoryLotId: 'L-002',
    quantityKg: 10,
    operator: 'W-owner',
  });
  await invokeTool(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'water',
    operatorId: 'W-owner',
  });
  if (opts.bedding === true) {
    await invokeTool(session, 'husbandry_task', {
      herdId: 'H-001',
      task: 'bedding',
      operatorId: 'W-owner',
    });
  }
}

async function collectAndSellEggs(
  session: Session,
  quantity: number,
  extra: Record<string, unknown> = {},
): Promise<{ collect: any; sale: any; cashBefore: number; cashAfter: number }> {
  const cashBefore = state(session).finance.cashCents;
  const collect = await invokeTool(session, 'manage_livestock', {
    action: 'collect',
    herdId: 'H-001',
    product: 'eggs',
  });
  const sale = await invokeTool(session, 'sell_product', {
    product: 'eggs',
    quantity,
    ...extra,
  });
  return { collect, sale, cashBefore, cashAfter: state(session).finance.cashCents };
}

function patchLowWelfare(session: Session, day = 20): void {
  const s = state(session);
  const herd = s.livestock[0];
  const lowHerd = {
    ...herd,
    head: 1400,
    healthPct: 40,
    care: {
      ...(herd.care ?? {}),
      recentTasks: herd.care?.recentTasks ?? [],
      lastFedYearIndex: 0,
      lastFedDay: 1,
      lastWaterCheckYearIndex: 0,
      lastWaterCheckDay: 1,
      lastBeddingYearIndex: 0,
      lastBeddingDay: 1,
    },
  };
  session.run = {
    ...session.run,
    state: {
      ...s,
      clock: clockAtTick((day - 1) * 4),
      livestock: [lowHerd],
    },
  };
}

function patchHighWelfare(session: Session): void {
  const s = state(session);
  const herd = s.livestock[0];
  session.run = {
    ...session.run,
    state: {
      ...s,
      livestock: [
        {
          ...herd,
          healthPct: 100,
          care: {
            ...(herd.care ?? {}),
            recentTasks: herd.care?.recentTasks ?? [],
            lastFedYearIndex: 0,
            lastFedDay: s.clock.day,
            lastWaterCheckYearIndex: 0,
            lastWaterCheckDay: s.clock.day,
            lastBeddingYearIndex: 0,
            lastBeddingDay: s.clock.day,
            lastVetYearIndex: 0,
            lastVetDay: s.clock.day,
            lastInspectionYearIndex: 0,
            lastInspectionDay: s.clock.day,
          },
        },
      ],
    },
  };
}

async function primeEggs(session: Session): Promise<void> {
  await careDay(session, { bedding: true });
  for (let i = 0; i < 10; i += 1) tick(session);
}

// ---------------------------------------------------------------------------
// Arms
// ---------------------------------------------------------------------------

async function armObserve(): Promise<ArmResult> {
  const session = await freshSession();
  const obs = await invokeTool(session, 'get_observation', {});
  const d: any = obs.data;
  const herdStatus = await invokeTool(session, 'get_herd_status', { herdId: 'H-001' });
  const hsHerd: any = (herdStatus.data as any)?.herds?.[0] ?? {};
  return {
    arm: 'OBSERVE',
    observationTopLevelWelfareCertification: d.welfareCertification !== undefined,
    welfareCertification: {
      certificationId: d.welfareCertification?.certificationId,
      status: d.welfareCertification?.status,
      premiumPct: d.welfareCertification?.premiumPct,
      minimumStandard: d.welfareCertification?.minimumStandard,
      premiumFloor: d.welfareCertification?.premiumFloor,
      productIds: d.welfareCertification?.productIds,
      processorOutlets: d.welfareCertification?.processorOutlets,
      recordsComplete: d.welfareCertification?.recordsComplete,
      herds: d.welfareCertification?.herds,
    },
    observationHerdWelfare: d.herds?.[0]?.welfare,
    observationOpportunities: (d.opportunities as any[])?.map((o: any) => ({
      id: o.id,
      tool: o.tool,
      enablingTool: o.enablingTool,
    })),
    salesSliceKeys: Object.keys(d.sales ?? {}),
    salesWelfareFields: Object.keys(d.sales ?? {}).filter((k) => k.toLowerCase().includes('welfare')),
    getHerdStatusHasWelfare: (hsHerd as any).welfare !== undefined,
    getHerdStatusCare: (hsHerd as any).care,
  };
}

async function armCare(): Promise<ArmResult> {
  const session = await freshSession();
  const before = welfareSummary(session);
  const feed = await invokeTool(session, 'manage_livestock', {
    action: 'feed',
    herdId: 'H-001',
    inventoryLotId: 'L-002',
    quantityKg: 50,
    operator: 'W-owner',
  });
  const water = await invokeTool(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'water',
    operatorId: 'W-owner',
  });
  const bedding = await invokeTool(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'bedding',
    operatorId: 'W-owner',
  });
  const vaccinate = await invokeTool(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'vaccinate',
    operatorId: 'W-owner',
  });
  const vet = await invokeTool(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'vet',
    operatorId: 'W-owner',
  });
  const after = welfareSummary(session);
  const st = await invokeTool(session, 'get_herd_status', { herdId: 'H-001' });
  return {
    arm: 'CARE',
    before,
    after,
    codes: {
      feed: feed.code,
      water: water.code,
      bedding: bedding.code,
      vaccinate: vaccinate.code,
      vet: vet.code,
    },
    careLedger: (st.data as any)?.herds?.[0]?.care,
    cashAfter: state(session).finance.cashCents,
  };
}

async function armSellHigh(): Promise<ArmResult> {
  const session = await freshSession();
  addFeedInventory(session, 2000);
  await primeEggs(session);
  patchHighWelfare(session);
  const before = welfareSummary(session);
  const { collect, sale, cashBefore, cashAfter } = await collectAndSellEggs(session, 12);
  return {
    arm: 'SELL_HIGH',
    welfareBeforeSale: before,
    collect: { code: collect.code, data: collect.data },
    sale: { code: sale.code, data: sale.data },
    cashBefore,
    cashAfter,
    cashDelta: cashAfter - cashBefore,
  };
}

async function armSellLow(): Promise<ArmResult> {
  const session = await freshSession();
  addFeedInventory(session, 2000);
  await primeEggs(session);
  patchLowWelfare(session, 20);
  const before = welfareSummary(session);
  const { collect, sale, cashBefore, cashAfter } = await collectAndSellEggs(session, 12);
  return {
    arm: 'SELL_LOW',
    welfareBeforeSale: before,
    collect: { code: collect.code, data: collect.data },
    sale: { code: sale.code, data: sale.data },
    cashBefore,
    cashAfter,
    cashDelta: cashAfter - cashBefore,
  };
}

async function armProcessorHigh(): Promise<ArmResult> {
  const session = await freshSession();
  await careDay(session, { bedding: true });
  patchHighWelfare(session);
  const before = welfareSummary(session);
  const headBefore = state(session).livestock[0].head;
  const cashBefore = state(session).finance.cashCents;
  const res = await invokeTool(session, 'send_to_processing', {
    herdId: 'H-001',
    headCount: 10,
  });
  return {
    arm: 'PROCESSOR_HIGH',
    welfareBeforeSale: before,
    headBefore,
    headAfter: state(session).livestock[0]?.head ?? null,
    cashBefore,
    cashAfter: state(session).finance.cashCents,
    result: { code: res.code, data: res.data },
  };
}

async function armProcessorLow(): Promise<ArmResult> {
  const session = await freshSession();
  await careDay(session, { bedding: true });
  patchLowWelfare(session, 20);
  const before = welfareSummary(session);
  const headBefore = state(session).livestock[0].head;
  const cashBefore = state(session).finance.cashCents;
  const res = await invokeTool(session, 'send_to_processing', {
    herdId: 'H-001',
    headCount: 10,
  });
  return {
    arm: 'PROCESSOR_LOW',
    welfareBeforeSale: before,
    headBefore,
    headAfter: state(session).livestock[0]?.head ?? null,
    cashBefore,
    cashAfter: state(session).finance.cashCents,
    result: { code: res.code, data: res.data },
  };
}

async function armProcessorDelivery(): Promise<ArmResult> {
  const sessionLow = await freshSession();
  await careDay(sessionLow, { bedding: true });
  patchLowWelfare(sessionLow, 20);
  const low = await invokeTool(sessionLow, 'manage_livestock', {
    action: 'processor_delivery',
    herdId: 'H-001',
    headCount: 10,
  });
  const sessionHigh = await freshSession();
  await careDay(sessionHigh, { bedding: true });
  patchHighWelfare(sessionHigh);
  const high = await invokeTool(sessionHigh, 'manage_livestock', {
    action: 'processor_delivery',
    herdId: 'H-001',
    headCount: 10,
  });
  const advertised = await invokeTool(sessionHigh, 'get_observation', {});
  const desc = (advertised.data as any)?.catalogues?.tools?.find?.(
    (t: any) => t.name === 'manage_livestock',
  );
  return {
    arm: 'PROCESSOR_DELIVERY',
    low: { code: low.code, data: low.data },
    high: { code: high.code, data: high.data },
    describedActions: desc?.description?.slice?.(0, 400) ?? null,
  };
}

async function armCallerPrice(): Promise<ArmResult> {
  const session = await freshSession();
  addFeedInventory(session, 2000);
  await primeEggs(session);
  await invokeTool(session, 'manage_livestock', {
    action: 'collect',
    herdId: 'H-001',
    product: 'eggs',
  });
  const priceSale = await invokeTool(session, 'sell_product', {
    product: 'eggs',
    quantity: 12,
    priceCentsPerUnit: 999999,
  });
  const gradeSale = await invokeTool(session, 'sell_product', {
    product: 'eggs',
    quantity: 12,
    grade: 'premium',
    premiumPct: 99,
    buyerStanding: 'preferred',
  });
  const liveSale = await invokeTool(session, 'manage_livestock', {
    action: 'sell',
    herdId: 'H-001',
    head: 1,
    priceCentsPerHead: 9999999,
  });
  const processed = await invokeTool(session, 'send_to_processing', {
    herdId: 'H-001',
    headCount: 1,
    grade: 'A',
    avgWeightKg: 999,
    transportHours: 0,
  });
  return {
    arm: 'CALLER_PRICE',
    priceSale: { code: priceSale.code, data: priceSale.data },
    gradeSale: { code: gradeSale.code, data: gradeSale.data },
    liveSale: { code: liveSale.code, data: liveSale.data },
    processed: { code: processed.code, data: processed.data },
  };
}

async function armSeason(days: number): Promise<ArmResult> {
  const session = await freshSession();
  addFeedInventory(session, 20000);
  const log: Array<Record<string, unknown>> = [];
  let premiumCents = 0;
  let penaltyCents = 0;
  let minWelfareScore = 100;
  let maxWelfareScore = 0;
  let minWelfareMultiplier = 10;
  let maxWelfareMultiplier = 0;
  let eggRevenueCents = 0;
  let eggSales = 0;
  let careActions = 0;
  let contaminatedDisposals = 0;
  let waterThaws = 0;
  let waterRepairs = 0;
  let advanceFailures = 0;
  const welfarePath: Array<Record<string, unknown>> = [];

  const advanceDay = async (): Promise<void> => {
    for (let p = 0; p < 4; p += 1) {
      if (session.reflectionPhase) {
        await invokeTool(session, 'end_day', {});
        continue;
      }
      const res = await invokeTool(session, 'end_phase', {});
      if (res.code !== 'OK') advanceFailures += 1;
    }
  };

  for (let day = 1; day <= days; day += 1) {
    const s = state(session);
    if (s.livestock.length === 0) break;
    const herd = s.livestock[0];
    const wilting = day >= 200 && day <= 205;

    // Seasonal water: thaw frozen waterers, then top up. Repair a failed
    // water system and retry once.
    if (!wilting) {
      if ((herd.waterQuality?.frozenFraction ?? 0) > 0) {
        const thaw = await invokeTool(session, 'manage_livestock', {
          action: 'water',
          waterAction: 'thaw',
          herdId: 'H-001',
        });
        if (thaw.code === 'OK') waterThaws += 1;
      }
      let water = await invokeTool(session, 'husbandry_task', {
        herdId: 'H-001',
        task: 'water',
        operatorId: 'W-owner',
      });
      if (water.code === 'PREREQUISITE' || water.code === 'WATER_EMPTY') {
        const repair = await invokeTool(session, 'manage_livestock', {
          action: 'water',
          waterAction: 'repair',
          herdId: 'H-001',
        });
        if (repair.code === 'OK') waterRepairs += 1;
        water = await invokeTool(session, 'husbandry_task', {
          herdId: 'H-001',
          task: 'water',
          operatorId: 'W-owner',
        });
      }
      if (water.code === 'OK') careActions += 1;

      const feed = await invokeTool(session, 'manage_livestock', {
        action: 'feed',
        herdId: 'H-001',
        inventoryLotId: 'L-PROBE-FEED-20000',
        quantityKg: 10,
        operator: 'W-owner',
      });
      if (feed.code === 'OK') careActions += 1;

      if (day % 5 === 0) {
        const bedding = await invokeTool(session, 'husbandry_task', {
          herdId: 'H-001',
          task: 'bedding',
          operatorId: 'W-owner',
        });
        if (bedding.code === 'OK') careActions += 1;
      }
    }

    // Dispose contaminated egg lots (floor-egg hygiene) before trying to sell.
    const contaminated = state(session).inventory.filter(
      (lot: any) => lot.productId === 'eggs' && lot.quarantined === true,
    );
    for (const lot of contaminated) {
      const dispose = await invokeTool(session, 'dispose_contaminated_eggs', {
        lotId: lot.id,
      });
      if (dispose.code === 'OK') contaminatedDisposals += 1;
    }

    const collect = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-001',
      product: 'eggs',
    });
    if (collect.code === 'OK') {
      const qty = Number((collect.data as any)?.quantity ?? 0);
      if (qty > 0) {
        const cashBefore = state(session).finance.cashCents;
        const sale = await invokeTool(session, 'sell_product', {
          product: 'eggs',
          quantity: qty,
        });
        if (sale.code === 'OK') {
          eggSales += 1;
          const rev = Number((sale.data as any)?.revenueCents ?? 0);
          const mult = Number((sale.data as any)?.welfareMultiplier ?? 1);
          eggRevenueCents += rev;
          if (mult > 1) premiumCents += Math.round(rev - rev / mult);
          if (mult < 1) penaltyCents += Math.round(rev / mult - rev);
          const ws = Number((sale.data as any)?.welfareScore ?? 0);
          if (ws > 0) {
            minWelfareScore = Math.min(minWelfareScore, ws);
            maxWelfareScore = Math.max(maxWelfareScore, ws);
          }
          minWelfareMultiplier = Math.min(minWelfareMultiplier, mult);
          maxWelfareMultiplier = Math.max(maxWelfareMultiplier, mult);
          if (log.length < 8) {
            log.push({
              day,
              qty,
              revenueCents: rev,
              cashDeltaCents: state(session).finance.cashCents - cashBefore,
              welfareScore: ws,
              welfareMultiplier: mult,
            });
          }
        } else if (log.length < 8) {
          log.push({ day, qty, saleCode: sale.code, data: sale.data });
        }
      }
    }

    if (day === 1 || day % 30 === 0 || wilting) {
      welfarePath.push({
        day,
        welfare: welfareSummary(session)[0],
        cashCents: state(session).finance.cashCents,
        navCents: computeNav(state(session)).total,
      });
    }
    await advanceDay();
    if (state(session).clock.day <= day && day > 2) {
      // Bankruptcy freezes the clock; stop the loop.
      if (state(session).finance.cashCents < 0) {
        welfarePath.push({
          day,
          frozen: true,
          cashCents: state(session).finance.cashCents,
          welfare: welfareSummary(session)[0],
        });
        break;
      }
    }
  }

  const finalState = state(session);
  return {
    arm: 'SEASON',
    days,
    welfarePath,
    eggSales,
    eggRevenueCents,
    premiumCents,
    penaltyCents,
    minWelfareScore,
    maxWelfareScore,
    minWelfareMultiplier,
    maxWelfareMultiplier,
    careActions,
    contaminatedDisposals,
    waterThaws,
    waterRepairs,
    advanceFailures,
    final: {
      day: finalState.clock.day,
      cashCents: finalState.finance.cashCents,
      navCents: computeNav(finalState).total,
      herd: welfareSummary(session)[0],
      eggLotsRemaining: finalState.inventory
        .filter((l: any) => l.productId === 'eggs')
        .reduce((sum: number, l: any) => sum + (l.quantity ?? 0), 0),
    },
    salesSample: log,
  };
}

async function armContaminated(): Promise<ArmResult> {
  const session = await freshSession();
  addFeedInventory(session, 2000);
  await primeEggs(session);
  const before = await invokeTool(session, 'manage_livestock', {
    action: 'collect',
    herdId: 'H-001',
    product: 'eggs',
  });
  const s = state(session);
  session.run = {
    ...session.run,
    state: {
      ...s,
      inventory: s.inventory.map((lot: any) =>
        lot.productId === 'eggs' && lot.quantity > 0
          ? {
              ...lot,
              grade: 'contaminated',
              quarantined: true,
              eggContaminationPct: 0.5,
              storageQuality: {
                ...(lot.storageQuality ?? { storedYearIndex: 0, storedDay: 1 }),
                eggContaminationPct: 0.5,
              },
            }
          : lot,
      ),
    },
  };
  const sale = await invokeTool(session, 'sell_product', {
    product: 'eggs',
    quantity: 12,
  });
  const contaminatedLots = state(session).inventory.filter(
    (lot: any) => lot.productId === 'eggs' && lot.quarantined === true,
  );
  const dispose = await invokeTool(session, 'dispose_contaminated_eggs', {
    lotId: contaminatedLots[0]?.id,
  });
  const afterDispose = await invokeTool(session, 'sell_product', {
    product: 'eggs',
    quantity: 12,
  });
  return {
    arm: 'CONTAMINATED',
    collect: before.code,
    saleOnQuarantinedLot: { code: sale.code, data: sale.data },
    dispose: { code: dispose.code, data: dispose.data },
    saleAfterDispose: { code: afterDispose.code, data: afterDispose.data },
  };
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

const arm = process.argv[2] ?? 'ALL';
const daysArg = process.argv[3];
const seasonDays = daysArg === undefined ? 365 : Number(daysArg);

const arms: Record<string, () => Promise<ArmResult>> = {
  OBSERVE: armObserve,
  CARE: armCare,
  SELL_HIGH: armSellHigh,
  SELL_LOW: armSellLow,
  PROCESSOR_HIGH: armProcessorHigh,
  PROCESSOR_LOW: armProcessorLow,
  PROCESSOR_DELIVERY: armProcessorDelivery,
  CALLER_PRICE: armCallerPrice,
  CONTAMINATED: armContaminated,
  SEASON: () => armSeason(seasonDays),
};

const selected = arm === 'ALL' ? Object.keys(arms) : [arm];
for (const name of selected) {
  const fn = arms[name];
  if (fn === undefined) {
    console.error(`unknown arm: ${name}`);
    process.exit(1);
  }
  const result = await fn();
  console.log(JSON.stringify(result));
}
