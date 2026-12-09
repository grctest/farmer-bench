import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FarmBoard } from '../src/components/game/farm-board.tsx';

describe('farm board', () => {
  test('renders acre-sized fields, herds, buildings, and selection', () => {
    const markup = renderToStaticMarkup(
      createElement(FarmBoard, {
        fields: [
          { id: 'F-001', label: 'F-001', crop: 'corn', acres: 40 },
          { id: 'F-002', label: 'F-002', acres: 10 },
        ],
        herds: [{ id: 'H-001', label: 'H-001', species: 'layer', head: 60 }],
        buildings: [{ id: 'B-001', label: 'Barn', capacity: 100 }],
        selection: { kind: 'field', id: 'F-001' },
        onSelect: () => undefined,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    expect(window.document.querySelector('svg')).not.toBeNull();
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('F-001');
    expect(text).toContain('corn');
    expect(text).toContain('layer');
    expect(text).toContain('Barn');
    expect(window.document.querySelectorAll('g[role="button"]').length).toBe(2);
  });
});
