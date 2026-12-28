/** Round-350: apiary empty state teaches that bees are established at the apiary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiaryDesk } from '../src/components/game/apiary-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r350-agent1]]
describe('apiary empty state copy', () => {
  test('teaches that bees are established at the apiary', () => {
    const base = harnessContext();
    const markup = renderToStaticMarkup(
      createElement(ApiaryDesk, {
        context: { ...base, apiaries: [] },
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      } as never),
    );
    expect(markup).toContain('No hives yet.');
    expect(markup).toContain('Bees are established at the apiary');
  });
});
