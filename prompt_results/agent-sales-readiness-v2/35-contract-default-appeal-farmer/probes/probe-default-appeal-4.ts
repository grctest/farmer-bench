/** Probe: unpruned sales slices vs bounded output. */
import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { buildSalesObservationSlices } from '/workspace/farmer-bench/src/farmbench/engine/observe-views.ts';
import { boundSalesSlices, SALES_SLICE_CHAR_BUDGET } from '/workspace/farmer-bench/src/farmbench/engine/observe-views-slices.ts';

const run = await createRun({ seed: '1' });
const base = run.state;
const buyer = 'spot_elevator';
const pressured = {
  ...base,
  programsState: {
    ...(base.programsState ?? { funds: {} }),
    applications: [...(base.programsState?.applications ?? []), 'buyer_default:C-PROBE1'],
  },
  extendedSystems: {
    ...base.extendedSystems,
    marketSalePaths: {
      contracts: 1,
      defaults: 1,
      blacklistedBuyers: [buyer],
      counterpartyStanding: { [buyer]: 40 },
    },
  },
} as typeof base;

for (const [label, state] of [['opening', base], ['pressured', pressured]] as const) {
  const raw = buildSalesObservationSlices(state, false);
  const rawLen = raw === undefined ? 0 : JSON.stringify(raw).length;
  console.log(`\n== ${label} ==`);
  console.log('raw keys', raw === undefined ? undefined : Object.keys(raw));
  console.log('raw JSON length', rawLen, 'budget', SALES_SLICE_CHAR_BUDGET);
  const bounded = boundSalesSlices({ ...(raw ?? {}) });
  console.log('bounded keys', bounded === undefined ? undefined : Object.keys(bounded));
  console.log('per-slice lengths', raw === undefined ? undefined : Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, JSON.stringify(v).length])));
}
