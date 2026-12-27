/** Round-195: animals desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AnimalsDesk } from '../src/components/game/animals-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r195-agent1]]
describe('animals desk glossary chips', () => {
  test('renders colostrum, gestation, lactation, cull and SCC terms', () => {
    const markup = renderToStaticMarkup(
      createElement(AnimalsDesk, {
        context: {
          ...harnessContext(),
          desks: { ...harnessContext().desks, negotiation: undefined },
        },
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Colostrum');
    expect(markup).toContain('Gestation');
    expect(markup).toContain('Lactation');
    expect(markup).toContain('Cull');
    expect(markup).toContain('Somatic cell count (SCC)');
  });
});
