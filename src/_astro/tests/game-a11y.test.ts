import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CalendarStrip,
  MetricGauge,
  QueueBoard,
  Timeline,
} from '../src/components/common/game-ui.tsx';
import { WorkspaceTabs } from '../src/components/common/workspace-tabs.tsx';
import { JournalPanel } from '../src/components/game/journal-panel.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#game-a11y]]
function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('game accessibility', () => {
  test('metric gauge exposes a readable value text', () => {
    const window = render(
      createElement(MetricGauge, {
        label: 'Moisture',
        value: 14.5,
        max: 20,
        unit: '%',
      }),
    );
    const bar = window.document.querySelector('progress');
    expect(bar?.getAttribute('aria-label')).toBe('Moisture');
    expect(bar?.getAttribute('aria-valuetext')).toBe('14.5% of 20');
  });

  test('timeline spells out the tone for screen readers', () => {
    const window = render(
      createElement(Timeline, {
        items: [
          { id: 'a', title: 'Delivered', tone: 'success' },
          { id: 'b', title: 'Settled' },
        ],
      }),
    );
    const hidden = [...window.document.querySelectorAll('.sr-only')].map(
      (node) => node.textContent,
    );
    expect(hidden).toContain('success');
    expect(hidden).toContain('info');
  });

  test('journal panel marks the active list as a live region', () => {
    const window = render(
      createElement(JournalPanel, {
        context: undefined,
        detail: undefined,
        lastResult: undefined,
        journal: [],
        devMode: false,
      }),
    );
    const live = window.document.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live?.getAttribute('aria-label')).toBe('Journal turns');
  });

  test('queue and calendar buttons carry the shared focus style', () => {
    const queue = render(
      createElement(QueueBoard, {
        items: [{ id: 't1', title: 'Haul lot 1', status: 'booked' }],
        onSelect: () => undefined,
      }),
    );
    const queueButtons = [...queue.document.querySelectorAll('button')];
    expect(queueButtons.length).toBe(1);
    expect(
      queueButtons.every((button) => button.classList.contains('fb-focus')),
    ).toBe(true);

    const calendar = render(
      createElement(CalendarStrip, {
        days: [
          { day: 3, label: 'Mon' },
          { day: 4, label: 'Tue' },
        ],
        selectedDay: 3,
        onSelect: () => undefined,
      }),
    );
    const calendarButtons = [...calendar.document.querySelectorAll('button')];
    expect(calendarButtons.length).toBe(2);
    expect(
      calendarButtons.every((button) => button.classList.contains('fb-focus')),
    ).toBe(true);
  });
});

describe('workspace tabs', () => {
  test('expose one labelled tablist with a roving tabindex', () => {
    const window = render(
      createElement(WorkspaceTabs, {
        label: 'Crop protection views',
        tabs: [
          { id: 'decide', label: 'Decide' },
          { id: 'compare', label: 'Compare', badge: '2' },
        ],
        active: 'compare',
        onSelect: () => undefined,
      }),
    );
    const list = window.document.querySelector('[role="tablist"]');
    expect(list?.getAttribute('aria-label')).toBe('Crop protection views');
    const tabs = [...window.document.querySelectorAll('[role="tab"]')];
    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
    ]);
    expect(tabs.map((tab) => tab.getAttribute('tabindex'))).toEqual([
      '-1',
      '0',
    ]);
    expect(tabs[1]?.textContent).toContain('2');
  });
});
