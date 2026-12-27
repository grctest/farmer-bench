/** Round-251: storage desk surfaces glossary chips for its printed vocabulary. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StorageDesk } from '../src/components/game/storage-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r251-agent1]]
describe('storage desk glossary chips', () => {
  test('renders holding-window, wet-holding, moisture-gate and cleanout terms', () => {
    const markup = renderToStaticMarkup(
      createElement(StorageDesk, {
        context: harnessContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Glossary');
    expect(markup).toContain('Holding window');
    expect(markup).toContain('Wet holding');
    expect(markup).toContain('Moisture gate');
    expect(markup).toContain('Cleanout');
    expect(markup).toContain('Storability');
  });
});
