import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FloristBench } from '../src/components/game/florist-bench.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#florist-bench-empty]]
function markup(context: unknown): string {
  return renderToStaticMarkup(
    createElement(FloristBench, { context: context as never }),
  );
}

describe('florist bench empty state', () => {
  test('explains how to start when the desk has no flower lots', () => {
    const html = markup({
      records: [],
      marketPrices: [],
      domains: ['flower'],
      desks: {},
    });
    expect(html).toContain('No flower lots yet');
    expect(html).toContain('Plant a flower crop');
  });

  test('renders nothing without any flower evidence', () => {
    expect(
      markup({ records: [], marketPrices: [], domains: [], desks: {} }),
    ).toBe('');
  });
});
