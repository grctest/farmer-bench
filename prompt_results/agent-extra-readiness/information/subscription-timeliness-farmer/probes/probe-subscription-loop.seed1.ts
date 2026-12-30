/**
 * Fixed-seed (seed 1) dispatcher probe for the subscription-timeliness farmer.
 *
 * Exercises the public tool surface end to end:
 *  orientation -> subscribe -> fidelity -> lag -> visit-cost settlement ->
 *  delivered reading -> transferred to sell_spot / work decision.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-loop.seed1.ts
 */
import { createRun, navSnapshot } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../../src/farmbench/tools/registry.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

async function advanceOneDay(s: any): Promise<void> {
  const day = s.run.state.clock.day;
  const year = s.run.state.clock.yearIndex;
  let guard = 0;
  while (
    s.run.state.clock.day === day &&
    s.run.state.clock.yearIndex === year &&
    guard++ < 20
  ) {
    if (s.reflectionPhase) {
      await invokeTool(s, 'end_day');
    } else {
      await invokeTool(s, 'end_phase');
    }
  }
  if (s.reflectionPhase) await invokeTool(s, 'end_day');
}

// ---------- 1. Orientation ----------
const run = await createRun({ seed });
const session = createSession(run);
const obs: any = await invokeTool(session, 'get_observation');
const phase = session.run.state.clock.phase;
const toolNames = availableToolsForState(
  session.run.state,
  phase,
).map((tool: any) => tool.name);

out.orientation = {
  clock: {
    yearIndex: session.run.state.clock.yearIndex,
    day: session.run.state.clock.day,
    phase,
  },
  observationInfoPresent: obs.data?.info !== undefined,
  infoKeys: obs.data?.info === undefined ? [] : Object.keys(obs.data.info),
  subscriptionIds: obs.data?.info?.subscriptionIds ?? null,
  noiseMultiplier: obs.data?.info?.noiseMultiplier ?? null,
  coveredSourceIds: obs.data?.info?.coveredSourceIds ?? null,
  availableSubscriptions:
    obs.data?.info?.availableSubscriptions?.map((offer: any) => ({
      id: offer.id,
      costCents: offer.costCents,
      noiseMultiplier: offer.noiseMultiplier,
      lagReductionDays: offer.lagReductionDays,
      coveredSourceIds: offer.coveredSourceIds,
      enablingTool: offer.enablingTool,
    })) ?? null,
  subscribeToolRegisteredInPhase: toolNames.includes('subscribe'),
  subscribeInAllPhases: ['morning', 'afternoon', 'evening', 'night'].map(
    (p) =>
      availableToolsForState(session.run.state, p).some(
        (tool: any) => tool.name === 'subscribe',
      ),
  ),
  getSubscriptionsToolRegistered: toolNames.includes('get_subscriptions'),
  getValueOfInformationToolRegistered:
    toolNames.includes('get_value_of_information'),
  getSubscriptions: await (async () => {
    const r: any = await invokeTool(session, 'get_subscriptions');
    return {
      code: r.code,
      active: r.data?.subscriptions?.length ?? null,
      catalogue: (r.data?.catalogue ?? []).map((c: any) => c.id),
      noiseMultiplier: r.data?.noiseMultiplier ?? null,
      sourceNoiseMultipliers: r.data?.sourceNoiseMultipliers ?? null,
    };
  })(),
  valueOfInformation: await (async () => {
    const r: any = await invokeTool(session, 'get_value_of_information');
    return {
      code: r.code,
      subscriptionPricing: r.data?.pricing?.subscriptions ?? null,
      activeSubscriptions: r.data?.subscriptions?.length ?? null,
    };
  })(),
};

// ---------- 2. Tool exposure: buy market_news through the dispatcher ----------
const cashBefore = session.run.state.finance.cashCents;
const navBefore = navSnapshot(session.run);
const subscribe: any = await invokeTool(session, 'subscribe', {
  subscriptionId: 'market_news',
});
const afterSubscribe = session.run.state;
const navAfter = navSnapshot(session.run);
out.subscribe = {
  code: subscribe.code,
  costCents: subscribe.data?.costCents,
  ownerHours: subscribe.data?.ownerHours,
  expiresAt: subscribe.data?.expiresAt,
  cashBeforeCents: cashBefore,
  cashAfterCents: afterSubscribe.finance.cashCents,
  cashDeltaCents: afterSubscribe.finance.cashCents - cashBefore,
  navDeltaCents: navAfter.navCents - navBefore.navCents,
  storedRecords:
    afterSubscribe.extendedSystems?.infoNetwork?.subscriptionRecords ?? null,
  duplicateAttempt: await (async () => {
    const r: any = await invokeTool(session, 'subscribe', {
      subscriptionId: 'market_news',
    });
    return { code: r.code };
  })(),
};

const obsAfter: any = await invokeTool(session, 'get_observation');
out.afterSubscribeObservation = {
  subscriptionIds: obsAfter.data?.info?.subscriptionIds,
  noiseMultiplier: obsAfter.data?.info?.noiseMultiplier,
  coveredSourceIds: obsAfter.data?.info?.coveredSourceIds,
  cashCents: obsAfter.data?.finance?.cashCents ?? obsAfter.data?.cashCents ?? null,
};

// ---------- 3. Fidelity + 4. Timeliness + 5. Reading delivery ----------
// Compare an unsubscribed run against a subscribed run with identical calls.
async function adviceRoundTrip(withSubscription: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (withSubscription) {
    await invokeTool(s, 'subscribe', { subscriptionId: 'market_news' });
  }
  const ask: any = await invokeTool(s, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
  });
  const stateAtAsk = s.run.state;
  const pendingCentsBefore = stateAtAsk.finance.cashCents;
  // End the day (evening -> night -> next morning), closing any reflection
  // window. lag 0 delivers that night; lag 1 delivers the following night.
  const day1RequestedOn = stateAtAsk.clock.day;
  await advanceOneDay(s);
  const afterOneNight = s.run.state;
  const deliveredAfterOneNight =
    afterOneNight.extendedSystems?.infoNetwork?.deliveredSignals ?? {};
  const read: any = await invokeTool(s, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
    signalRef: ask.data?.signalRef,
  });
  // A second night so any lag=1 signal can arrive.
  await advanceOneDay(s);
  const afterTwoNights = s.run.state;
  const deliveredAfterTwoNights =
    afterTwoNights.extendedSystems?.infoNetwork?.deliveredSignals ?? {};
  const refSignal = deliveredAfterTwoNights[ask.data?.signalRef];
  return {
    withSubscription,
    askCode: ask.code,
    observedAt: ask.data?.observedAt ?? null,
    dueAt: ask.data?.dueAt ?? null,
    lagDays: ask.data?.lagDays ?? null,
    publishedLagDays: ask.data?.publishedLagDays ?? null,
    costCents: ask.data?.costCents ?? null,
    publishedCostCents: ask.data?.publishedCostCents ?? null,
    subscriptionWaiver: ask.data?.subscriptionWaiver ?? null,
    observationFidelity: ask.data?.observationFidelity ?? null,
    observation: ask.data?.observation ?? null,
    observationNoiseScale: ask.data?.subscriptionMultiplier ?? null,
    signalRef: ask.data?.signalRef ?? null,
    cashAtAsk: pendingCentsBefore,
    day1RequestedOn,
    deliveredKeysAfterOneNight: Object.keys(deliveredAfterOneNight),
    deliveredAfterOneNight: Object.values(deliveredAfterOneNight).map(
      (sig: any) => ({
        topic: sig.topic,
        value: sig.observation?.value,
        errorBand: sig.observation?.errorBand,
        observedAt: sig.observedAt,
      }),
    ),
    deliveredAfterTwoNights: Object.values(deliveredAfterTwoNights).map(
      (sig: any) => ({
        topic: sig.topic,
        value: sig.observation?.value,
        errorBand: sig.observation?.errorBand,
        observedAt: sig.observedAt,
      }),
    ),
    chosenDeliveredSignal:
      refSignal === undefined
        ? null
        : {
            value: refSignal.observation?.value,
            errorBand: refSignal.observation?.errorBand,
            observedAt: refSignal.observedAt,
            dueAt: refSignal.dueAt,
            costCents: refSignal.costCents,
          },
    readWithSignalRefCode: read.code,
    readWithSignalRef: read.data ?? null,
  };
}

out.adviceWithoutSubscription = await adviceRoundTrip(false);
out.adviceWithSubscription = await adviceRoundTrip(true);

// ---------- 6. Cost settlement: ledger impact of a covered visit ----------
const runCost = await createRun({ seed });
const sessionCost = createSession(runCost);
const cashBeforeVisit = sessionCost.run.state.finance.cashCents;
const visitUncovered: any = await invokeTool(sessionCost, 'get_advice', {
  source: 'crop_consultant',
  topic: 'yield',
});
const cashAfterUncoveredVisit = sessionCost.run.state.finance.cashCents;

const runCovered = await createRun({ seed });
const sessionCovered = createSession(runCovered);
await invokeTool(sessionCovered, 'subscribe', { subscriptionId: 'agronomy_service' });
const cashBeforeCoveredVisit = sessionCovered.run.state.finance.cashCents;
const visitCovered: any = await invokeTool(sessionCovered, 'get_advice', {
  source: 'crop_consultant',
  topic: 'yield',
});
const cashAfterCoveredVisit = sessionCovered.run.state.finance.cashCents;
out.costSettlement = {
  uncovered: {
    code: visitUncovered.code,
    costCents: visitUncovered.data?.costCents,
    publishedCostCents: visitUncovered.data?.publishedCostCents,
    subscriptionWaiver: visitUncovered.data?.subscriptionWaiver,
    cashDeltaCents: cashAfterUncoveredVisit - cashBeforeVisit,
  },
  covered: {
    code: visitCovered.code,
    costCents: visitCovered.data?.costCents,
    publishedCostCents: visitCovered.data?.publishedCostCents,
    subscriptionWaiver: visitCovered.data?.subscriptionWaiver,
    cashDeltaCents: cashAfterCoveredVisit - cashBeforeCoveredVisit,
    cashBeforeSubscribe: cashBeforeVisit,
  },
  ledgerProfessionalFeesPosted: (() => {
    const entries = sessionCost.run.state.ledger.postings;
    return entries
      .filter((e: any) =>
        String(e.memo ?? '').includes('crop_consultant'),
      )
      .map((e: any) => ({
        memo: e.memo,
        entries: e.entries?.map((p: any) => ({
          accountId: p.accountId,
          direction: p.direction,
          amountCents: p.amountCents,
        })),
      }));
  })(),
};

// ---------- 7. Decision effect: delivered price signal moves sell_spot ----------
// A delivered price signal is consumed by sell_spot through
// adviceSaleDecision -> adviceSalePriceMultiplier (markets-tool-sell-spot.ts).
// The probe resolves the signal through the dispatcher and applies the same
// engine-owned multiplier to the engine quote to show the settled-price delta.
async function priceDecisionRoundTrip(withSubscription: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (withSubscription) {
    await invokeTool(s, 'subscribe', { subscriptionId: 'market_news' });
  }
  const ask: any = await invokeTool(s, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
  });
  await advanceOneDay(s);
  const signalRef = ask.data?.signalRef;
  const delivered =
    s.run.state.extendedSystems?.infoNetwork?.deliveredSignals ?? {};
  const hasSignal = Object.prototype.hasOwnProperty.call(delivered, signalRef);
  const readBack: any = await invokeTool(s, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    signalRef,
  });
  const click: any = await invokeTool(s, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
    signalRef,
  });
  const signal = delivered[signalRef];
  const enginePrice = await (async () => {
    const { marketPrice, createMarketState } = await import(
      '../../../../../src/farmbench/engine/markets.ts'
    );
    return marketPrice(
      s.run.state.market ?? createMarketState(),
      'corn',
    );
  })();
  const { adviceSalePriceMultiplier } = await import(
    '../../../../../src/farmbench/engine/market-advice.ts'
  );
  const multiplier =
    signal === undefined
      ? null
      : adviceSalePriceMultiplier(signal, enginePrice);
  return {
    withSubscription,
    askLagDays: ask.data?.lagDays ?? null,
    askCostCents: ask.data?.costCents ?? null,
    askObservation: ask.data?.observation ?? null,
    hasDeliveredSignalAfterOneNight: hasSignal,
    deliveredSignal:
      signal === undefined
        ? null
        : {
            value: signal.observation?.value,
            errorBand: signal.observation?.errorBand,
            observedAt: signal.observedAt,
            dueAt: signal.dueAt,
          },
    readBackCode: readBack.code,
    readBackDecisionUsable: readBack.data?.decisionUsable ?? null,
    readBackState: readBack.data?.state ?? null,
    readBackSignal: readBack.data?.signal ?? null,
    readBackValue: readBack.data?.observation?.value ?? readBack.data?.value ?? null,
    clickCode: click.code,
    enginePriceCentsPerUnit: enginePrice,
    adviceSalePriceMultiplier: multiplier,
    effectivePriceCentsPerUnit:
      multiplier === null ? null : Math.round(enginePrice * multiplier),
  };
}
out.decisionEffectWithoutSubscription = await priceDecisionRoundTrip(false);
out.decisionEffectWithSubscription = await priceDecisionRoundTrip(true);

// ---------- 5b. Scouting fidelity effect (scout_field via dispatcher) ----------
async function scoutRoundTrip(withSubscription: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (withSubscription) {
    await invokeTool(s, 'subscribe', { subscriptionId: 'agronomy_service' });
  }
  const fieldId = s.run.state.fields[0]?.id;
  const visit: any = await invokeTool(s, 'scout_field_visit', {
    fieldId,
    focus: 'pest',
  });
  const freeWalk: any = await invokeTool(s, 'scout_field', {
    fieldId,
    focus: 'pest',
  });
  const { scoutingTruth } = await import(
    '../../../../../src/farmbench/engine/scouting.ts'
  );
  const truth = scoutingTruth(
    r.state.fields[0],
    r.state.clock,
    'pest',
    seed,
    r.state.climate,
  );
  const values = visit.data?.record?.observation?.values ?? {};
  return {
    withSubscription,
    visitCode: visit.code,
    visitSubscriptionMultiplier: visit.data?.subscriptionMultiplier ?? null,
    visitSensorMultiplier: visit.data?.sensorMultiplier ?? null,
    visitValues: visit.data?.record?.observation?.values ?? null,
    truth,
    absoluteErrorByKey: Object.fromEntries(
      Object.entries(truth).map(([key, value]) => [
        key,
        Math.round(Math.abs((values[key] ?? 0) - value) * 1000) / 1000,
      ]),
    ),
    visitPrecision: visit.data?.record?.observation?.precision ?? null,
    visitErrorBand: visit.data?.record?.observation?.errorBand ?? null,
    freeWalkCode: freeWalk.code,
    freeWalkData: freeWalk.data ?? null,
  };
}
out.scoutingWithoutSubscription = await scoutRoundTrip(false);
out.scoutingWithSubscription = await scoutRoundTrip(true);

console.log(JSON.stringify(out, null, 2));