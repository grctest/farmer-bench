/** Round-245 agent-2 sweep: proxy lens cards never show a cash delta. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LensEvidenceView } from '../src/api/types.ts';
import { LensLibraryBody } from '../src/components/game/lens-library.tsx';

function evidence(proxy: boolean): LensEvidenceView {
  return {
    artifactPath: 'dist/lens.json',
    summary: {
      lenses: 1,
      uniquePairs: 1,
      passCount: 1,
      proxyCount: proxy ? 1 : 0,
      duplicateLenses: 0,
      metrics: [],
    },
    pairs: [],
    entries: [
      {
        lens: 'lens-1',
        pass: true,
        seed: 1,
        seedProfitable: true,
        deltaCents: 12_345,
        metric: 'proxy',
        proxy,
        pairId: 'pair-1',
        carefulHash: 'aa',
        controlHash: 'bb',
        verdicts: [],
      },
    ],
    unpublished: [],
    seeds: [],
    publishedSeed: 1,
  } as unknown as LensEvidenceView;
}

describe('proxy lens card delta', () => {
  test('a proxy metric card says no cash delta instead of showing one', () => {
    const text = renderToStaticMarkup(
      createElement(LensLibraryBody, { evidence: evidence(true) }),
    );
    expect(text).toContain('proxy metric - no cash delta');
    expect(text).not.toContain('$123.45');
  });

  test('a non-proxy card still shows the cash delta', () => {
    const text = renderToStaticMarkup(
      createElement(LensLibraryBody, { evidence: evidence(false) }),
    );
    expect(text).toContain('Delta');
    expect(text).toContain('$123.45');
  });
});
