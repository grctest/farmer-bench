/** Round 92: Compare clearly states it is post-run only. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CompareScreen } from '../src/islands/CompareScreen.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#r92-agent3-compare-copy]]
describe('compare screen copy', () => {
  test('labels the screen as completed-run only', () => {
    const html = renderToStaticMarkup(createElement(CompareScreen));
    expect(html).toContain('Two completed runs aligned by simulation day');
    expect(html).toContain('live cell-diff is not available');
  });
});
