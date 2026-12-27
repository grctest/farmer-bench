/** Round-58b agent-2 sweep: kept-vs-rolled-back receipt chip. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ToolReceipt } from '../src/components/common/game-ui.tsx';

describe('tool receipt kept chip', () => {
  test('renders the kept stamp for a successful, retained call', () => {
    const markup = renderToStaticMarkup(
      createElement(ToolReceipt, {
        calls: [
          {
            name: 'plant_field',
            fate: 'ok',
            kept: true,
          },
        ],
      }),
    );
    expect(markup).toContain('kept');
  });
});
