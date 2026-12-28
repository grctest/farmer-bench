/** Round-366c agent-2 sweep: the Field desk names the planting receipt as an honest unavailable state. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FieldDesk } from '../src/components/game/field-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('planting receipt unavailable state', () => {
  test('says the planting receipt and log are not published', () => {
    const html = renderToStaticMarkup(
      createElement(FieldDesk, {
        context: harnessContext() as unknown as TurnContext,
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Planting receipt and planting log: not published');
    expect(html).toContain('reads the planted crop and stage');
  });
});
