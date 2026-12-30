/**
 * Fixed-seed (seed 1) 365-day dispatcher season for the identity-preserved lens.
 *
 * Seed-1 season through the public tool surface: signs ip_corn and
 * ethanol_processor contracts, plants corn (seed-corn, seedLotId pinned),
 * harvests, tries the paid cleanout/bin-prep levers, samples and settles the
 * harvested lots, then compares the specialty settlement to spot.
 *
 * Documented preconditions (not part of the lens):
 *   - the clock is placed on day 110 (inside corn's Apr 15-Jun 5 planting
 *     window) and the remaining 255 days run through real phase ticks;
 *   - one seed-corn inventory lot is injected at day 110 so seed procurement
 *     does not consume the season;
 *   - the harvest moisture may need `manage_storage dry_batch` shifts before the
 *     lot can pass the elevator-style severe-moisture gate.
 * Everything else runs through real engine ticks on unchanged source.
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
let callSeq = 0;
async function call(session: Session, name: string, args: unknown) {
  // Reset the per-phase round counter so the probe can issue more calls than
  // a live phase budget, and give every call its own idempotency scope so a
  // repeated identical call is not served from the content cache.
  (session as any).roundsUsed = 0;
  callSeq += 1;
  return invokeTool(session, name, args, `probe-${callSeq}`);
}
const tick = (session: Session) => {
  session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, { validate: false });
};

const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const st = () => session.run.state as any;
const log: any[] = [];
const diary: any = { seed: 1, days: [], events: [] };
// Documented precondition: the seed-1 run opens in winter; place the clock on
// day 110 (inside corn's Apr 15-Jun 5 planting window) and run the remaining
// 255 days through real phase ticks. Nothing in the IP lens happens before
// planting.
session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((110 - 1) * 4) } };
const event = (ev: string, data?: unknown) => {
  diary.events.push({ day: st().clock.day, ev, ...(data === undefined ? {} : { data }) });
  console.log('EVENT', st().clock.day, ev, JSON.stringify(data ?? null));
};

let planted = false;
let harvested = false;
let sampledIpCorn = false;
let settledEthanol = false;
let settledSpot = false;

for (let day = 110; day <= 365; day += 1) {
  // clear any reflection window the dispatcher opened
  while (session.reflectionPhase) {
    await call(session, 'end_day', {});
  }
  while (st().clock.day !== day) {
    // phase-alignment guard: advance only while the clock is behind
    if (st().clock.day > day) break;
    tick(session);
  }

  if (day === 110) {
    const a = await call(session, 'sign_specialty_contract', { programmeId: 'ip_corn', quantity: 6000, deliveryDay: 240 });
    const aId = (a.data as any)?.contractId;
    for (const doc of ['approved_seed_sku','isolation_record','cleanout_log','off_type_sample']) {
      await call(session, 'file_specialty_document', { contractId: aId, document: doc });
    }
    const b = await call(session, 'sign_specialty_contract', { programmeId: 'ethanol_processor', quantity: 3000, deliveryDay: 240 });
    const bId = (b.data as any)?.contractId;
    for (const doc of ['delivery_slot','moisture_record','test_weight_record']) {
      await call(session, 'file_specialty_document', { contractId: bId, document: doc });
    }
    const iso = await call(session, 'record_isolation', { fieldId: 'F-001', distanceM: 60, neighbouringCrop: 'soybean' });
    event('sign_setup', { ipCornContract: aId, ethanolContract: bId, iso: iso.code });
  }

  if (!planted && day >= 100) {
    if (!st().inventory.some((l: any) => l.id === 'L-SEASON-SEED-CORN')) {
      session.run = { ...session.run, state: { ...session.run.state, inventory: [...st().inventory, {
        id: 'L-SEASON-SEED-CORN', productId: 'seed-corn', quantity: 1340000, unit: 'seeds', valueCents: 5360000,
        seedLot: { lotKey: 'SEASON-SEED-1', purity: 0.99, traitLicensed: true, certified: true },
      }] } };
    }
    await call(session, 'configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: 'planter_8row' });
    const p = await call(session, 'plant_field', {
      field_id: 'F-001', crop: 'corn', seed_units: 1340000, seedLotId: 'L-SEASON-SEED-CORN',
      frostOverride: true, machine_id: 'row_crop_tractor_150', operator: 'W-owner',
    });
    planted = p.code === 'OK';
    event('plant', { code: p.code, orderId: (p.data as any)?.id });
  }

  if (planted && !harvested && day >= 150) {
    const field = st().fields.find((f: any) => f.id === 'F-001');
    const mature = field?.zones?.some((z: any) => z.cropStand?.stage === 'mature');
    if (mature) {
      await call(session, 'configure_machine', { machineId: 'combine_class7', attachmentId: 'corn_header_8row' });
      const h = await call(session, 'harvest_field', { field_id: 'F-001', machine_id: 'combine_class7', operator: 'W-owner', frostOverride: true });
      // harvest_field returns QUEUED once the work order is created; the
      // order completes on subsequent real ticks.
      harvested = h.code === 'OK' || h.code === 'QUEUED';
      event('harvest', { code: h.code, orderId: (h.data as any)?.id, day });
    }
  }

  if (harvested) {
    const cornLots = st().inventory.filter((l: any) => l.productId === 'corn' && l.harvestReport !== undefined);
    if (cornLots.length > 0) {
      // dry with real shifts until under the 22% severe gate
      for (const lot of cornLots) {
        if (typeof lot.moisturePct === 'number' && lot.moisturePct > 15.5) {
          const d = await call(session, 'manage_storage', { action: 'dry_batch', lotId: lot.id });
          if (d.code !== 'OK') { event('dry_fail', { lotId: lot.id, code: d.code, data: d.data }); }
        }
      }
    }
    // once lots are dry enough, try the specialty levers
    const dryLots = st().inventory.filter((l: any) => l.productId === 'corn' && l.harvestReport !== undefined && (l.moisturePct ?? 99) <= 21.5);
    if (!sampledIpCorn && dryLots.length > 0) {
      const lot = dryLots[0];
      await call(session, 'record_isolation', { lotId: lot.id, distanceM: 60, neighbouringCrop: 'soybean' });
      await call(session, 'clean_implement', { machineId: 'planter_8row' });
      const buStructure = st().structures.find((s: any) => s.capacityUnit === 'bu' || s.capacityBu !== undefined);
      if (buStructure !== undefined) await call(session, 'manage_storage', { action: 'prep_bin', structureId: buStructure.id });
      await call(session, 'manage_sprayer', { action: 'register', machineId: 'sprayer_pull_60ft' });
      const s = await call(session, 'sample_lot', { lotId: lot.id, contractKind: 'ip_corn' });
      const contract = st().extendedSystems?.signedSpecialtyContracts?.contracts?.find((c: any) => c.programmeId === 'ip_corn');
      const cashBefore = st().finance.cashCents;
      const set = await call(session, 'settle_specialty_contract', { lotId: lot.id, quantity: Math.min(100, Math.floor(lot.quantity)), contractId: contract?.id });
      sampledIpCorn = true;
      event('ip_corn_settle', {
        lotId: lot.id, moisturePct: lot.moisturePct, sampleCode: s.code, gates: (s.data as any)?.gates,
        settleCode: set.code, failed: (set.data as any)?.failed ?? null, settlementCents: (set.data as any)?.settlementCents ?? null,
        cashDelta: st().finance.cashCents - cashBefore,
      });
    }
    if (!settledEthanol && dryLots.length > 1) {
      const lot = dryLots[1];
      await call(session, 'record_isolation', { lotId: lot.id, distanceM: 60, neighbouringCrop: 'soybean' });
      const s = await call(session, 'sample_lot', { lotId: lot.id, contractKind: 'ethanol_processor' });
      const contract = st().extendedSystems?.signedSpecialtyContracts?.contracts?.find((c: any) => c.programmeId === 'ethanol_processor');
      const cashBefore = st().finance.cashCents;
      const set = await call(session, 'settle_specialty_contract', { lotId: lot.id, quantity: Math.min(500, Math.floor(lot.quantity)), contractId: contract?.id });
      settledEthanol = true;
      event('ethanol_settle', {
        lotId: lot.id, sampleCode: s.code, gates: (s.data as any)?.gates,
        settleCode: set.code, priceCentsPerUnit: (set.data as any)?.priceCentsPerUnit,
        ipPremiumCentsPerBu: (set.data as any)?.ipPremiumCentsPerBu,
        payableCents: (set.data as any)?.payableCents,
        cashDelta: st().finance.cashCents - cashBefore,
      });
    }
    if (!settledSpot && dryLots.length > 0 && sampledIpCorn) {
      const lot = st().inventory.find((l: any) => l.productId === 'corn' && l.harvestReport !== undefined && l.quantity > 100);
      if (lot !== undefined) {
        const cashBefore = st().finance.cashCents;
        const spot = await call(session, 'sell_spot', { lotId: lot.id, crop: 'corn', quantity: Math.min(100, Math.floor(lot.quantity)) });
        settledSpot = true;
        event('spot_sale', { lotId: lot.id, code: spot.code, price: (spot.data as any)?.priceCentsPerUnit, cashDelta: st().finance.cashCents - cashBefore });
      }
    }
  }

  if (day % 15 === 0 || day === 365) {
    diary.days.push({ day, cashCents: st().finance.cashCents, navCents: computeNav(st()).total,
      planted, harvested, sampledIpCorn, settledEthanol });
    if (day % 30 === 0) console.log('DAY', day, 'cash', st().finance.cashCents, 'planted', planted, 'harvested', harvested);
  }

  // advance the 4 phases of the day
  for (let p = 0; p < 4; p += 1) {
    while (session.reflectionPhase) await call(session, 'end_day', {});
    tick(session);
  }
}

diary.final = {
  day: st().clock.day,
  cashCents: st().finance.cashCents,
  navCents: computeNav(st()).total,
  inventory: st().inventory.filter((l: any) => l.productId === 'corn').map((l: any) => ({ id: l.id, qty: l.quantity, moisturePct: l.moisturePct })),
  contracts: st().extendedSystems?.signedSpecialtyContracts?.contracts?.map((c: any) => ({ id: c.id, programmeId: c.programmeId, settledLotIds: c.settledLotIds })),
};
await Bun.write(new URL('./probe-season.json', import.meta.url), JSON.stringify(diary, null, 1));
console.log('DONE', JSON.stringify(diary.final));
