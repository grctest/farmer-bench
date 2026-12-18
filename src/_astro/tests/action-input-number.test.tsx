import { afterEach, describe, expect, test } from 'bun:test';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-dialog-interaction]]
// A typed number the engine cannot represent must survive blur untouched:
// no silent rounding, no silent clamping. The inline error stays visible so
// the dialog's Review button stays blocked.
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
const { fireEvent, getByLabelText, queryByText } = await import(
  '@testing-library/dom'
);
const { GameInputControl } = await import(
  '../src/components/game/action-inputs.tsx'
);
const { inputValueError } = await import('../src/game/action-catalog.ts');

const act = React.act;

type GameInput = import('../src/game/types.ts').GameInput;

let captured: unknown;

function Harness({ input }: { input: GameInput }) {
  const [value, setValue] = React.useState<unknown>(undefined);
  captured = value;
  return React.createElement(GameInputControl, {
    input,
    value,
    error: inputValueError(input, value),
    onChange: setValue,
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

async function typeInto(label: string, value: string): Promise<HTMLElement> {
  const input = getByLabelText(document.body, label) as HTMLElement;
  await act(async () => {
    fireEvent.input(input, { target: { value } });
  });
  return input;
}

async function blur(input: HTMLElement): Promise<void> {
  await act(async () => {
    fireEvent.focusOut(input);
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
  captured = undefined;
});

describe('number inputs keep unrepresentable values', () => {
  test('an out-of-range value is not clamped on blur and keeps its error', async () => {
    const input: GameInput = {
      key: 'deliveryDay',
      label: 'Deliver on day',
      kind: 'number',
      min: 1,
      max: 365,
      step: 1,
      integer: true,
    };
    await render(React.createElement(Harness, { input }));
    const field = await typeInto('Deliver on day', '500');
    expect(queryByText(document.body, 'Must be at most 365.')).not.toBeNull();
    await blur(field);
    expect(captured).toBe(500);
    expect((field as HTMLInputElement).value).toBe('500');
    expect(queryByText(document.body, 'Must be at most 365.')).not.toBeNull();
  });

  test('a fractional value for a whole-number field is not rounded on blur', async () => {
    const input: GameInput = {
      key: 'quantity',
      label: 'Quantity',
      kind: 'number',
      min: 1,
      integer: true,
    };
    await render(React.createElement(Harness, { input }));
    const field = await typeInto('Quantity', '2.5');
    await blur(field);
    expect(captured).toBe(2.5);
    expect((field as HTMLInputElement).value).toBe('2.5');
    expect(queryByText(document.body, 'Enter a whole number.')).not.toBeNull();
  });

  test('a non-finite value is not clamped on blur and keeps its error', async () => {
    const input: GameInput = {
      key: 'quantity',
      label: 'Quantity',
      kind: 'number',
      min: 1,
      max: 10,
      integer: true,
    };
    await render(React.createElement(Harness, { input }));
    const field = await typeInto('Quantity', '1e999');
    await blur(field);
    expect(captured).toBe(Number.POSITIVE_INFINITY);
    expect(queryByText(document.body, 'Enter a number.')).not.toBeNull();
  });

  test('a clean value still canonicalises on blur', async () => {
    const input: GameInput = {
      key: 'quantity',
      label: 'Quantity',
      kind: 'number',
      min: 1,
      max: 10,
      integer: true,
    };
    await render(React.createElement(Harness, { input }));
    const field = await typeInto('Quantity', '5');
    await blur(field);
    expect(captured).toBe(5);
    expect((field as HTMLInputElement).value).toBe('5');
    expect(queryByText(document.body, 'Enter a number.')).toBeNull();
  });
});
