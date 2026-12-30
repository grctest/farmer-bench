/**
 * Fixed-seed (seed 1) dispatcher probe for subscription variants:
 *  - weather_premium: forecast band detail and paid-weather advice fidelity
 *  - advisory_desk: covered sources are already zero-fee and zero-lag
 *  - multi-day persistence: the subscription record and delivery survive ticks
 *
 * Run: bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-variants.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

// ---------- weather_premium ----------
async function weatherRoundTrip(withSubscription: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (withSubscription) {
    await invokeTool(s, 'subscribe', { subscriptionId: 'weather_premium' });
  }
  const forecast: any = await invokeTool(s, 'get_weather_forecast', {
    days: 2,
  });
  const advice: any = await invokeTool(s, 'get_advice', {
    source: 'paid_weather_service',
    topic: 'frost',
  });
  const cashAfterVisit = s.run.state.finance.cashCents;
  const fallbackBody = await (async () => {
    const r2 = await createRun({ seed });
    const s2 = createSession(r2);
    if (withSubscription) {
      await invokeTool(s2, 'subscribe', { subscriptionId: 'weather_premium' });
    }
    const w: any = await invokeTool(s2, 'get_advice', {
      source: 'paid_weather_service',
      topic: 'weather',
    });
    return { code: w.code, data: w.data ?? null };
  })();
  return {
    withSubscription,
    forecastCode: forecast.code,
    weatherPremium: forecast.data?.weatherPremium ?? null,
    bandDetail: forecast.data?.bandDetail ?? null,
    enablingTool: forecast.data?.enablingTool ?? null,
    firstForecastConfidence: forecast.data?.forecasts?.[0]?.confidence ?? null,
    adviceCode: advice.code,
    adviceError: advice.data?.reason === 'INVARIANT_VIOLATION' ? advice.data : null,
    adviceCostCents: advice.data?.costCents ?? null,
    publishedCostCents: advice.data?.publishedCostCents ?? null,
    subscriptionWaiver: advice.data?.subscriptionWaiver ?? null,
    adviceLagDays: advice.data?.lagDays ?? null,
    adviceDueAt: advice.data?.dueAt ?? null,
    adviceObservationFidelity: advice.data?.observationFidelity ?? null,
    adviceObservation: advice.data?.observation ?? null,
    weatherTopicFallback: fallbackBody,
    cashAfterVisit,
  };
}
out.weatherWithoutSubscription = await weatherRoundTrip(false);
out.weatherWithSubscription = await weatherRoundTrip(true);

// ---------- advisory_desk: are the covered visit fees real? ----------
async function deskRoundTrip(withSubscription: boolean) {
  const r = await createRun({ seed });
  const s = createSession(r);
  if (withSubscription) {
    await invokeTool(s, 'subscribe', { subscriptionId: 'advisory_desk' });
  }
  const lender: any = await invokeTool(s, 'get_advice', {
    source: 'farm_lender',
    topic: 'yield',
  });
  const dealer: any = await invokeTool(s, 'get_advice', {
    source: 'equipment_dealer',
    topic: 'equipment',
  });
  return {
    withSubscription,
    lender: {
      code: lender.code,
      costCents: lender.data?.costCents ?? null,
      publishedCostCents: lender.data?.publishedCostCents ?? null,
      lagDays: lender.data?.lagDays ?? null,
      publishedLagDays: lender.data?.publishedLagDays ?? null,
      observationFidelity: lender.data?.observationFidelity ?? null,
    },
    dealer: {
      code: dealer.code,
      costCents: dealer.data?.costCents ?? null,
      publishedCostCents: dealer.data?.publishedCostCents ?? null,
      lagDays: dealer.data?.lagDays ?? null,
      publishedLagDays: dealer.data?.publishedLagDays ?? null,
      observationFidelity: dealer.data?.observationFidelity ?? null,
    },
  };
}
out.deskWithoutSubscription = await deskRoundTrip(false);
out.deskWithSubscription = await deskRoundTrip(true);

// ---------- multi-day persistence and expiry ----------
const run = await createRun({ seed });
const session = createSession(run);
const sub: any = await invokeTool(session, 'subscribe', {
  subscriptionId: 'market_news',
});
async function advanceDay() {
  const day = session.run.state.clock.day;
  const year = session.run.state.clock.yearIndex;
  let guard = 0;
  while (
    session.run.state.clock.day === day &&
    session.run.state.clock.yearIndex === year &&
    guard++ < 20
  ) {
    if (session.reflectionPhase) {
      await invokeTool(session, 'end_day');
    } else {
      await invokeTool(session, 'end_phase');
    }
  }
  if (session.reflectionPhase) {
    await invokeTool(session, 'end_day');
  }
}
const dayTrace: unknown[] = [];
for (let day = 1; day <= 5; day++) {
  const ask: any = await invokeTool(session, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
  });
  await advanceDay();
  const delivered =
    session.run.state.extendedSystems?.infoNetwork?.deliveredSignals ?? {};
  const ref = ask.data?.signalRef;
  const deliveredSignal = ref === undefined ? undefined : delivered[ref];
  const obs: any = await invokeTool(session, 'get_observation');
  dayTrace.push({
    day,
    clockAfter: {
      yearIndex: session.run.state.clock.yearIndex,
      day: session.run.state.clock.day,
    },
    askCode: ask.code,
    dueAt: ask.data?.dueAt ?? null,
    lagDays: ask.data?.lagDays ?? null,
    costCents: ask.data?.costCents ?? null,
    observationFidelity: ask.data?.observationFidelity ?? null,
    signalDeliveredAfterNight:
      deliveredSignal === undefined
        ? null
        : {
            value: deliveredSignal.observation?.value,
            errorBand: deliveredSignal.observation?.errorBand,
            observedAt: deliveredSignal.observedAt,
          },
    observationSubscriptionIds: obs.data?.info?.subscriptionIds ?? null,
    observationNoiseMultiplier: obs.data?.info?.noiseMultiplier ?? null,
    cashCents: session.run.state.finance.cashCents,
  });
}
out.multiDay = {
  subscribeCode: sub.code,
  expiresAt: sub.data?.expiresAt ?? null,
  days: dayTrace,
};

// ---------- expiry boundary (direct state clock at day 365) ----------
{
  const r = await createRun({ seed });
  const s = createSession(r);
  await invokeTool(s, 'subscribe', { subscriptionId: 'market_news' });
  const state = s.run.state;
  // Move the clock to day 365 without re-running the whole year.
  const stateOn365 = {
    ...state,
    clock: { ...state.clock, day: 365 },
  };
  const runOn365 = { ...r, state: stateOn365 };
  const s365 = createSession(runOn365);
  const subs365: any = await invokeTool(s365, 'get_subscriptions');
  const sub365 = s365.run.state;
  const stateOnNextYear = {
    ...sub365,
    clock: { ...sub365.clock, yearIndex: 1, day: 1 },
  };
  const runNext = { ...r, state: stateOnNextYear };
  const sNext = createSession(runNext);
  const subsNext: any = await invokeTool(sNext, 'get_subscriptions');
  out.expiryBoundary = {
    activeOnDay365: subs365.data?.subscriptions?.length ?? null,
    noiseMultiplierOnDay365: subs365.data?.noiseMultiplier ?? null,
    activeOnNextYearDay1: subsNext.data?.subscriptions?.length ?? null,
    noiseMultiplierOnNextYearDay1: subsNext.data?.noiseMultiplier ?? null,
  };
}

console.log(JSON.stringify(out, null, 2));