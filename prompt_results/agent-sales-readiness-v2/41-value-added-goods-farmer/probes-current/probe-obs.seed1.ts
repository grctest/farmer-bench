import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { buildObservation } from '/workspace/farmer-bench/src/farmbench/engine/observe.ts';
import { processValueAddedBatch } from '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts';

const run = await createRun({ seed: '1' });
const state0 = run.state;
const withLine = {
  ...state0,
  finance: { ...state0.finance, cashCents: 20_000_000 },
};
const { buildProcessingLine } = await import(
  '/workspace/farmer-bench/src/farmbench/engine/value-added-processing.ts'
);
const built: any = buildProcessingLine(withLine, 'cheese', withLine.clock);
const withRaw = {
  ...built.state,
  inventory: [
    ...built.state.inventory,
    {
      id: 'L-PROBE-MILK-OBS',
      productId: 'milk',
      quantity: 100,
      unit: 'kg' as const,
      valueCents: 4189,
    },
  ],
};
const lineId = built.data.id;
const processed: any = processValueAddedBatch(
  withRaw,
  lineId,
  'L-PROBE-MILK-OBS',
  withRaw.clock,
);
const obs = buildObservation(processed.state) as any;
console.log(
  JSON.stringify(
    {
      observationKeys: Object.keys(obs),
      hasValueAdded: obs.valueAdded !== undefined,
      valueAddedKeys:
        obs.valueAdded === undefined ? null : Object.keys(obs.valueAdded),
      valueAddedFinishedLots:
        obs.valueAdded?.finishedLots?.map((l: any) => ({
          lotId: l.lotId,
          registerPriceCentsPerKg: l.registerPriceCentsPerKg,
          estimatedRevenueCents: l.estimatedRevenueCents,
        })) ?? null,
      salesKeys: obs.sales === undefined ? null : Object.keys(obs.sales),
      saleableLotIds: obs.sales?.saleableLots?.map((l: any) => l.lotId) ?? null,
      opportunities: obs.opportunities?.map((o: any) => ({
        id: o.id,
        tool: o.tool,
      })),
    },
    null,
    2,
  ),
);
