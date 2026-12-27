/** Round-192: water desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WaterDesk } from '../src/components/game/water-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r192-agent1]]
describe('water desk glossary chips', () => {
  test('renders flood-window, sandbagging, ditch, pump, setback and leaching terms', () => {
    const markup = renderToStaticMarkup(
      createElement(WaterDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Flood window');
    expect(markup).toContain('Sandbagging');
    expect(markup).toContain('Ditch');
    expect(markup).toContain('Pump');
    expect(markup).toContain('Setback');
    expect(markup).toContain('Leaching');
  });
});
