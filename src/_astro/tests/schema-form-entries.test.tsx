import { afterEach, describe, expect, test } from 'bun:test';
import type { JsonObject } from 'type-fest';

// @lat: [[unit-dashboard-web#Web dashboard tests#schema-form-entries]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getAllByLabelText } = await import('@testing-library/dom');
const { SchemaForm } = await import('../src/components/forms/schema-form.tsx');

const act = React.act;

const schema: JsonObject = {
  type: 'object',
  properties: {
    tags: {
      type: 'object',
      additionalProperties: { type: 'string' },
    },
    counts: {
      type: 'object',
      additionalProperties: { type: 'number' },
    },
    flags: {
      type: 'object',
      additionalProperties: { type: 'string' },
    },
  },
};

let captured: Record<string, unknown> = {};

function Harness() {
  const [value, setValue] = React.useState<Record<string, unknown>>({
    tags: { code: 'x' },
    counts: { n: 1 },
    flags: { on: 'true' },
  });
  captured = value;
  return React.createElement(SchemaForm, {
    schema,
    value,
    onChange: (next) => setValue(next),
  });
}

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

afterEach(async () => {
  if (mounted !== undefined) {
    const { root, container } = mounted;
    await act(async () => {
      root.unmount();
    });
    container.remove();
    mounted = undefined;
  }
  document.body.innerHTML = '';
});

describe('key/value entries', () => {
  test('keep numeric-looking strings when the entry schema is a string', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(React.createElement(Harness));
    });
    const values = getAllByLabelText(document.body, 'Entry 1 value');
    await act(async () => {
      fireEvent.input(values[0] as HTMLElement, {
        target: { value: '00123' },
      });
    });
    expect((captured['tags'] as Record<string, unknown>)['code']).toBe('00123');
    await act(async () => {
      fireEvent.input(values[1] as HTMLElement, {
        target: { value: '42' },
      });
    });
    expect((captured['counts'] as Record<string, unknown>)['n']).toBe(42);
    await act(async () => {
      fireEvent.input(values[2] as HTMLElement, {
        target: { value: 'false' },
      });
    });
    expect((captured['flags'] as Record<string, unknown>)['on']).toBe('false');
  });
});
