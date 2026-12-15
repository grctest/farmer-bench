import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorkWindowStrip } from '../src/components/game/work-window-strip.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#work-window-strip]]
function render(element: ReturnType<typeof createElement>): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('work window strip', () => {
  test('draws both ends of a wrap window with a today marker', () => {
    const window = render(
      createElement(WorkWindowStrip, {
        id: 'B-1:pruneWindow',
        kind: 'prune',
        label: 'Prune · North block',
        startDay: 350,
        endDay: 70,
        currentDay: 355,
      }),
    );
    const body = window.document.body;
    expect(body.querySelectorAll('[data-band]')).toHaveLength(2);
    expect(body.querySelector('[data-today]')).not.toBeNull();
    expect(body.textContent).toContain('open day 350 through day 70');
    expect(body.textContent).toContain('closes in 80 day(s)');
    expect(body.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain(
      'Prune · North block',
    );
  });

  test('names the next open day when the window is closed', () => {
    const window = render(
      createElement(WorkWindowStrip, {
        id: 'B-1:thinDueDay',
        kind: 'thin',
        label: 'Thin · North block',
        startDay: 100,
        endDay: 160,
        currentDay: 90,
      }),
    );
    expect(window.document.body.querySelectorAll('[data-band]')).toHaveLength(1);
    expect(window.document.body.textContent).toContain('opens in 10 day(s)');
  });
});
