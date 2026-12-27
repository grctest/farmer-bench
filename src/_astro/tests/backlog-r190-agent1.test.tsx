/** Round-190: crop desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CropDesk } from '../src/components/game/crop-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r190-agent1]]
describe('crop desk glossary chips', () => {
  test('renders cherry, chill, biennial, bloom-window and frost terms', () => {
    const markup = renderToStaticMarkup(
      createElement(CropDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Cherry');
    expect(markup).toContain('Chill');
    expect(markup).toContain('Biennial');
    expect(markup).toContain('Bloom window');
    expect(markup).toContain('Frost');
  });
});
