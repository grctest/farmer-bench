/** Round-371b agent-2 sweep: the Compare screen offers a run picker from the runs API. */
import { afterEach, describe, expect, test } from 'bun:test';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/compare' });
window.requestAnimationFrame = (() =>
  0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() =>
  undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const originalFetch = globalThis.fetch;
globalThis.fetch = (async () =>
  new Response(
    JSON.stringify({
      data: {
        items: [
          {
            runRef: 'RUN-A',
            provider: 'ollama',
            modelKey: 'qwen',
            runId: 'r1',
            hasResultCard: true,
            hasManifest: true,
            hasArchive: false,
          },
          {
            runRef: 'RUN-B',
            provider: 'openai',
            modelKey: 'gpt',
            runId: 'r2',
            hasResultCard: true,
            hasManifest: true,
            hasArchive: false,
          },
        ],
        total: 2,
      },
    }),
    { status: 200 },
  )) as unknown as typeof fetch;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { CompareScreen } = await import(
  '../src/islands/CompareScreen.tsx'
);

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

afterEach(() => {
  mounted?.root.unmount();
  mounted?.container.remove();
  mounted = undefined;
  globalThis.fetch = originalFetch;
});

describe('compare run picker', () => {
  test('lists the published runs in the left and right pickers', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(React.createElement(CompareScreen));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    const left = container.querySelector<HTMLSelectElement>(
      'select[aria-label="Pick the left run"]',
    );
    expect(left).not.toBeNull();
    const options = Array.from(left?.options ?? []).map((option) => option.value);
    expect(options).toContain('RUN-A');
    expect(options).toContain('RUN-B');
  });
});
