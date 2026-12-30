/**
 * Fixed-seed (seed 1) metadata-integrity probe:
 *  - fresh observation omits the info slice / subscription catalogue
 *  - get_advice source list mislabels free sources as coveredBySubscription
 *  - retained advice reads recompute chargedCost/lag from current subscriptions
 *
 * Run: bun prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/probes/probe-subscription-metadata.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

// ---------- fresh observation orientation ----------
{
  const run = await createRun({ seed });
  const session = createSession(run);
  const obs: any = await invokeTool(session, 'get_observation');
  out.freshObservation = {
    infoPresent: obs.data?.info !== undefined,
    infoKeys: obs.data?.info === undefined ? [] : Object.keys(obs.data.info),
    catalogueKeys: Object.keys(obs.data?.catalogues ?? {}),
    hasSubscriptionCatalogue: JSON.stringify(obs.data?.catalogues ?? {}).includes(
      'subscription',
    ),
    opportunitiesMentioningSubscription: (obs.data?.opportunities ?? []).filter(
      (entry: any) =>
        JSON.stringify(entry).toLowerCase().includes('subscription') ||
        entry.tool === 'subscribe',
    ),
  };
  const infoNetwork: any = await invokeTool(session, 'get_info_network');
  out.freshInfoNetworkCatalogue = {
    code: infoNetwork.code,
    subscriptionIds: (infoNetwork.data?.catalogue?.subscriptions ?? []).map(
      (s: any) => s.id,
    ),
    hasEnablingToolOnCatalogue:
      infoNetwork.data?.catalogue?.subscriptions?.some(
        (s: any) => s.enablingTool !== undefined,
      ) ?? false,
  };
  const subList: any = await invokeTool(session, 'get_subscriptions');
  out.freshGetSubscriptions = {
    code: subList.code,
    hasEnablingToolOnCatalogue: (subList.data?.catalogue ?? []).some(
      (s: any) => s.enablingTool !== undefined,
    ),
  };
}

// ---------- free sources mislabelled coveredBySubscription ----------
{
  const run = await createRun({ seed });
  const session = createSession(run);
  const listing: any = await invokeTool(session, 'get_advice', {});
  out.freeSourceCoverage = {
    code: listing.code,
    sources: (listing.data?.sources ?? []).map((s: any) => ({
      id: s.id,
      costCents: s.costCents,
      coveredBySubscription: s.coveredBySubscription,
    })),
  };
}

// ---------- retained read recomputed after subscribing ----------
{
  const run = await createRun({ seed });
  const session = createSession(run);
  const ask: any = await invokeTool(session, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
    crop_id: 'corn',
  });
  const cashBeforeSubscribe = session.run.state.finance.cashCents;
  await invokeTool(session, 'subscribe', { subscriptionId: 'market_news' });
  const obs: any = await invokeTool(session, 'get_observation');
  const read = (obs.data?.info?.adviceReads ?? []).find(
    (entry: any) => entry.sourceId === 'market_analyst',
  );
  out.retroactiveRead = {
    askCode: ask.code,
    askCostCents: ask.data?.costCents ?? null,
    askLagDays: ask.data?.lagDays ?? null,
    cashAfterVisit: cashBeforeSubscribe,
    readAfterSubscribe: read === undefined
      ? null
      : {
          chargedCostCents: read.chargedCostCents ?? null,
          deliveredLagDays: read.deliveredLagDays ?? null,
          lagDays: read.lagDays ?? null,
          costCents: read.costCents ?? null,
        },
  };
}

console.log(JSON.stringify(out, null, 2));