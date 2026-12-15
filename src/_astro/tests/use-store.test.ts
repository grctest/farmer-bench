import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { atom } from 'nanostores';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { useStore } from '../src/hooks/use-store.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#use-store]]
/**
 * Regression for the AI cockpit crash: fetcher stores notify their listener
 * and refetch when subscribed, so a subscribe function that changes identity
 * every render made React resubscribe forever until it threw the minified
 * maximum-update-depth error (#185).
 */
describe('useStore subscription stability', () => {
  test('a store that notifies on subscribe does not loop', async () => {
    const store = atom('initial');
    const listen = store.listen.bind(store);
    let subscriptions = 0;
    store.listen = (listener) => {
      subscriptions += 1;
      const unsubscribe = listen(listener);
      // Mirror @nanostores/query: notify now, then replace the snapshot.
      listener(store.get(), store.get());
      store.set(`value-${subscriptions}`);
      return unsubscribe;
    };
    function Probe() {
      return createElement('span', null, useStore(store));
    }
    const window = new Window({ url: 'http://localhost/ai' });
    const globals = globalThis as Record<string, unknown>;
    const saved = {
      window: globals['window'],
      document: globals['document'],
      navigator: globals['navigator'],
      HTMLElement: globals['HTMLElement'],
      actEnvironment: globals['IS_REACT_ACT_ENVIRONMENT'],
    };
    globals['window'] = window;
    globals['document'] = window.document;
    globals['navigator'] = window.navigator;
    globals['HTMLElement'] = window.HTMLElement;
    // Other suites may leave the act environment on without a matching act();
    // this test renders for real, so keep React's plain scheduling path.
    globals['IS_REACT_ACT_ENVIRONMENT'] = false;
    try {
      const container = window.document.createElement('div');
      window.document.body.appendChild(container);
      const root = createRoot(
        container as unknown as Parameters<typeof createRoot>[0],
      );
      root.render(createElement(Probe));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(container.textContent).toContain('value-');
      root.unmount();
      // One subscription on mount; a regression resubscribes every render.
      expect(subscriptions).toBeLessThanOrEqual(4);
    } finally {
      Object.assign(globals, saved);
      if (saved.actEnvironment === undefined) {
        delete globals['IS_REACT_ACT_ENVIRONMENT'];
      }
    }
  });
});
