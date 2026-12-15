import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SeasonJourney } from '../src/components/game/season-journey.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#season-journey]]
function markup(season: 'spring' | 'summer' | 'fall' | 'winter'): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(SeasonJourney, {
      calendar: {
        yearIndex: 2,
        day: 120,
        phase: 'afternoon',
        season,
        month: 5,
        dayOfMonth: 12,
        weekday: 'monday',
      },
    }),
  );
  return window.document.body.innerHTML;
}

describe('SeasonJourney', () => {
  test('marks the current season and shows the date and phase', () => {
    const html = markup('fall');
    expect(html).toContain('aria-current="step"');
    expect(html).toContain('>fall<');
    expect(html).toContain('Y3 · month 5 · day 12 · Afternoon');
  });

  test('labels the group for screen readers', () => {
    const html = markup('spring');
    expect(html).toContain(
      'aria-label="Season journey: spring, month 5, day 12, afternoon"',
    );
  });
});
