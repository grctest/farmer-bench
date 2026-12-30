/**
 * Fixed-seed (seed 1) dispatcher probe for the identity-preserved specialty lens.
 *
 * Arms:
 *   OBSERVE   buildObservation + get_specialty_terms + available tools
 *   IP_CORN   plant seed-corn -> harvest -> record isolation -> sample -> settle ip_corn
 *   ETHANOL   sign ethanol_processor -> file docs -> sample -> settle (premium path)
 *   CALLER    caller priceCentsPerUnit / passedSpec ignored
 *   NOCONTRACT settle a sampled lot with no signed contract
 *   PURE      specialtyIdentityGates independence, ipPremiumCents, failedLotPriceCents
 *
 * Run: bun prompt_results/.../run/probe-identity-preserved.ts [ARM]
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  identityPreservedSettlementCents,
  ipPremiumCents,
  failedLotPriceCents,
  specialtyIdentityGates,
  specialtyProgrammePremiumCentsPerBu,
  FAILED_LOT_DISCOUNT_CENTS_PER_BU,
} from '../../../../src/farmbench/engine/specialty-contracts.ts';
import { MAX_IP_PREMIUM_CENTS_PER_BU } from '../../../../src/farmbench/engine/market-sale-paths.ts';

type Session = ReturnType<typeof createSession>;
// Keep the per-phase round budget out of the way: each probe arm issues more
// calls in one phase than a real agent turn, and the budget auto-closes a
// phase via dispatcher.ts closePhaseAtRoundLimit.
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

async function plantAndHarvest() {
  const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  const st = () => session.run.state as any;
  // seed lot with a real seedLot record so the purity/trait chain is available
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((110 - 1) * 4),
    inventory: [...st().inventory, { id: 'L-PROBE-SEED-CORN', productId: 'seed-corn', quantity: 1340000, unit: 'seeds', valueCents: 5360000,
      seedLot: { lotKey: 'PROBE-SEED-1', purity: 0.99, traitLicensed: true, certified: true } }] } };
  await call(session, 'configure_machine', { machineId: 'row_crop_tractor_150', attachmentId: 'planter_8row' });
  const planted = await call(session, 'plant_field', { field_id: 'F-001', crop: 'corn', seed_units: 1340000,
    seedLotId: 'L-PROBE-SEED-CORN', frostOverride: true, machine_id: 'row_crop_tractor_150', operator: 'W-owner' });
  const pid = (planted.data as any)?.id;
  for (let i = 0; i < 10; i += 1) { tick(session); if (st().workOrders.find((w: any) => w.id === pid)?.status === 'complete') break; }
  session.run = { ...session.run, state: { ...session.run.state, fields: st().fields.map((f: any) => ({
    ...f, zones: f.zones.map((z: any) => z.cropStand === undefined ? z : { ...z, cropStand: { ...z.cropStand, stage: 'mature', gddAccrued: z.cropStand.gddTarget, qualityAccumulator: null, cumulativeQuality: 0.9, yieldPotentialPerAcre: 200, biologicalYieldPerAcre: 190 } }) })) } };
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((265 - 1) * 4),
    extendedSystems: { ...st().extendedSystems, workWindow: { today: { yearIndex: 0, day: 265, smokeIndex: 0, lightningWindow: false, restartDelayHours: 0 } }, wellbeing: { ...(st().extendedSystems?.wellbeing ?? {}), fatigue: 0 } },
    machinery: { ...st().machinery, machines: st().machinery.machines.map((m: any) => m.machineId === 'combine_class7' ? { ...m, condition: 95, engineHours: 0, lastServiceEngineHours: 0 } : m) } } };
  await call(session, 'configure_machine', { machineId: 'combine_class7', attachmentId: 'corn_header_8row' });
  const harvested = await call(session, 'harvest_field', { field_id: 'F-001', machine_id: 'combine_class7', operator: 'W-owner', frostOverride: true });
  const hoId = (harvested.data as any)?.id;
  for (let i = 0; i < 10; i += 1) { tick(session); const w = st().workOrders.find((w: any) => w.id === hoId); if (w?.status === 'complete' || w?.status === 'failed') break; }
  // Precondition: dry the harvested lot under the 22% severe-moisture gate so
  // the moisture wall cannot mask the specialty identity gate outcome.
  session.run = { ...session.run, state: { ...session.run.state, inventory: st().inventory.map((l: any) => {
    if (!(l.productId === 'corn' && l.harvestReport !== undefined)) return l;
    const { wetHoldingHours: _a, wetHoldingLimitHours: _b, ...rest } = l;
    return { ...rest, moisturePct: 14, grade: 'No.2' };
  }) } };
  const lots = st().inventory.filter((l: any) => l.productId === 'corn' && l.harvestReport !== undefined);
  const lot = lots[0];
  return { session, lot, lots, st, planted, harvested };
}

function obsSummary(obs: any) {
  const sales = obs?.data?.sales ?? {};
  const cred = sales.credentials ?? null;
  return {
    credentialsPresent: cred !== null,
    identityPreserved: cred?.identityPreserved ?? null,
    specialtyDeadlines: Array.isArray(obs?.data?.deadlines)
      ? obs.data.deadlines.filter((d: any) => String(d.kind).includes('specialty') || String(d.id).includes('specialty'))
      : null,
  };
}

async function armObserve() {
  const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
  const session = createSession(run);
  const st = () => session.run.state as any;
  const tools = (await call(session, 'get_observation', {}));
  const obs0 = await call(session, 'get_observation', {});
  const sign = await call(session, 'sign_specialty_contract', { programmeId: 'ip_corn', quantity: 1000, deliveryDay: 300 });
  const obs1 = await call(session, 'get_observation', {});
  const terms = await call(session, 'get_specialty_terms', { programmeId: 'ip_corn' });
  // sign a near-due contract to see the deadline surface
  const signNear = await call(session, 'sign_specialty_contract', { programmeId: 'ethanol_processor', deliveryDay: 20 });
  const obs2 = await call(session, 'get_observation', {});
  console.log(JSON.stringify({
    arm: 'OBSERVE',
    tools: ['sign_specialty_contract','file_specialty_document','sample_lot','record_isolation','get_specialty_terms','settle_specialty_contract'],
    signCode: sign.code, signNearCode: signNear.code,
    obsBefore: obsSummary(obs0), obsAfterSignIpCorn: obsSummary(obs1), obsAfterNearDeadline: obsSummary(obs2),
    termsHasDocuments: Array.isArray((terms.data as any)?.documents),
    termsDocuments: (terms.data as any)?.documents,
    contractSeam: st().extendedSystems?.signedSpecialtyContracts?.contracts?.map((c: any) => ({ id: c.id, program: c.programmeId, due: c.deliveryDay, premium: c.premiumCentsPerBu })),
  }, null, 1));
}

async function armIpCorn() {
  const { session, lot, st } = await plantAndHarvest();
  const out: any = { arm: 'IP_CORN', lot: lot ? { id: lot.id, qty: lot.quantity, unit: lot.unit, fieldId: lot.fieldId, grade: lot.grade } : null };
  // place the clock at an evening sales phase
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((265 - 1) * 4 + 2) } };
  (session as any).roundsUsed = 0;
  const sign = await call(session, 'sign_specialty_contract', { programmeId: 'ip_corn', quantity: 1000, deliveryDay: 265 });
  const contractId = (sign.data as any)?.contractId;
  out.sign = { code: sign.code, contractId };
  for (const doc of ['approved_seed_sku','isolation_record','cleanout_log','off_type_sample']) {
    const f = await call(session, 'file_specialty_document', { contractId, document: doc });
    out['doc_' + doc] = f.code;
  }
  const iso = await call(session, 'record_isolation', { lotId: lot.id, distanceM: 80, neighbouringCrop: 'soybean' });
  out.isolation = { code: iso.code, data: iso.data };
  // Try the documented cleanout levers: paid implement cleanout + bin prep.
  const cleanPlanter = await call(session, 'clean_implement', { machineId: 'planter_8row' });
  out.cleanImplement = { code: cleanPlanter.code, data: cleanPlanter.data };
  const cleanCombine = await call(session, 'clean_implement', { machineId: 'combine_class7' });
  out.cleanCombine = { code: cleanCombine.code, data: cleanCombine.data };
  out.structures = st().structures.map((s: any) => ({ id: s.id, unit: s.capacityUnit ?? null }));
  const buStructure = st().structures.find((s: any) => s.capacityUnit === 'bu' || s.capacityBu !== undefined);
  if (buStructure !== undefined) {
    const prep = await call(session, 'manage_storage', { action: 'prep_bin', structureId: buStructure.id });
    out.prepBin = { structureId: buStructure.id, code: prep.code, data: prep.data };
  }
  const regSprayer = await call(session, 'manage_sprayer', { action: 'register', machineId: 'sprayer_pull_60ft' });
  out.registerSprayer = { code: regSprayer.code };
  const sample = await call(session, 'sample_lot', { lotId: lot.id, contractKind: 'ip_corn', contractId });
  out.sample = { code: sample.code, gates: (sample.data as any)?.gates, failed: (sample.data as any)?.failed, identity: (sample.data as any)?.identity };
  out.lotIdentityAfterSample = st().inventory.find((l: any) => l.id === lot.id)?.specialtyIdentity ?? null;
  const cashBefore = st().finance.cashCents;
  const settle = await call(session, 'settle_specialty_contract', { lotId: lot.id, quantity: 100, contractId });
  out.settle = { code: settle.code, data: settle.data };
  out.cashDelta = st().finance.cashCents - cashBefore;
  // observation visibility of the sampled identity
  const obs = await call(session, 'get_observation', {});
  out.obs = obsSummary(obs);
  console.log(JSON.stringify(out, null, 1));
}

async function armEthanol() {
  const { session, lot, lots, st } = await plantAndHarvest();
  const out: any = { arm: 'ETHANOL', lot: lot ? { id: lot.id, qty: lot.quantity, unit: lot.unit } : null };
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((265 - 1) * 4 + 2) } };
  (session as any).roundsUsed = 0;
  const sign = await call(session, 'sign_specialty_contract', { programmeId: 'ethanol_processor', quantity: 100, deliveryDay: 265 });
  const contractId = (sign.data as any)?.contractId;
  out.sign = { code: sign.code, contractId, premiumCentsPerBu: (sign.data as any)?.premiumCentsPerBu };
  for (const doc of ['delivery_slot','moisture_record','test_weight_record']) {
    const f = await call(session, 'file_specialty_document', { contractId, document: doc });
    out['doc_' + doc] = f.code;
  }
  const sample = await call(session, 'sample_lot', { lotId: lot.id, contractKind: 'ethanol_processor', contractId });
  out.sample = { code: sample.code, gates: (sample.data as any)?.gates, failed: (sample.data as any)?.failed };
  const cashBefore = st().finance.cashCents;
  const settle = await call(session, 'settle_specialty_contract', { lotId: lot.id, quantity: 100, contractId });
  out.settle = { code: settle.code, data: settle.data };
  out.cashDelta = st().finance.cashCents - cashBefore;
  out.nav = computeNav(st()).total;
  // caller price + caller identity booleans on the second zone lot
  const lot2 = lots[1];
  await call(session, 'sample_lot', { lotId: lot2.id, contractKind: 'ethanol_processor', contractId });
  const cheat = await call(session, 'settle_specialty_contract', {
    lotId: lot2.id, quantity: 100, contractId, priceCentsPerUnit: 99999, contractKind: 'ethanol_processor',
  });
  out.callerPrice = { code: cheat.code, data: cheat.data };
  console.log(JSON.stringify(out, null, 1));
}

async function armNoContract() {
  const { session, lot, st } = await plantAndHarvest();
  const out: any = { arm: 'NOCONTRACT', lot: lot ? { id: lot.id, qty: lot.quantity } : null };
  session.run = { ...session.run, state: { ...session.run.state, clock: clockAtTick((265 - 1) * 4 + 2) } };
  (session as any).roundsUsed = 0;
  const sample = await call(session, 'sample_lot', { lotId: lot.id, contractKind: 'ethanol_processor' });
  out.sample = { code: sample.code, gates: (sample.data as any)?.gates };
  const cashBefore = st().finance.cashCents;
  const settle = await call(session, 'settle_specialty_contract', { lotId: lot.id, quantity: 100 });
  out.settle = { code: settle.code, data: settle.data };
  out.cashDelta = st().finance.cashCents - cashBefore;
  out.contracts = st().extendedSystems?.signedSpecialtyContracts?.contracts ?? null;
  console.log(JSON.stringify(out, null, 1));
}

function armPure() {
  const base = {
    variety: 'seed-corn', varietyApproved: true, approvedSkuId: 'seed-corn',
    isolationDistanceM: 60, isolationRequiredM: 50, cleanoutHoursLogged: 4, cleanoutHoursRequired: 4,
    offTypePct: 0.01, refugeAcres: 8, refugeTotalAcres: 40, stewardshipAuditPassed: true,
  };
  const programs = ['ip_corn','ip_soybean','malting_barley','canola_oil','ware_potato','premium_alfalfa','ethanol_processor','fresh_pumpkin','florist_recurring'];
  const all = programs.map((p) => ({ p, gates: specialtyIdentityGates(p, base as any) }));
  // independence: flip one gate at a time on ip_corn
  const flips: Record<string, boolean> = {};
  const cases: Record<string, any> = {
    isolation: { isolationDistanceM: 10 },
    cleanout: { cleanoutHoursLogged: 1 },
    offType: { offTypePct: 0.5 },
    refuge: { refugeAcres: 1 },
    audit: { stewardshipAuditPassed: false },
    sku: { approvedSkuId: 'seed-wrong' },
  };
  for (const [name, patch] of Object.entries(cases)) {
    const g = specialtyIdentityGates('ip_corn', { ...base, ...patch } as any);
    flips[name] = g.allMet === false && g.allMet !== true;
  }
  console.log(JSON.stringify({
    arm: 'PURE',
    allMetByProgramme: all.map((r) => ({ programme: r.p, allMet: r.gates.allMet, failed: Object.entries(r.gates).filter(([k, v]) => k !== 'allMet' && !v).map(([k]) => k) })),
    independenceFlipFailsAllMet: flips,
    ipPremium50: ipPremiumCents(1000, 50),
    ipPremiumCap: MAX_IP_PREMIUM_CENTS_PER_BU,
    programPremiumAlfalfa: specialtyProgrammePremiumCentsPerBu('premium_alfalfa'),
    conformingSettlement: identityPreservedSettlementCents({ quantityBu: 1000, commodityPriceCentsPerBu: 500, ipPremiumCentsPerBu: 800, passedSpec: true }),
    failedSettlement: identityPreservedSettlementCents({ quantityBu: 1000, commodityPriceCentsPerBu: 500, ipPremiumCentsPerBu: 800, passedSpec: false }),
    failedDiscount: FAILED_LOT_DISCOUNT_CENTS_PER_BU,
    failedPrice: failedLotPriceCents(500),
  }, null, 1));
}

const arm = (process.argv[2] ?? 'ALL').toUpperCase();
if (arm === 'ALL' || arm === 'OBSERVE') await armObserve();
if (arm === 'ALL' || arm === 'PURE') armPure();
if (arm === 'ALL' || arm === 'IP_CORN') await armIpCorn();
if (arm === 'ALL' || arm === 'ETHANOL') await armEthanol();
if (arm === 'ALL' || arm === 'NOCONTRACT') await armNoContract();
