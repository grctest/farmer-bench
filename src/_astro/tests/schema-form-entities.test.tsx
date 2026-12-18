import { afterEach, describe, expect, test } from 'bun:test';
import type { JsonObject } from 'type-fest';
import type { EntityOption } from '../src/components/forms/schema-form.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#schema-form]]
// Entity id fields render a picker when the turn context already lists the
// records, and a clearly hinted manual input when it does not.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { getByLabelText, queryByText } = await import('@testing-library/dom');
const { SchemaForm } = await import('../src/components/forms/schema-form.tsx');

const act = React.act;

const schema: JsonObject = {
  type: 'object',
  properties: {
    collateral_id: { type: 'string' },
    zone_id: { type: 'string' },
  },
};

function Harness({
  entityOptions,
}: {
  entityOptions?: Record<string, readonly EntityOption[]>;
}) {
  const [value, setValue] = React.useState<Record<string, unknown>>({});
  return React.createElement(SchemaForm, {
    schema,
    value,
    onChange: setValue,
    ...(entityOptions === undefined ? {} : { entityOptions }),
  });
}

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
}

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

describe('entity id fields', () => {
  test('fall back to a hinted manual input when no records exist', async () => {
    await render(React.createElement(Harness));
    expect(getByLabelText(document.body, 'collateral_id').tagName).toBe(
      'INPUT',
    );
    expect(
      queryByText(
        document.body,
        'No collateral records exist yet; this id must be entered manually.',
      ),
    ).not.toBeNull();
    expect(getByLabelText(document.body, 'zone_id').tagName).toBe('INPUT');
    expect(
      queryByText(
        document.body,
        'No zone records exist yet; this id must be entered manually.',
      ),
    ).not.toBeNull();
  });

  test('render a picker for the entities the turn context lists', async () => {
    await render(
      React.createElement(Harness, {
        entityOptions: {
          collateral_id: [
            { value: 'LOT-1', label: 'Grain lot (LOT-1)' },
            { value: 'LOT-2', label: 'Grain lot (LOT-2)' },
          ],
        },
      }),
    );
    const picker = getByLabelText(document.body, 'collateral_id');
    expect(picker.tagName).toBe('SELECT');
    const labels = [...picker.querySelectorAll('option')].map(
      (option) => option.textContent,
    );
    expect(labels).toContain('Grain lot (LOT-1)');
    expect(labels).toContain('Grain lot (LOT-2)');
    expect(
      queryByText(
        document.body,
        'No collateral records exist yet; this id must be entered manually.',
      ),
    ).toBeNull();
    expect(getByLabelText(document.body, 'zone_id').tagName).toBe('INPUT');
  });
});
