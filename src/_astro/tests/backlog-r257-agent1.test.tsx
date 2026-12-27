/** Round-257: dairy desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DairyDesk } from '../src/components/game/dairy-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r257-agent1]]
describe('dairy desk glossary chips', () => {
  test('renders lactation, colostrum, SCC and gestation terms', () => {
    const markup = renderToStaticMarkup(
      createElement(DairyDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Lactation');
    expect(markup).toContain('Colostrum');
    expect(markup).toContain('Somatic cell count (SCC)');
    expect(markup).toContain('Gestation');
  });
});
