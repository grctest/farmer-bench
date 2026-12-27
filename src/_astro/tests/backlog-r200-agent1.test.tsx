/** Round-200: info desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InfoDesk } from '../src/components/game/info-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r200-agent1]]
describe('info desk glossary chips', () => {
  test('renders rumour, reliability, knowledge-flag, town-event and advisory terms', () => {
    const markup = renderToStaticMarkup(
      createElement(InfoDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Rumour');
    expect(markup).toContain('Reliability band');
    expect(markup).toContain('Knowledge flag');
    expect(markup).toContain('Town event');
    expect(markup).toContain('Advisory');
  });
});
