/** Round-260: field desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FieldDesk } from '../src/components/game/field-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r260-agent1]]
describe('field desk glossary chips', () => {
  test('renders trafficable, stand, emergence and GDD terms', () => {
    const markup = renderToStaticMarkup(
      createElement(FieldDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Trafficable');
    expect(markup).toContain('Stand');
    expect(markup).toContain('Emergence');
    expect(markup).toContain('Growing degree days (GDD)');
  });
});
