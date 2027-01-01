/** Advisor standing is a live, reputation-derived trust signal on advice weights. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advisorAdvice,
  advisorStandingReport,
} from '../../../src/farmbench/engine/advisories.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceAdviceNight,
  advicePrecisionConfidence,
  adviceSalePriceMultiplier,
  type PriceSignal,
} from '../../../src/farmbench/engine/market-advice.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-tools#Tool unit tests#advisor and standing tools]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    clock: clockAtTick(0),
    finance: { ...state.finance, cashCents: 10_000_000 },
  };
}

function withAdvisorScore(
  state: FarmState,
  sourceId: string,
  score: number,
): FarmState {
  const existing = state.reputation?.counterparties[sourceId] ?? {
    score: 50,
    defaults: 0,
    violations: 0,
    lastUpdateYearIndex: 0,
    lastUpdateDay: 1,
    lastReason: 'test',
  };
  return {
    ...state,
    reputation: {
      counterparties: {
        ...(state.reputation?.counterparties ?? {}),
        [sourceId]: { ...existing, score, lastReason: 'test' },
      },
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'advisor-standing-weighting',
  });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function truthKeys(value: unknown, path = ''): string[] {
  const hits: string[] = [];
  if (Array.isArray(value)) {
    for (const [index, entry] of value.entries()) {
      hits.push(...truthKeys(entry, `${path}[${index}]`));
    }
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(
      value as Record<string, unknown>,
    )) {
      if (key === 'truth') hits.push(`${path}.${key}`);
      hits.push(...truthKeys(child, `${path}.${key}`));
    }
  }
  return hits;
}

describe('advisor standing derives from earned reputation', () => {
  test('maps reputation scores onto published advisor bands and weights', () => {
    const state = base();
    expect(
      advisorStandingReport(
        withAdvisorScore(state, 'crop_consultant', 90),
        'crop_consultant',
      ),
    ).toMatchObject({ band: 'trusted', weight: 0.85, score: 90 });
    expect(
      advisorStandingReport(
        withAdvisorScore(state, 'crop_consultant', 50),
        'crop_consultant',
      ),
    ).toMatchObject({ band: 'neutral', weight: 1 });
    expect(
      advisorStandingReport(
        withAdvisorScore(state, 'crop_consultant', 10),
        'crop_consultant',
      ),
    ).toMatchObject({ band: 'blacklisted', weight: 1.5 });
    // A source without a counterparty record falls back to neutral.
    expect(advisorStandingReport(state, 'extension_bulletin')).toMatchObject({
      band: 'neutral',
      weight: 1,
    });
  });

  test('a weaker advisor standing widens the error band and damps the sale price', () => {
    const trusted = withAdvisorScore(base(), 'crop_consultant', 95);
    const blacklisted = withAdvisorScore(base(), 'crop_consultant', 5);

    const trustedRead = invoke('get_advice', trusted, {
      source: 'crop_consultant',
      topic: 'price',
      crop_id: 'corn',
    });
    const blacklistedRead = invoke('get_advice', blacklisted, {
      source: 'crop_consultant',
      topic: 'price',
      crop_id: 'corn',
    });
    expect(trustedRead.code).toBe('OK');
    expect(blacklistedRead.code).toBe('OK');

    const trustedData = dataOf(trustedRead);
    const blacklistedData = dataOf(blacklistedRead);
    expect(trustedData['advisorStanding']).toBe('trusted');
    expect(blacklistedData['advisorStanding']).toBe('blacklisted');
    expect(trustedData['appliedWeighting']).toBe(0.85);
    expect(blacklistedData['appliedWeighting']).toBe(1.5);
    expect(trustedData['appliedPrecisionBandCents']).toBe(21_250);
    expect(blacklistedData['appliedPrecisionBandCents']).toBe(37_500);
    expect(trustedData['weightApplication']).toBe('advice-precision-band');
    expect(trustedData['standingEffect']).toBe('advice-error-band');

    const trustedObs = trustedData['observation'] as {
      value: number;
      errorBand: number;
    };
    const blacklistedObs = blacklistedData['observation'] as {
      value: number;
      errorBand: number;
    };
    // Standing only scales the published band, never the reported value.
    expect(blacklistedObs.value).toBe(trustedObs.value);
    expect(blacklistedObs.errorBand).toBeGreaterThan(trustedObs.errorBand);

    const trustedSignal: PriceSignal = {
      id: 'delivered:trusted',
      sourceId: 'crop_consultant',
      topic: 'price',
      signalRef: 'signal:trusted',
      observation: {
        sourceId: 'crop_consultant',
        kind: 'agronomist',
        value: 556.7,
        errorBand: trustedObs.errorBand,
        accuracy: 0.86,
        bias: 0.12,
        conflictOfInterest: true,
      },
      observedAt: { yearIndex: 0, day: 1 },
      dueAt: { yearIndex: 0, day: 1 },
      expiresYearIndex: 0,
      expiresDay: 5,
      costCents: 15_000,
      ownerHours: 1,
    };
    const blacklistedSignal: PriceSignal = {
      ...trustedSignal,
      id: 'delivered:blacklisted',
      signalRef: 'signal:blacklisted',
      observation: {
        ...trustedSignal.observation,
        errorBand: blacklistedObs.errorBand,
      },
    };
    const enginePrice = 554;
    const trustedMultiplier = adviceSalePriceMultiplier(
      trustedSignal,
      enginePrice,
    );
    const blacklistedMultiplier = adviceSalePriceMultiplier(
      blacklistedSignal,
      enginePrice,
    );
    expect(
      advicePrecisionConfidence(trustedSignal.observation),
    ).toBeGreaterThan(advicePrecisionConfidence(blacklistedSignal.observation));
    expect(Math.abs(trustedMultiplier - 1)).toBeGreaterThan(
      Math.abs(blacklistedMultiplier - 1),
    );
  });

  test('the delivered signal carries the weighted band and no truth field leaks', () => {
    const state = withAdvisorScore(base(), 'crop_consultant', 5);
    const bought = invoke('get_advice', state, {
      source: 'crop_consultant',
      topic: 'price',
      crop_id: 'corn',
    });
    const boughtData = dataOf(bought);
    const ref = String(boughtData['signalRef']);
    const delivered = advanceAdviceNight(bought.state, clockAtTick(4));
    const signal =
      delivered.extendedSystems?.infoNetwork?.deliveredSignals?.[ref];
    if (signal === undefined) throw new TypeError('signal not delivered');
    expect(signal.advisorStanding).toBe('blacklisted');
    expect(signal.advisorStandingWeight).toBe(1.5);
    expect(signal.standingEffect).toBe('advice-error-band');
    const read = invoke('get_advice', delivered, { signalRef: ref });
    expect(read.code).toBe('OK');
    expect(dataOf(read)['advisorStanding']).toBe('blacklisted');
    expect(dataOf(read)['standingEffect']).toBe('advice-error-band');
    expect(truthKeys(read.data)).toEqual([]);
    expect(truthKeys(bought.data)).toEqual([]);
  });

  test('get_info_network and get_standing surface the band and weighting', () => {
    const state = withAdvisorScore(base(), 'crop_consultant', 5);
    const network = invoke('get_info_network', state, {});
    expect(network.code).toBe('OK');
    const networkData = dataOf(network);
    expect(networkData['creditStanding']).toMatchObject({ standing: 'good' });
    const standings = networkData['advisorStandings'] as readonly {
      sourceId: string;
      band: string;
      weight: number;
    }[];
    expect(
      standings.find((entry) => entry.sourceId === 'crop_consultant'),
    ).toMatchObject({ band: 'blacklisted', weight: 1.5 });

    const standing = invoke('get_standing', state, {});
    expect(standing.code).toBe('OK');
    const standingData = dataOf(standing);
    expect(standingData['creditStanding']).toBe('good');
    const advisorRows = standingData['advisorStandings'] as readonly {
      sourceId: string;
      band: string;
    }[];
    expect(
      advisorRows.find((entry) => entry.sourceId === 'crop_consultant')?.band,
    ).toBe('blacklisted');
  });

  test('advisorAdvice publishes the advisor band separately from the credit band', () => {
    const report = advisorAdvice({
      cashCents: 500_000,
      fieldCount: 1,
      advisorStanding: {
        sourceId: 'crop_consultant',
        counterpartyId: 'crop_consultant',
        score: 5,
        band: 'blacklisted',
        weight: 1.5,
      },
    });
    expect(report.standing).toBe('good');
    expect(report.advisorStanding).toBe('blacklisted');
    expect(report.advisorStandingScore).toBe(5);
    expect(report.standingWeight).toBe(1.5);
    expect(report.appliedPrecisionBandCents).toBe(37_500);
  });
});
