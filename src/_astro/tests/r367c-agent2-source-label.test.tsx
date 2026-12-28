/** Round-367c agent-2 sweep: a shared source label distinguishes live, baseline and estimate readouts. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SourceLabel } from '../src/components/common/game-ui.tsx';

describe('source label primitive', () => {
  test('labels live, baseline and estimate values with a title', () => {
    const live = renderToStaticMarkup(
      createElement(SourceLabel, { source: 'live' }),
    );
    expect(live).toContain('live');
    expect(live).toContain('Read from the live farm state');

    const baseline = renderToStaticMarkup(
      createElement(SourceLabel, { source: 'baseline' }),
    );
    expect(baseline).toContain('baseline');
    expect(baseline).toContain('Reference baseline');

    const estimate = renderToStaticMarkup(
      createElement(SourceLabel, { source: 'estimate' }),
    );
    expect(estimate).toContain('estimate');
    expect(estimate).toContain('Advisory estimate');
  });
});
