/** Round-194: apiary desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiaryDesk } from '../src/components/game/apiary-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r194-agent1]]
describe('apiary desk glossary chips', () => {
  test('renders pollination, bloom and varroa terms with definitions', () => {
    const markup = renderToStaticMarkup(
      createElement(ApiaryDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Pollination factor');
    expect(markup).toContain('Bloom window');
    expect(markup).toContain('Varroa treatment window');
    expect(markup).toContain('Drift');
  });
});
