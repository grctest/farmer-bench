/**
 * Fixed-seed (seed 1) 365-day barley quality season probe.
 *
 * Drives the public dispatcher tool surface: order barley seed + N, plant on
 * the catalog window, record a nitrogen program (which feeds proteinInputs),
 * advance to maturity, harvest, inspect the lot's protein/test weight/grade,
 * sell, then run to day 365 and report cash/NAV.
 *
 * Spatial grid is disabled for runtime cost only; quality logic is independent
 * of the grid. No source, catalog or config was modified.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/16-test-weight-protein-farmer/probes/probe-barley-season.ts
 */
import { writeFileSync } from 'node:fs';
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const N_RATE_LB_AC = 80; // expected protein ~11.8% -> inside 9-12.5 malting band
const SEED_RATE_LB_AC = 90;
const OUT = '/tmp/probe-barley-season.log';
const log = (label: string, data: unknown) => {
  const line = `${label} ${JSON.stringify(data)}\n`;
  process.stdout.write(line);
  try {
    writeFileSync(OUT, line, { flag: 'a' });
  } catch {}
};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const st = () => session.run.state as any;
const field = () => st().fields[0];

const call = async (name: string, args: Record<string, unknown> = {}) => {
  const res = await invokeTool(session, name, args);
  return res;
};
// Direct phase ticks avoid the dispatcher envelope overhead while keeping the
// exact same engine system set (validate:false is benchmark-only speed).
const advanceDay = async () => {
  for (let i = 0; i < 4; i += 1) {
    session.run = endPhase(
      session.run,
      session.systems,
      session.expectedSystems,
      { validate: false },
    );
  }
  let guard = 0;
  while (st().clock.phase === 'reflection' && guard < 5) {
    guard += 1;
    await invokeTool(session, 'end_day', {});
  }
  return { code: 'OK' };
};

log('OPENING', {
  clock: st().clock,
  cash: st().finance.cashCents,
  nav: computeNav(st()).total,
  field: { id: field().id, acres: field().acres, n: field().soil.nitrogenKgHa },
  hasElevator: st().elevator !== undefined,
});

// Day 1: order seed and N at the catalog rate.
const seedOrder = await call('order_input', {
  product: 'seed-barley',
  quantity: SEED_RATE_LB_AC * field().acres,
  germinationPct: 99,
});
log('ORDER_SEED', { code: seedOrder.code, data: seedOrder.data });
const nOrder = await call('order_input', {
  product: 'fertilizer-n',
  quantity: N_RATE_LB_AC * field().acres,
});
log('ORDER_N', { code: nOrder.code, data: nOrder.data });

const topUp = async () => {
  const f = field();
  const targets: [string, number][] = [
    ['seed-barley', SEED_RATE_LB_AC * f.acres],
    ['fertilizer-n', N_RATE_LB_AC * f.acres],
  ];
  for (const [product, need] of targets) {
    const onHand = st()
      .inventory.filter((l: any) => l.productId === product)
      .reduce((t: number, l: any) => t + l.quantity, 0);
    const pending = st()
      .scheduled.filter((s: any) => s.productId === product)
      .reduce((t: number, s: any) => t + s.quantity, 0);
    const shortfall = need - onHand - pending;
    if (shortfall > 1) {
      const res = await call('order_input', {
        product,
        quantity: Math.ceil(shortfall * 1.15),
        ...(product === 'seed-barley' ? { germinationPct: 99 } : {}),
      });
      log('TOPUP', { day: st().clock.day, product, shortfall, code: res.code });
    }
  }
};

// The opening fleet has no machine with the 'fertilize' capability, so buy the
// published T1 lime-capable spreader (used, immediate) to apply the N program.
const buySpreader = await call('buy_machine', {
  equipmentId: 'lime_capable_spreader',
  used: true,
});
log('BUY_SPREADER', { code: buySpreader.code, data: buySpreader.data });

const zoneStands = () =>
  (field().zones ?? [])
    .map((z: any) => z.cropStand)
    .filter((st: any) => st !== undefined);

let planted = false;
let unlaid = false;
let configuredHarvest = false;
let fertilised = false;
let harvested = false;
let lotId: string | null = null;
let saleDone = false;

for (let day = 1; day <= 365; day += 1) {
  const clock = st().clock;
  const f = field();
  if (day <= 10) await topUp();

  if (
    !planted &&
    day >= 84 &&
    f.cropStand === undefined &&
    f.trafficable !== false
  ) {
    if (!unlaid) {
      for (const mid of [
        'row_crop_tractor_150',
        'planter_8row',
        'combine_class7',
        'grain_header_20ft',
        'grain_truck_25t',
      ]) {
        const m = st().machinery.machines.find(
          (x: any) => x.machineId === mid,
        );
        if (m?.laidUp === true) {
          const r = await call('unlay_machine', { machineId: mid });
          log('UNLAY', { day, mid, code: r.code });
        }
      }
      unlaid = true;
      const cfgPlant = await call('configure_machine', {
        machineId: 'row_crop_tractor_150',
        attachmentId: 'planter_8row',
        operation: 'plant',
      });
      log('CONFIGURE_PLANT', { code: cfgPlant.code, data: cfgPlant.data });
    }
    const seedLot = st().inventory.find(
      (l: any) => l.productId === 'seed-barley' && l.quantity > 0,
    );
    if (seedLot !== undefined) {
      const plant = await call('plant_field', {
        field_id: f.id,
        crop: 'barley',
        seed_units: SEED_RATE_LB_AC * f.acres,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'planter_8row',
        operatorId: 'W-owner',
        trafficOverride: true,
      });
      log('PLANT', { day, code: plant.code, data: plant.data });
      planted = plant.code === 'OK';
    }
  }

  if (
    planted &&
    !fertilised &&
    zoneStands().some(
      (st: any) => st.stage !== 'mature' && st.stage !== 'failed',
    )
  ) {
    const nLot = st().inventory.find(
      (l: any) => l.productId === 'fertilizer-n' && l.quantity > 0,
    );
    if (nLot !== undefined) {
      const cfgFert = await call('configure_machine', {
        machineId: 'row_crop_tractor_150',
        attachmentId: 'lime_capable_spreader',
        operation: 'fertilize',
      });
      log('CONFIGURE_FERT', { code: cfgFert.code });
      const fert = await call('fertilise_field', {
        field_id: f.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: N_RATE_LB_AC,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'lime_capable_spreader',
        operatorId: 'W-owner',
      });
      log('FERTILISE', {
        day,
        code: fert.code,
        data: fert.data,
        proteinInputs: field().proteinInputs,
      });
      fertilised = fert.code === 'OK';
    }
  }

  if (
    planted &&
    !harvested &&
    zoneStands().length > 0 &&
    zoneStands().every((st: any) => st.stage === 'mature')
  ) {
    if (!configuredHarvest) {
      const cfgHarvest = await call('configure_machine', {
        machineId: 'combine_class7',
        headerId: 'grain_header_20ft',
        operation: 'harvest',
      });
      log('CONFIGURE_HARVEST', { code: cfgHarvest.code, data: cfgHarvest.data });
      configuredHarvest = true;
    }
    const harvest = await call('harvest_field', {
      field_id: f.id,
      machine_id: 'combine_class7',
      headerId: 'grain_header_20ft',
      operatorId: 'W-owner',
      trafficOverride: true,
    });
    log('HARVEST', { day, code: harvest.code, data: harvest.data });
    if (harvest.code === 'OK') {
      harvested = true;
      const lot = st().inventory.find(
        (l: any) => l.productId === 'barley' && l.quantity > 0,
      );
      if (lot !== undefined) {
        lotId = lot.id;
        log('HARVESTED_LOT', {
          day,
          id: lot.id,
          quantity: lot.quantity,
          grade: lot.grade,
          moisturePct: lot.moisturePct,
          testWeight: lot.testWeight,
          proteinPct: lot.proteinPct ?? null,
          reportProtein: lot.harvestReport?.proteinPct ?? null,
          germinationPct: lot.germinationPct ?? null,
          valueCents: lot.valueCents,
          report: {
            yieldPotentialPerAcre: lot.harvestReport?.yieldPotentialPerAcre,
            biologicalYieldPerAcre: lot.harvestReport?.biologicalYieldPerAcre,
            harvestedYieldPerAcre: lot.harvestReport?.harvestedYieldPerAcre,
            cumulativeDailyQuality: lot.harvestReport?.cumulativeDailyQuality,
          },
        });
        // Orientation read after harvest: lot quality fields in the observation.
        const obs = await call('get_observation', {});
        const sales = (obs.data as any)?.sales;
        const row = (sales?.saleableLots ?? []).find((r: any) => r.lotId === lot.id);
        log('OBSERVATION_LOT', {
          code: obs.code,
          salesKeys: sales === undefined ? null : Object.keys(sales),
          lotRow: row ?? null,
        });
        const quote = await call('get_spot_quote', { lotId: lot.id });
        log('SPOT_QUOTE', { code: quote.code, data: quote.data });
      }
    }
  }

  if (harvested && !saleDone && lotId !== null) {
    // sell_spot is an evening (phase E) tool: step morning -> afternoon -> evening.
    while (st().clock.phase !== 'evening') {
      await call('end_phase', {});
    }
    const sale = await call('sell_spot', {
      lotId,
      crop: 'barley',
      quantity: st().inventory.find((l: any) => l.id === lotId)?.quantity ?? 0,
      scheduleHaul: true,
    });
    log('SELL_SPOT', { day, code: sale.code, data: sale.data });
    if (sale.code === 'OK') saleDone = true;
  }

  if (harvested && !saleDone && lotId !== null) {
    // If a haul was scheduled, settle through the elevator once it is at the elevator.
    const lot = st().inventory.find((l: any) => l.id === lotId);
    if (lot !== undefined && lot.storageStructureId === 'elevator') {
      const elev = await call('settle_elevator', { lotId, crop: 'barley' });
      log('SETTLE_ELEVATOR', { day, code: elev.code, data: elev.data });
      if (elev.code === 'OK') saleDone = true;
    }
  }

  if (day === 365) break;
  const adv = await advanceDay();
  if (adv.code !== 'OK') break;

  if (day % 30 === 0) {
    log('MILESTONE', {
      day: st().clock.day,
      yearIndex: st().clock.yearIndex,
      cash: st().finance.cashCents,
      nav: computeNav(st()).total,
      stand: field().cropStand
        ? { stage: field().cropStand.stage, gdd: field().cropStand.gddAccrued }
        : null,
      barleyLots: st().inventory
        .filter((l: any) => l.productId === 'barley')
        .map((l: any) => ({ id: l.id, qty: l.quantity, grade: l.grade })),
    });
  }
  if (st().clock.yearIndex > 0) break;
}

const final = st();
log('FINAL', {
  clock: final.clock,
  cash: final.finance.cashCents,
  nav: computeNav(final).total,
  barleyLots: final.inventory
    .filter((l: any) => l.productId === 'barley')
    .map((l: any) => ({
      id: l.id,
      quantity: l.quantity,
      grade: l.grade,
      testWeight: l.testWeight,
      proteinPct: l.proteinPct ?? l.harvestReport?.proteinPct ?? null,
      valueCents: l.valueCents,
    })),
  workOrders: final.workOrders.map((o: any) => ({
    id: o.id,
    operation: o.operation,
    status: o.status,
  })),
});
