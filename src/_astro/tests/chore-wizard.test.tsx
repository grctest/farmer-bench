import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChoreWizard } from '../src/components/common/chore-wizard.tsx';
import {
  Monogram,
  ReceiptSeal,
} from '../src/components/game/receipt-celebration.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#chore-wizard]]
function render(element: ReturnType<typeof createElement>): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

describe('chore wizard shell', () => {
  test('shows the guided-setup chips and the next-step note', () => {
    const window = render(
      createElement(ChoreWizard, {
        title: 'Book a contractor',
        roundsLeft: 3,
        steps: [
          { id: 'field', label: 'Field' },
          { id: 'week', label: 'Week' },
        ],
        activeStep: 0,
        stage: 'step',
        onNext: () => undefined,
        children: createElement('p', null, 'Pick a field'),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Book a contractor');
    expect(text).toContain('Guided setup');
    expect(text).toContain('Nothing is committed here');
    expect(text).toContain('2 steps');
    expect(text).toContain('Uses 1 round when you submit · 3 left');
    expect(text).toContain('Next: the full form opens');
    expect(text).toContain('Pick a field');
  });

  test('every guided wizard uses the shared shell', () => {
    const dir = join(import.meta.dir, '../src/components/game');
    const wizards = readdirSync(dir).filter((file) =>
      /wizard\.tsx$/.test(file),
    );
    expect(wizards.length).toBeGreaterThanOrEqual(14);
    for (const file of wizards) {
      const source = readFileSync(join(dir, file), 'utf8');
      expect(source, `${file} misses ChoreWizard`).toContain('ChoreWizard');
      expect(source, `${file} still uses ActionWizard`).not.toContain(
        'ActionWizard',
      );
    }
  });
});

describe('receipt celebration', () => {
  test('the seal says whether it settled', () => {
    const settled = render(createElement(ReceiptSeal, { ok: true }));
    expect(
      settled.document.querySelector('[aria-label="Settled stamp"]'),
    ).not.toBeNull();
    const held = render(createElement(ReceiptSeal, { ok: false }));
    expect(
      held.document.querySelector('[aria-label="Not settled stamp"]'),
    ).not.toBeNull();
  });

  test('the monogram keeps initials short and readable', () => {
    const window = render(createElement(Monogram, { name: 'River Elevator' }));
    expect(window.document.body.textContent).toBe('RE');
    const single = render(createElement(Monogram, { name: 'Diesel' }));
    expect(single.document.body.textContent).toBe('D');
  });
});
