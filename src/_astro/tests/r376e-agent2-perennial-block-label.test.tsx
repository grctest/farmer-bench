/** Round-376e agent-2 sweep: the perennial desk shows block names, ids stay in the title. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { PerennialDesk } from '../src/components/game/perennial-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('perennial block labels', () => {
  test('puts the block name in the list text and its id in the title', () => {
    const base = harnessContext();
    const context = {
      ...base,
      records: [
        {
          id: 'block-017',
          kind: 'perennialBlock',
          label: 'North orchard block',
          fields: {},
        },
      ],
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(PerennialDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('North orchard block');
    expect(html).toContain('title="block-017"');
  });
});
