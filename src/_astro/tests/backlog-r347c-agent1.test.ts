/** Round-347c: notices tab distinguishes loading from empty. */
import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NoticesTab } from '../src/components/game/journal-panel.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r347c-agent1]]
function text(props: Record<string, unknown>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(NoticesTab, { notices: [], total: 0, ...props }),
  );
  return window.document.body.textContent ?? '';
}

describe('notices tab loading state', () => {
  test('shows a loading line while context is undefined', () => {
    expect(text({ loading: true })).toContain('Loading notices...');
  });

  test('shows the empty line when loaded', () => {
    const rendered = text({});
    expect(rendered).toContain('No notices yet.');
  });
});
