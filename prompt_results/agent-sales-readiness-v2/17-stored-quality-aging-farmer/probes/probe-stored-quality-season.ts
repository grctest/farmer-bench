/**
 * Fixed-seed (seed 1) stored-quality-aging probe.
 *
 * Drives the public dispatcher tool surface end-to-end for the storage-quality
 * value flow: plant/harvest corn_early, unload part of the harvest into the
 * only bushel bin (checking whether the bin-entry stamps the aging clock),
 * stamp/start the storage clock, watch the grade regrade US No. 1 -> US No. 2
 * -> US No. 3 as days pass, try drying after aging, then sell at the elevator
 * and run the season to day 365.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-stored-quality-season.ts
 */
import { writeFileSync } from 'node:fs';
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const CROP = 'corn_early';
const SEED_PRODUCT = 'seed-corn_early';
const SEED_RATE_SEEDS_AC = 33500;
const N_RATE_LB_AC = 180;
const OUT = '/tmp/probe-stored-quality-season.log';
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
const lotById = (id: string) => st().inventory.find((l: any) => l.id === id);

const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const advanceDay = async () => {
  for (let i = 0; i < 4; i += 1) {
    session.run = endPhase(session.run, session.systems, session.expectedSystems, {
      validate: false,
    });
  }
  if ((session as any).reflectionPhase === true) {
    await call('end_day', {});
  }
};

const toEvening = async () => {
  let guard = 0;
  while (st().clock.phase !== 'evening' && guard < 8) {
    guard += 1;
    await call('end_phase', {});
  }
};

log('OPENING', {
  clock: st().clock,
  cash: st().finance.cashCents,
  nav: computeNav(st()).total,
  field: { id: field().id, acres: field().acres },
  bins: (st().structures ?? [])
    .filter((s: any) => s.capacityUnit === 'bu')
    .map((s: any) => ({ id: s.id, capacity: s.capacity, condition: s.condition })),
});

// Day 1: order seed + N with headroom (orders may fill partially).
const seedOrder = await call('order_input', {
  product: SEED_PRODUCT,
  quantity: Math.ceil(SEED_RATE_SEEDS_AC * field().acres * 1.6),
});
log('ORDER_SEED', { code: seedOrder.code });
const nOrder = await call('order_input', {
  product: 'fertilizer-n',
  quantity: Math.ceil(N_RATE_LB_AC * field().acres * 1.6),
});
log('ORDER_N', { code: nOrder.code });
const buySpreader = await call('buy_machine', {
  equipmentId: 'lime_capable_spreader',
  used: true,
});
log('BUY_SPREADER', { code: buySpreader.code });

const zoneStands = () =>
  (field().zones ?? []).map((z: any) => z.cropStand).filter((s: any) => s !== undefined);
const binnedLot = () =>
  st().inventory.find(
    (l: any) => l.productId === CROP && typeof l.storageStructureId === 'string' && l.storageStructureId !== 'elevator',
  );

let planted = false;
let unlaid = false;
let configuredPlant = false;
let fertilised = false;
let configuredHarvest = false;
let harvested = false;
let harvestDay = 0;
let harvestGrade: string | null = null;
let binned = false;
let clockStamped = false;
let stampDay = 0;
let clockCheckDay = 0;
let dryTried = false;
let saleScheduled = false;
let settled = false;

for (let day = 1; day <= 365; day += 1) {
  const f = field();

  if (!planted && day >= 104 && day <= 155 && f.cropStand === undefined) {
    if (!unlaid) {
      for (const mid of [
        'row_crop_tractor_150',
        'planter_8row',
        'combine_class7',
        'grain_header_20ft',
        'grain_truck_25t',
      ]) {
        const m = st().machinery.machines.find((x: any) => x.machineId === mid);
        if (m?.laidUp === true) {
          const r = await call('unlay_machine', { machineId: mid });
          log('UNLAY', { day, mid, code: r.code });
        }
      }
      unlaid = true;
    }
    if (!configuredPlant) {
      const cfgPlant = await call('configure_machine', {
        machineId: 'row_crop_tractor_150',
        attachmentId: 'planter_8row',
        operation: 'plant',
      });
      configuredPlant = cfgPlant.code === 'OK';
      log('CONFIGURE_PLANT', { day, code: cfgPlant.code });
    }
    const seedNeed = SEED_RATE_SEEDS_AC * f.acres;
    const seedOnHand = st()
      .inventory.filter((l: any) => l.productId === SEED_PRODUCT)
      .reduce((t: number, l: any) => t + l.quantity, 0);
    if (seedOnHand < seedNeed) {
      const top = await call('order_input', {
        product: SEED_PRODUCT,
        quantity: Math.ceil((seedNeed - seedOnHand) * 1.25),
      });
      log('TOPUP_SEED', { day, need: seedNeed, onHand: seedOnHand, code: top.code });
    }
    if (seedOnHand >= seedNeed && configuredPlant) {
      const plant = await call('plant_field', {
        field_id: f.id,
        crop: CROP,
        seed_units: seedNeed,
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
    zoneStands().some((s: any) => s.stage !== 'mature' && s.stage !== 'failed')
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
      const fert = await call('fertilise_field', {
        field_id: f.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: N_RATE_LB_AC,
        machine_id: 'row_crop_tractor_150',
        attachmentId: 'lime_capable_spreader',
        operatorId: 'W-owner',
      });
      log('FERTILISE', { day, code: fert.code, cfg: cfgFert.code });
      fertilised = fert.code === 'OK';
    }
  }

  if (
    planted &&
    !harvested &&
    zoneStands().length > 0 &&
    zoneStands().every((s: any) => s.stage === 'mature')
  ) {
    if (!configuredHarvest) {
      const cfgHarvest = await call('configure_machine', {
        machineId: 'combine_class7',
        headerId: 'grain_header_20ft',
        operation: 'harvest',
      });
      configuredHarvest = cfgHarvest.code === 'OK';
      log('CONFIGURE_HARVEST', { day, code: cfgHarvest.code });
    }
    const harvest = await call('harvest_field', {
      field_id: f.id,
      machine_id: 'combine_class7',
      headerId: 'grain_header_20ft',
      operatorId: 'W-owner',
      trafficOverride: true,
    });
    log('HARVEST', { day, code: harvest.code });
    if (harvest.code === 'OK') {
      harvested = true;
      harvestDay = day;
      const lot = st().inventory.find((l: any) => l.productId === CROP && l.quantity > 0);
      if (lot !== undefined) {
        harvestGrade = lot.grade ?? null;
        log('HARVESTED_LOT', {
          day,
          id: lot.id,
          quantity: lot.quantity,
          grade: lot.grade,
          moisturePct: lot.moisturePct,
          testWeight: lot.testWeight ?? null,
          valueCents: lot.valueCents,
          storageQuality: lot.storageQuality ?? null,
        });
        const obs = await call('get_observation', {});
        const sales = (obs.data as any)?.sales;
        const storage = (obs.data as any)?.storage;
        log('OBSERVATION_AT_HARVEST', {
          code: obs.code,
          saleableLot: (sales?.saleableLots ?? []).find((r: any) => r.lotId === lot.id) ?? null,
          storageLots: (storage?.lots ?? []).map((r: any) => ({
            lotId: r.lotId,
            grade: r.grade,
            storedYearIndex: r.storedYearIndex,
            storedDay: r.storedDay,
            storageLossPct: r.storageLossPct,
            storability: r.storability,
          })),
        });
        const quote = await call('get_spot_quote', { lotId: lot.id });
        log('SPOT_QUOTE_AT_HARVEST', { code: quote.code, data: quote.data });
      }
    }
  }

  // Unload the combine tank into the only bushel bin (splits the harvest lot).
  if (harvested && !binned) {
    await toEvening();
    const bin = (st().structures ?? []).find((s: any) => s.capacityUnit === 'bu');
    if (bin !== undefined) {
      const unload = await call('unload_grain', {
        machineId: 'combine_class7',
        structureId: bin.id,
        bushels: 350,
      });
      log('UNLOAD_GRAIN', { day, code: unload.code, data: unload.data });
      if (unload.code === 'OK') {
        binned = true;
        const l = binnedLot();
        log('LOT_AFTER_UNLOAD', {
          day,
          id: l?.id,
          quantity: l?.quantity,
          grade: l?.grade,
          storageStructureId: l?.storageStructureId ?? null,
          storageQuality: l?.storageQuality ?? null,
        });
        clockCheckDay = day + 2;
      }
    }
  }

  // Two days after unload: verify whether the grade aged without an explicit
  // store_grain call (the unload path does not stamp storageQuality).
  if (binned && !clockStamped && day >= clockCheckDay) {
    const l = binnedLot();
    log('TWO_DAYS_AFTER_UNLOAD', {
      day,
      id: l?.id,
      grade: l?.grade,
      harvestGrade,
      storageQuality: l?.storageQuality ?? null,
    });
    // Explicitly stamp the storage-quality clock.
    const bin = (st().structures ?? []).find((s: any) => s.capacityUnit === 'bu');
    if (bin !== undefined && l !== undefined) {
      await toEvening();
      const stamp = await call('store_grain', { lotId: l.id, structureId: bin.id });
      log('STORE_GRAIN_STAMP', { day, code: stamp.code, data: stamp.data });
      if (stamp.code === 'OK') {
        clockStamped = true;
        stampDay = day;
        const l2 = binnedLot();
        log('LOT_AFTER_STAMP', {
          day,
          grade: l2?.grade,
          storageQuality: l2?.storageQuality ?? null,
        });
      }
    }
  }

  // Watch the grade ladder while the binned lot is stored and unsold.
  if (clockStamped && !saleScheduled) {
    const l = binnedLot();
    if (l !== undefined && day - stampDay > 0 && day % 10 === 0) {
      const q = await call('get_spot_quote', { lotId: l.id });
      log('AGING_PROGRESS', {
        day,
        daysStored: day - stampDay,
        grade: l.grade,
        quantity: l.quantity,
        moisturePct: l.moisturePct,
        storageLossPct: l.storageQuality?.storageLossPct ?? null,
        storedDay: l.storageQuality?.storedDay,
        quote: (q.data as any)?.priceCentsPerUnit ?? null,
        basePrice: (q.data as any)?.marketPriceCentsPerUnit ?? null,
        gradeAdjMarket: (q.data as any)?.gradeAdjustedMarketPriceCents ?? null,
      });
    }
    if (!dryTried && l.grade === 'US No. 3') {
      dryTried = true;
      const before = await call('get_spot_quote', { lotId: l.id });
      log('AGED_QUOTE', { day, data: before.data });
      await toEvening();
      const dry = await call('manage_storage', {
        action: 'dry',
        lotId: l.id,
        targetMoisturePct: 12,
      });
      log('DRY_AFTER_AGING', { day, code: dry.code, data: dry.data });
      const l2 = binnedLot();
      log('LOT_AFTER_DRY', {
        day,
        grade: l2?.grade,
        moisturePct: l2?.moisturePct,
        quantity: l2?.quantity,
        valueCents: l2?.valueCents,
        storageQuality: l2?.storageQuality ?? null,
      });
      if (l2 !== undefined) {
        const after = await call('get_spot_quote', { lotId: l2.id });
        log('DRIED_QUOTE', { day, data: after.data });
      }
    }
  }

  // Sell the aged/dried binned lot at the elevator.
  if (dryTried && !saleScheduled) {
    const l = binnedLot();
    if (l !== undefined) {
      await toEvening();
      const cashBefore = st().finance.cashCents;
      const sale = await call('sell_spot', {
        lotId: l.id,
        crop: CROP,
        quantity: l.quantity,
        scheduleHaul: true,
      });
      log('SELL_SPOT', { day, code: sale.code, data: sale.data, cashBefore });
      if (sale.code === 'OK' || sale.code === 'DELIVERY_SCHEDULED') {
        saleScheduled = true;
      }
    }
  }

  // Settlement evidence: settle once the hauled lot reaches the elevator.
  if (saleScheduled && !settled) {
    const l = binnedLot();
    if (l !== undefined && typeof l.storageStructureId === 'string' && l.storageStructureId.includes('elevator')) {
      await toEvening();
      const cashBefore = st().finance.cashCents;
      const elev = await call('settle_elevator', { lotId: l.id, crop: CROP });
      log('SETTLE_ELEVATOR', {
        day,
        code: elev.code,
        data: elev.data,
        cashBefore,
        cashAfter: st().finance.cashCents,
        cashDelta: st().finance.cashCents - cashBefore,
      });
      if (elev.code === 'OK') settled = true;
    }
  }

  if (day === 365) break;
  await advanceDay();
  if (st().clock.yearIndex > 0) break;
}

const final = st();
log('FINAL', {
  clock: final.clock,
  cash: final.finance.cashCents,
  nav: computeNav(final).total,
  elevatorStanding: final.extendedSystems?.marketSalePaths?.counterpartyStanding ?? null,
  lots: final.inventory
    .filter((l: any) => l.productId === CROP)
    .map((l: any) => ({
      id: l.id,
      quantity: l.quantity,
      grade: l.grade,
      storageStructureId: l.storageStructureId ?? null,
      valueCents: l.valueCents,
      storageQuality: l.storageQuality ?? null,
    })),
});
