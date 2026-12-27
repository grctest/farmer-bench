import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { InboxEntryView } from '../src/api/types.ts';
import {
  InboxTab,
  NoticesTab,
  StandingChip,
} from '../src/components/game/journal-panel.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#journal-panel]]
function entry(overrides: Record<string, unknown> = {}): InboxEntryView {
  return {
    id: 'I-1',
    tool: 'get_advice',
    code: 'OK',
    text: 'Standing is good',
    at: '2026-01-01T00:00:00Z',
    ...overrides,
  } as unknown as InboxEntryView;
}

function renderText(value: InboxEntryView): string {
  const markup = renderToStaticMarkup(
    createElement(StandingChip, { entry: value }),
  );
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window.document.body.textContent ?? '';
}

describe('advisor standing chip', () => {
  test('shows the band and the applied weighting for advice', () => {
    const text = renderText(
      entry({ details: { standing: 'watch', appliedWeighting: 1.25 } }),
    );
    expect(text).toContain('standing watch');
    expect(text).toContain('weight ×1.25');
  });

  test('accepts a standingBand detail and renders a band alone', () => {
    expect(renderText(entry({ details: { standingBand: 'good' } }))).toContain(
      'standing good',
    );
  });

  test('renders nothing when the entry carries no standing', () => {
    expect(renderText(entry())).toBe('');
    expect(renderText(entry({ details: { costCents: 500 } }))).toBe('');
  });
});

function notice(index: number, overrides: Record<string, unknown> = {}) {
  return {
    id: `N-${String(index).padStart(3, '0')}`,
    message: `Notice ${index}`,
    day: 3,
    yearIndex: 0,
    phase: 'morning',
    ...overrides,
  };
}

describe('notices tab', () => {
  test('shows the engine total beside the visible slice', () => {
    const markup = renderToStaticMarkup(
      createElement(NoticesTab, {
        notices: [notice(1), notice(2)],
        total: 143,
        dropped: 141,
        actionable: 5,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('143');
    expect(text).toContain('showing the newest 2 of 2 matching');
    expect(text).toContain('141 dropped by the engine cap');
    expect(text).toContain('5 carry an action');
  });

  test('discloses the ten-row cap instead of undercounting', () => {
    const markup = renderToStaticMarkup(
      createElement(NoticesTab, {
        notices: Array.from({ length: 12 }, (_, index) => notice(index)),
        total: 12,
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Showing the newest 10 of 12 matching notices');
    expect((text.match(/Copy id/g) ?? []).length).toBe(10);
  });

  test('renders an enabling tool as a button when a handler exists', () => {
    const markup = renderToStaticMarkup(
      createElement(NoticesTab, {
        notices: [notice(1, { enablingTool: 'get_field_status' })],
        total: 1,
        onOpenTool: () => {},
      }),
    );
    expect(markup).toContain('<button');
    expect(markup).toContain('Check field status');
  });

  test('translates the notice code beside its message', () => {
    const markup = renderToStaticMarkup(
      createElement(NoticesTab, {
        notices: [notice(1, { code: 'LIGHTNING_WINDOW' })],
        total: 1,
      }),
    );
    expect(markup).toContain('LIGHTNING_WINDOW');
    expect(markup).not.toContain('>LIGHTNING_WINDOW<');
  });
});

describe('inbox receipt links', () => {
  const journalEntry = {
    id: 'J-1',
    at: '2026-01-01T00:00:00Z',
    day: 4,
    phase: 'morning',
    title: 'Sell',
    code: 'OK',
    lines: [],
    category: 'money',
    witness: [{ ok: true, stateHash: 'hash-1' }],
  } as unknown as import('../src/game/language.ts').JournalEntry;

  test('links the receipt to its journal row and typed entity refs', () => {
    const markup = renderToStaticMarkup(
      createElement(InboxTab, {
        entries: [
          entry({
            tool: 'sell_spot',
            stateHash: 'hash-1',
            navCents: 12_500,
            entityRefs: [{ kind: 'lot', id: 'LOT-1' }],
          }),
        ],
        devMode: false,
        records: [],
        journal: [journalEntry],
        onOpenRecord: () => {},
        onOpenJournalRow: () => {},
      }),
    );
    const window = new Window();
    window.document.body.innerHTML = markup;
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('state');
    expect(text).toContain('Journal · Day 4');
    expect(text).toContain('lot: LOT-1');
    expect(text).toContain('NAV $125.00');
  });

  test('shows no journal link when the state hash has no row', () => {
    const markup = renderToStaticMarkup(
      createElement(InboxTab, {
        entries: [entry({ stateHash: 'hash-other' })],
        devMode: false,
        records: [],
        journal: [journalEntry],
      }),
    );
    expect(markup).not.toContain('Journal · Day');
  });
});
