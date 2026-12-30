/**
 * Fixed-seed (seed=1) probe for the advisor-standing lens.
 *
 * Walks the public dispatcher for get_standing / get_advice / get_info_network,
 * compares standing bands across good/watch/poor farm states, and scans every
 * published advice payload for a leaked `truth` key.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/advisor-standing-farmer/probes/probe-standing-advice.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { advisorAdvice, standingRating } from '../../../../../src/farmbench/engine/advisories.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function truthKeys(value: unknown, path = ''): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    value.forEach((entry, index) => hits.push(...truthKeys(entry, `${path}[${index}]`)));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (key === 'truth') hits.push(`${path}.${key}`);
      hits.push(...truthKeys(child, `${path}.${key}`));
    }
  }
  return hits;
}

const report: Record<string, unknown> = { seed, observations: {} };
const observations = report.observations as Record<string, unknown>;

const session = createSession({ ...base });
const standingRes = await invokeTool(session, 'get_standing', {});
observations.getStanding = { code: standingRes.code, data: standingRes.data };

const freeAdvice = await invokeTool(session, 'get_advice', {});
observations.getAdviceFree = { code: freeAdvice.code, data: freeAdvice.data };

const infoRes = await invokeTool(session, 'get_info_network', {});
observations.getInfoNetwork = {
  code: infoRes.code,
  keys: infoRes.data && typeof infoRes.data === 'object' ? Object.keys(infoRes.data as object) : [],
  hasStanding: JSON.stringify(infoRes.data ?? {}).includes('standing'),
};

const paid = await invokeTool(session, 'get_advice', {
  sourceId: 'crop_consultant',
  topic: 'price',
  crop_id: 'corn',
});
observations.getAdvicePaid = { code: paid.code, data: paid.data };

const repSession = createSession({ ...base });
const rep = await invokeTool(repSession, 'get_advice', {
  sourceId: 'extension_bulletin',
  topic: 'buyer_reputation',
});
observations.getAdviceBuyerReputation = { code: rep.code, data: rep.data };

observations.truthKeyHits = {
  standing: truthKeys(standingRes.data),
  freeAdvice: truthKeys(freeAdvice.data),
  infoNetwork: truthKeys(infoRes.data),
  paidAdvice: truthKeys(paid.data),
  buyerReputationAdvice: truthKeys(rep.data),
};

// Simulate the three standing bands by editing only debt/operating-line, so
// cash stays identical across states (isolates standing from cash effects).
const states: Record<string, FarmState> = {
  good: {
    ...base.state,
    finance: { ...base.state.finance, cashCents: 250_000, debtCents: 0, operatingLineCents: 500_000 },
  },
  watch: {
    ...base.state,
    finance: { ...base.state.finance, cashCents: 250_000, debtCents: 10_000, operatingLineCents: 500_000 },
  },
  poor: {
    ...base.state,
    finance: { ...base.state.finance, cashCents: 250_000, debtCents: 600_000, operatingLineCents: 500_000 },
  },
};

const bandComparison: Record<string, unknown> = {};
for (const [name, state] of Object.entries(states)) {
  const rating = standingRating({
    cashCents: state.finance.cashCents,
    debtCents: state.finance.debtCents,
    operatingLineCents: state.finance.operatingLineCents,
  });
  const advice = advisorAdvice({
    cashCents: state.finance.cashCents,
    fieldCount: state.fields.length,
    standing: rating.standing,
  });
  const sessionForBand = createSession({ ...base, state });
  const res = await invokeTool(sessionForBand, 'get_advice', {});
  bandComparison[name] = {
    rating: rating.standing,
    standingWeight: advice.standingWeight,
    appliedPrecisionBandCents: advice.appliedPrecisionBandCents,
    weightApplication: advice.weightApplication,
    lines: advice.lines,
    dispatcher: res.code === 'OK' ? res.data : { code: res.code },
    cashAfterCents: sessionForBand.run.state.finance.cashCents,
  };
}
observations.standingBands = bandComparison;

console.log(JSON.stringify(report, null, 2));
