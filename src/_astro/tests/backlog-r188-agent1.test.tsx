/** Round-188: people desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PeopleDesk } from '../src/components/game/people-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r188-agent1]]
describe('people desk glossary chips', () => {
  test('renders crew-day, fatigue, overtime and span terms with definitions', () => {
    const markup = renderToStaticMarkup(
      createElement(PeopleDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Crew day');
    expect(markup).toContain('Fatigue');
    expect(markup).toContain('Overtime');
    expect(markup).toContain('Span of control');
  });
});
