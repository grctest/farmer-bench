import { createRun, navSnapshot } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { writeFileSync } from 'node:fs';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const call = async (n: string, a: any = {}) => invokeTool(session, n, a);
const s = () => session.run.state as any;
const acct = (id: string) => {
  const a = (s().ledger.accounts as any[]).find(x=>x.accountId===id);
  return (a?.debitsCents ?? 0) - (a?.creditsCents ?? 0);
};
const standing = () => {
  const r = (s().extendedSystems?.marketSalePaths?.counterpartyStanding ?? {}) as any;
  return r['processor:prairie_processing'];
};
const cp: any[] = [];
const rec = (label: string, extra: any = {}) => {
  const row = { label, day: s().clock.day, year: s().clock.yearIndex, phase: s().clock.phase,
    cash: s().finance.cashCents, recv: acct('receivables'), nav: navSnapshot(session.run).navCents,
    standing: standing(), scheduled: s().scheduled.filter((i:any)=>i.kind==='processing').map((i:any)=>({id:i.id,due:i.dueDay,amt:i.amountCents})),
    ...extra };
  cp.push(row);
  writeFileSync('/tmp/probe_year.progress.json', JSON.stringify({ cp }, null, 2));
  console.log(JSON.stringify(row));
};

rec('start');
const send1 = await call('send_to_processing', { herdId: 'H-001', species: 'layer', headCount: 60 });
rec('after send1', { send1: { code: send1.code, payout: (send1.data as any)?.payoutCents, scheduledId: (send1.data as any)?.scheduledId } });

for (let d=0; d<13; d++) await call('advance_one_day', {});
rec('day14');
await call('advance_one_day', {});
rec('day15');
await call('advance_one_day', {});
rec('day16(settled)');

// Mid-year second cycle: buy layers, wait for standstill, try to send
const buy2 = await call('buy_livestock', { species: 'layer', head: 30 });
rec('after buy2', { buy2: { code: buy2.code } });
for (let d=0; d<7; d++) await call('advance_one_day', {});
const send2 = await call('send_to_processing', { herdId: 'H-001', species: 'layer', headCount: 30 });
rec('after send2 attempt', { send2: { code: send2.code, data: send2.data } });

// advance to day 365
while (s().clock.day < 365) {
  await call('advance_one_day', {});
  if (s().clock.day % 60 === 0) rec(`day${s().clock.day}`);
}
rec('year-end');
writeFileSync('/tmp/probe_year.final.json', JSON.stringify({ cp }, null, 2));
