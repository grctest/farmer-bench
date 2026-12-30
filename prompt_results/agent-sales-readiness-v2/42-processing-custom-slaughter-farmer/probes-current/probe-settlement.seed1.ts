import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
const run = await createRun({ seed: '1' });
const session = createSession(run);
const call = async (n: string, a: any = {}) => invokeTool(session, n, a);
const s = () => session.run.state as any;
const acct = (id: string) => {
  const a = (s().ledger.accounts as any[]).find(x=>x.accountId===id);
  return (a?.debitsCents ?? 0) - (a?.creditsCents ?? 0);
};
await call('send_to_processing', { herdId: 'H-001', species: 'layer', headCount: 60 });
for (let i=0;i<13;i++) await call('advance_one_day', {});
console.log('day', s().clock.day, 'phase', s().clock.phase, 'cash', s().finance.cashCents, 'recv', acct('receivables'));
await call('advance_one_day', {});
console.log('day', s().clock.day, 'phase', s().clock.phase, 'cash', s().finance.cashCents, 'recv', acct('receivables'));
await call('advance_one_day', {});
console.log('day', s().clock.day, 'phase', s().clock.phase, 'cash', s().finance.cashCents, 'recv', acct('receivables'));
const posts = s().ledger.postings.filter((p:any)=>JSON.stringify(p).includes('PROCESSING'));
console.log(JSON.stringify(posts, null, 2).slice(0, 3000));
