import { createRun } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';

const fresh = async () => {
  const run = await createRun({ seed: '1' });
  return { run, session: createSession(run) };
};

const summarize = (envelope: {
  code: string;
  data?: unknown;
}): Record<string, unknown> => {
  const data = (envelope.data ?? {}) as Record<string, unknown>;
  return {
    code: envelope.code,
    keys: Object.keys(data),
    data: {
      species: data.species,
      herdId: data.herdId,
      headCount: data.headCount,
      pickupDay: data.pickupDay,
      dueDay: data.dueDay,
      usedToday: data.usedToday,
      dailyCapacityHead: data.dailyCapacityHead,
      remainingToday: data.remainingToday,
      payoutCents: data.payoutCents,
      basePayoutCents: data.basePayoutCents,
      payoutBasis: data.payoutBasis,
      processorStandingScore: data.processorStandingScore,
      processorStandingScoreAfter: data.processorStandingScoreAfter,
      processorStandingDelta: data.processorStandingDelta,
      welfareScore: data.welfareScore,
      welfareMultiplier: data.welfareMultiplier,
      deliveryAcceptance: data.deliveryAcceptance,
      overflow: data.overflow,
      overflowCode: data.overflowCode,
      queued: data.queued,
      deferredHead: data.deferredHead,
      reasons: data.reasons,
      enablingTool: data.enablingTool,
      ignoredArgs: data.ignoredArgs,
    },
  };
};

const first = await fresh();
const q0 = await invokeTool(first.session, 'get_processor_queue', {});
const send40 = await invokeTool(first.session, 'send_to_processing', {
  herdId: 'H-001',
  species: 'layer',
  headCount: 40,
});
const q1 = await invokeTool(first.session, 'get_processor_queue', {});
const send20 = await invokeTool(first.session, 'send_to_processing', {
  herdId: 'H-001',
  species: 'layer',
  headCount: 20,
});
const q2 = await invokeTool(first.session, 'get_processor_queue', {});

const injected = await fresh();
const callerPrice = await invokeTool(injected.session, 'send_to_processing', {
  herdId: 'H-001',
  species: 'layer',
  headCount: 60,
  priceCents: 999999,
  priceCentsPerHead: 999999,
  payoutCents: 999999,
  grade: 'prime',
});

const standstill = await fresh();
await invokeTool(standstill.session, 'buy_livestock', {
  species: 'layer',
  head: 30,
});
const blocked = await invokeTool(standstill.session, 'send_to_processing', {
  herdId: 'H-001',
  species: 'layer',
  headCount: 10,
});

console.log(
  JSON.stringify(
    {
      queueBefore: q0.data,
      send40: summarize(send40),
      queueAfter40: q1.data,
      send20Overflow: summarize(send20),
      queueAfter20: q2.data,
      callerPriceRejected: summarize(callerPrice),
      gateRefusal: summarize(blocked),
    },
    null,
    2,
  ),
);