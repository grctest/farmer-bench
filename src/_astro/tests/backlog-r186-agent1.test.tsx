/** Round-186: finance desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FinanceDesk } from '../src/components/game/finance-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r186-agent1]]
describe('finance desk glossary chips', () => {
  test('renders the finance vocabulary terms with their definitions', () => {
    const markup = renderToStaticMarkup(
      createElement(FinanceDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Standing');
    expect(markup).toContain('Distressed');
    expect(markup).toContain('Haircut');
    expect(markup).toContain('Net asset value (NAV)');
    expect(markup).toContain('Performance ratio');
  });
});
