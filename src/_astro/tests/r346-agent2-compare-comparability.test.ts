/** Round-346 agent-2 sweep: Compare states that equal NAV does not prove an equivalent farm. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CompareScreen } from '../src/islands/CompareScreen.tsx';

describe('compare comparability statement', () => {
  test('states equal NAV does not prove an equivalent farm', () => {
    const html = renderToStaticMarkup(createElement(CompareScreen));
    expect(html).toContain('Equal NAV does not');
    expect(html).toContain('equivalent farm');
  });
});
