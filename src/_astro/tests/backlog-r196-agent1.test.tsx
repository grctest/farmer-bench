/** Round-196: market desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarketDesk } from '../src/components/game/market-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r196-agent1]]
describe('market desk glossary chips', () => {
  test('renders basis, futures, options, hedge and HTA terms', () => {
    const markup = renderToStaticMarkup(
      createElement(MarketDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Basis');
    expect(markup).toContain('Futures');
    expect(markup).toContain('Options');
    expect(markup).toContain('Hedge');
    expect(markup).toContain('HTA');
  });
});
