/** Fixed-seed slice-starvation probe: a newly built pond stays out of top-8. */
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { visibleProfitOpportunities } from '../../../../src/farmbench/engine/profit-opportunities.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const s = createSession(await createRun({ seed: '1' }));
const ids = () => visibleProfitOpportunities(s.run.state).map((o) => o.id);
const top = () => (buildObservation(s.run.state).opportunities ?? []).map((o) => o.id);
async function call(tool: string, args: Record<string, unknown>) {
  const r = await invokeTool(s, tool, args);
  return { ok: r.ok, code: r.code };
}

const opening = { visible: ids().length, pondRank: ids().indexOf('pond'), inTop8: top().includes('pond') };
await call('manage_bees', { action: 'establish' });
await call('buy_livestock', { speciesId: 'dairy_cow', head: 2 });
await call('build_processing_line', { kind: 'cheese' });
const beforePond = { visible: ids().length, pondRank: ids().indexOf('pond'), inTop8: top().includes('pond'), top8: top() };
await call('build_fish_pond', { fieldId: 'F-001', acres: 1 });
const levers = await invokeTool(s, 'get_profit_levers', {});
console.log(
  JSON.stringify(
    {
      seed: '1',
      opening,
      beforePond,
      afterPond: {
        visible: ids().length,
        pondRank: ids().indexOf('pond'),
        inTop8: top().includes('pond'),
        top8: top(),
      },
      leversCount: (levers.data as any)?.levers?.length,
      pondInLevers: (levers.data as any)?.levers?.some((l: any) => l.id === 'pond'),
    },
    null,
    2,
  ),
);
