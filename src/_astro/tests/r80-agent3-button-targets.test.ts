/** Round 80: shared button sizes meet the 44px touch target floor. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buttonVariants } from '../src/components/ui/button.tsx';
import { Input } from '../src/components/ui/input.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r80-agent3-button-targets]]
describe('button touch targets', () => {
  test('all button sizes carry min-h-11', () => {
    for (const size of [
      'xs',
      'sm',
      'icon',
      'icon-xs',
      'icon-sm',
      'icon-lg',
    ] as const) {
      expect(buttonVariants({ size })).toContain('min-h-11');
    }
  });

  test('the shared input meets the 44px floor', () => {
    const html = renderToStaticMarkup(createElement(Input, { 'aria-label': 'Test' }));
    expect(html).toContain('min-h-11');
  });
});
