import { afterEach, describe, expect, test } from 'bun:test';
import type { EntityRecordView, TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-office-animals]]
// Same happy-dom harness as virtual-lists.test.tsx: no layout, so the
// components pass defaultHeight values and the animation-frame loop is a
// no-op stub.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
window.requestAnimationFrame = (() =>
  0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() =>
  undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByLabelText, getByRole, queryByText } = await import(
  '@testing-library/dom'
);
const { OfficeDialog } = await import(
  '../src/components/game/office-dialog.tsx'
);
const { AnimalsDesk } = await import('../src/components/game/animals-desk.tsx');

const act = React.act;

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

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

function recordFixtures(count: number): EntityRecordView[] {
  return Array.from({ length: count }, (_, index) => ({
    kind: index % 2 === 0 ? 'field' : 'herd',
    id: `rec-${String(index).padStart(3, '0')}`,
    label: `Record ${index}`,
    fields: { note: `field-note-${index}` },
  }));
}

function linkedFixtures(count: number): EntityRecordView[] {
  return Array.from({ length: count }, (_, index) => ({
    kind: 'health_check',
    id: `hist-${String(index).padStart(3, '0')}`,
    label: `History ${index}`,
    fields: { herdId: 'H-1', note: `history-note-${index}` },
  }));
}

function baseContext(): Record<string, unknown> {
  return {
    session: { day: 3, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [],
    housings: [],
    records: [],
    alerts: [],
    deadlines: [],
    marketPrices: [],
    inventory: [],
    workers: [],
    parlourCrew: [],
    finance: {
      cashCents: 100_000,
      debtCents: 0,
      navCents: 100_000,
      operatingLineCents: 50_000,
    },
    roundBudget: { left: 4 },
    desks: {},
  };
}

function officeContext(records: readonly EntityRecordView[]): TurnContext {
  return {
    ...baseContext(),
    records,
  } as unknown as TurnContext;
}

function animalsContext(
  records: readonly EntityRecordView[],
  herdCount = 1,
): TurnContext {
  return {
    ...baseContext(),
    records,
    herds: Array.from({ length: herdCount }, (_, index) => ({
      id: `H-${index + 1}`,
      species: 'beef_cow_calf',
      head: 10,
      healthPct: 90,
      housingId: 'HOUSE-1',
    })),
    housings: [{ housingId: 'HOUSE-1', name: 'Barn', capacityHead: 500 }],
  } as unknown as TurnContext;
}

const noop = (): void => undefined;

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

describe('virtualized office and animal record browsers', () => {
  test('office records tab renders only a window of a long record list', async () => {
    await render(
      <OfficeDialog
        open
        context={officeContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
        onOpenToolIndex={noop}
        onClose={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'All records' }),
      ),
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(400);
    expect(document.body.textContent).toContain('rec-000');
    expect(document.body.textContent).not.toContain('rec-399');
  });

  test('office record search narrows rows and shows the empty state', async () => {
    await render(
      <OfficeDialog
        open
        context={officeContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
        onOpenToolIndex={noop}
        onClose={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'All records' }),
      ),
    );
    const search = getByLabelText(document.body, 'Search records');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'rec-042' } }),
    );
    const narrowed = document.querySelectorAll('[role="listitem"]');
    expect(narrowed.length).toBe(2);
    expect(narrowed[1]?.textContent).toContain('rec-042');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'no-such-record' } }),
    );
    expect(
      queryByText(document.body, 'No records in this section yet.'),
    ).not.toBeNull();
  });

  test('office desk tab still filters records by kind', async () => {
    await render(
      <OfficeDialog
        open
        context={officeContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
        onOpenToolIndex={noop}
        onClose={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Fields' })),
    );
    expect(document.body.textContent).toContain('Field (200)');
    expect(document.querySelectorAll('[role="listitem"]').length).toBeLessThan(
      200,
    );
  });

  test('choosing an office record still shows its detail page', async () => {
    await render(
      <OfficeDialog
        open
        context={officeContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
        onOpenToolIndex={noop}
        onClose={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'All records' }),
      ),
    );
    expect(document.body.textContent).not.toContain('field-note-42');
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: /rec-042/ })),
    );
    expect(document.body.textContent).toContain('field-note-42');
  });

  test('focusing an office record row keeps it visible', async () => {
    await render(
      <OfficeDialog
        open
        context={officeContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
        onOpenToolIndex={noop}
        onClose={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'All records' }),
      ),
    );
    const list = document.querySelector('[role="list"]') as HTMLElement;
    expect(list).not.toBeNull();
    const rowButtons = [
      ...document.querySelectorAll<HTMLButtonElement>(
        '[role="listitem"] button',
      ),
    ];
    expect(rowButtons.length).toBeGreaterThan(0);
    await interact(() => rowButtons[rowButtons.length - 1]?.focus());
    expect(list.scrollTop).toBeGreaterThan(0);
  });

  test('animals desk windows its livestock record browser', async () => {
    await render(
      <AnimalsDesk
        context={animalsContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
      />,
    );
    const list = document.querySelector('[aria-label="Livestock records"]');
    expect(list).not.toBeNull();
    const rows = list?.querySelectorAll('[role="listitem"]') ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(400);
  });

  test('animals desk search still narrows the record browser', async () => {
    await render(
      <AnimalsDesk
        context={animalsContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
      />,
    );
    const search = getByLabelText(document.body, 'Search livestock records');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'rec-041' } }),
    );
    const list = document.querySelector('[aria-label="Livestock records"]');
    const rows = list?.querySelectorAll('[role="listitem"]') ?? [];
    expect(rows.length).toBe(2);
    expect(rows[1]?.textContent).toContain('Record 41');
    expect(rows[1]?.querySelector('[title="rec-041"]')).not.toBeNull();
  });

  test('choosing a livestock record still fills the record page', async () => {
    await render(
      <AnimalsDesk
        context={animalsContext(recordFixtures(400))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
      />,
    );
    expect(document.querySelector('[aria-label^="Copy id"]')).toBeNull();
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Record 1' })),
    );
    const text = document.body.textContent ?? '';
    expect(text).toContain('field-note-1');
    expect(
      document.querySelector('[aria-label="Copy record id"]'),
    ).not.toBeNull();
  });

  test('herd board windows a long herd list', async () => {
    await render(
      <AnimalsDesk
        context={animalsContext([], 120)}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
      />,
    );
    const list = document.querySelector('[aria-label="Herd board"]');
    expect(list).not.toBeNull();
    const rows = list?.querySelectorAll('[role="listitem"]') ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
  });

  test('herd history virtualizes a long linked-record list', async () => {
    await render(
      <AnimalsDesk
        context={animalsContext(linkedFixtures(80))}
        detail={undefined}
        actions={[]}
        onOpenAction={noop}
      />,
    );
    await interact(() =>
      fireEvent.click(getByLabelText(document.body, 'Open herd page for H-1')),
    );
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'tab', { name: 'History' })),
    );
    const section = document.querySelector('[aria-label="Linked records"]');
    expect(section).not.toBeNull();
    const rows = section?.querySelectorAll('[role="listitem"]') ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(80);
    expect(section?.textContent).toContain('History 0');
    expect(section?.querySelector('[title="hist-000"]')).not.toBeNull();
    expect(section?.textContent).not.toContain('History 79');
  });
});
