/** Round-376d agent-2 sweep: the water desk glossary carries its first-use terms (runoff, drainage, water stress). */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { WaterDesk } from '../src/components/game/water-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

describe('water desk glossary terms', () => {
  test('shows the water glossary chips including runoff and drainage', () => {
    const html = renderToStaticMarkup(
      createElement(WaterDesk, {
        context: harnessContext() as unknown as TurnContext,
        actions: [] as never,
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Runoff');
    expect(html).toContain('Controlled drainage');
    expect(html).toContain('Water stress');
  });
});
