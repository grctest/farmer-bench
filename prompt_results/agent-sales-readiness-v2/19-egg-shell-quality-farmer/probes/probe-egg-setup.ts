/**
 * Fixed-seed (seed 1) setup probe: housing, layer flock, egg observation,
 * collect and sell through the public dispatcher.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/19-egg-shell-quality-farmer/probes/probe-egg-setup.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state as any;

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

log('OPENING', {
  cash: st().finance.cashCents,
  clock: st().clock,
  herds: st().livestock.length,
});

const guide = await call('get_herd_guide', {});
log('HOUSING_GUIDE', {
  code: guide.code,
  rows: guide.data?.rows?.map((r: any) => ({
    kind: r.kind,
    eggPremiumMultiplier: r.eggPremiumMultiplier,
    gradeLabel: r.gradeLabel,
  })),
});

const housing = await call('create_housing', {
  kind: 'freerange',
  capacityHead: 200,
  condition: 90,
});
log('CREATE_HOUSING', { code: housing.code, data: housing.data });

const buy = await call('buy_livestock', {
  species: 'layer',
  head: 40,
  housing: 'range',
  housingId: housing.data?.housingId,
});
log('BUY_LAYERS', {
  code: buy.code,
  herdId: buy.data?.herdId,
  head: st().livestock[0]?.head,
  housingId: st().livestock[0]?.housingId,
  housing: st().livestock[0]?.housing,
  shellQuality: st().livestock[0]?.poultryCycle?.batches?.[0]?.shellQualityPct,
});

const reg = await call('manage_poultry', { action: 'register', herdId: buy.data?.herdId });
log('REGISTER_POULTRY', { code: reg.code, data: reg.data });

log('AFTER_REGISTER_SHELL', {
  poultry: st().livestock[0]?.poultryCycle,
});

const obs = await call('get_observation', {});
const herdObs = obs.data?.observation?.herds?.find((h: any) => h.id === buy.data?.herdId);
log('OBS_EGG_LAY', {
  eggLay: herdObs?.eggLay ?? null,
  poultryBatches: herdObs?.poultryBatches ?? herdObs?.poultryCycle ?? null,
});

for (let d = 1; d <= 3; d += 1) {
  await advanceDay();
  log('DAY_ADVANCE', {
    day: st().clock.day,
    productUnits: st().livestock[0]?.productUnits,
    phase: st().clock.phase,
  });
}

const collect = await call('manage_livestock', {
  action: 'collect',
  herdId: buy.data?.herdId,
  product: 'eggs',
});
log('COLLECT_EGGS', {
  code: collect.code,
  data: collect.data,
  lots: st()
    .inventory.filter((l: any) => l.productId === 'eggs')
    .map((l: any) => ({
      id: l.id,
      quantity: l.quantity,
      unit: l.unit,
      grade: l.grade,
      valueCents: l.valueCents,
      origin: l.origin,
    })),
});

const sell = await call('sell_product', { product: 'eggs', quantity: 40 });
log('SELL_EGGS', {
  code: sell.code,
  data: sell.data,
});

const sellForged = await call('sell_product', {
  product: 'eggs',
  quantity: 40,
  priceCents: 99999,
});
log('SELL_FORGED_PRICE', { code: sellForged.code, data: sellForged.data });
