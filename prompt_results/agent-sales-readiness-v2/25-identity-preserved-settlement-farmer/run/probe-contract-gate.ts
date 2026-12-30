import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1', spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false } });
const session = createSession(run);
const st = () => session.run.state as any;
const lot = { id: 'L-PROBE-CORN-G', productId: 'corn', quantity: 1000, unit: 'bu', valueCents: 500000, grade: 'No.2', moisturePct: 13, testWeight: 58 };
session.run = { ...session.run, state: { ...st(), inventory: [...st().inventory, lot] } };
let seq=0; const call = async (n: string, a: unknown) => { (session as any).roundsUsed = 0; seq+=1; return invokeTool(session, n, a, 'c'+seq); };
const sign = await call('sign_specialty_contract', { programmeId: 'ethanol_processor', quantity: 500, deliveryDay: 100 });
const cid = (sign.data as any)?.contractId;
await call('sample_lot', { lotId: lot.id, contractKind: 'ethanol_processor' });
const missing = await call('settle_specialty_contract', { lotId: lot.id, quantity: 100, contractId: cid });
console.log('MISSING DOCS:', missing.code, JSON.stringify(missing.data).slice(0,200));
for (const d of ['delivery_slot','moisture_record','test_weight_record']) { const f = await call('file_specialty_document', { contractId: cid, document: d }); console.log('FILE', d, f.code, JSON.stringify(f.data).slice(0,120)); }
console.log('CONTRACT AFTER FILING:', JSON.stringify(st().extendedSystems?.signedSpecialtyContracts?.contracts?.[0]?.documents));
const early = await call('settle_specialty_contract', { lotId: lot.id, quantity: 100, contractId: cid });
console.log('BEFORE DELIVERY DAY:', early.code, JSON.stringify(early.data).slice(0,200));
// contract with a future delivery day, then settle (still day 1)
const s2 = await call('sign_specialty_contract', { programmeId: 'fresh_pumpkin', quantity: 100, deliveryDay: 200 });
console.log('SIGN FRESH PUMPKIN day200:', s2.code, (s2.data as any)?.contractId, 'reported', (s2.data as any)?.deliveryDay, 'persisted', JSON.stringify(st().extendedSystems?.signedSpecialtyContracts?.contracts?.find((c:any)=>c.programmeId==='fresh_pumpkin')));
