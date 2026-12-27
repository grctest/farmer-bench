/** Round-197: pest desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PestDesk } from '../src/components/game/pest-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r197-agent1]]
describe('pest desk glossary chips', () => {
  test('renders threshold, beneficial, PHI, REI and mode-of-action terms', () => {
    const markup = renderToStaticMarkup(
      createElement(PestDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Economic threshold');
    expect(markup).toContain('Beneficial insect');
    expect(markup).toContain('Pre-harvest interval (PHI)');
    expect(markup).toContain('Re-entry interval (REI)');
    expect(markup).toContain('Mode of action');
  });
});
