/**
 * Fixed-seed (seed 1) observation-opportunity probe.
 * Shows which levers the bounded observation.opportunities slice publishes on
 * the opening state, and whether the macro-sale levers (sell_spot,
 * market_rhythm) are surfaced.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';

const run = await createRun({ seed: '1' });
const obs = buildObservation(run.state);
const rows = (obs.opportunities ?? []).map((o: any) => ({ id: o.id, tool: o.tool, enablingTool: o.enablingTool ?? null }));
const out = {
  seed: '1',
  opportunityCount: rows.length,
  opportunities: rows,
  hasSellSpot: rows.some((r: any) => r.id === 'sell_spot'),
  hasMarketRhythm: rows.some((r: any) => r.id === 'market_rhythm'),
};
console.log(JSON.stringify(out, null, 2));
