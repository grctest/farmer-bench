import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import type {
  ContractTermsView,
  CounterpartyStandingView,
  SaleableLotView,
} from '../src/game/desk-views.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-market]]
// happy-dom has no layout, so every virtualized list passes an explicit
// defaultHeight and the animation-frame loop is stubbed like virtual-lists.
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
const { fireEvent, getAllByRole, getByRole } = await import(
  '@testing-library/dom'
);
const { MarketDesk } = await import('../src/components/game/market-desk.tsx');
const { ContractBook } = await import(
  '../src/components/game/contract-book.tsx'
);
const { BuyerBoard, SaleableLots } = await import(
  '../src/components/game/market-depth.tsx'
);
const { DestinationBoard } = await import(
  '../src/components/game/destination-board.tsx'
);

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

function listItems(): Element[] {
  return [...document.querySelectorAll('[role="listitem"]')];
}

function marketContext(count: number): TurnContext {
  return {
    session: { day: 10, yearIndex: 0 },
    products: [],
    marketPrices: Array.from({ length: count }, (_, index) => ({
      productId: `P-${String(index).padStart(3, '0')}`,
      priceCents: 100 + index,
      day: 10,
    })),
    inventory: [],
    records: [],
    desks: {
      market: { events: [], recentCloses: [], futuresCurve: [] },
      sales: { buyerStanding: { counterparties: [], feeBands: [] } },
    },
  } as unknown as TurnContext;
}

function contractBook(count: number): ContractTermsView {
  return {
    feeBands: [],
    settlementReceiptsCents: 0,
    defaultMarkers: [],
    blacklistedBuyers: [],
    appealEvidenceReady: false,
    contracts: Array.from({ length: count }, (_, index) => ({
      id: `C-${String(index).padStart(3, '0')}`,
      variant: 'hta',
      cropId: 'corn',
      buyer: 'B-1',
      quantity: 1000,
      unit: 'bu',
      priceCentsPerUnit: 480,
      deliveredQuantity: 0,
      remainingQuantity: 1000,
      shortfallQuantity: 0,
      status: 'open',
      deliveryYearIndex: 0,
      deliveryDay: 120,
      receivableCents: 0,
      settlementCents: null,
      enablingTool: 'get_contract_terms',
    })),
    receivables: Array.from({ length: count }, (_, index) => ({
      contractId: `C-${String(index).padStart(3, '0')}`,
      buyer: 'B-1',
      dueYearIndex: 0,
      dueDay: 140,
      amountCents: 25_000,
      status: 'open',
    })),
    negotiations: Array.from({ length: count }, (_, index) => ({
      id: `N-${String(index).padStart(3, '0')}`,
      counterpartyId: 'B-1',
      counterpartyKind: 'buyer',
      subjectKind: 'output',
      status: 'open',
      openedYearIndex: 0,
      openedDay: 30,
      maxRounds: 4,
      offers: [],
      agreedPriceCents: null,
      enablingTool: 'get_negotiation_status',
    })),
    unpublished: [],
  } as unknown as ContractTermsView;
}

function buyers(count: number): CounterpartyStandingView[] {
  return Array.from({ length: count }, (_, index) => ({
    counterpartyId: `B-${String(index).padStart(3, '0')}`,
    score: 72,
    band: 'trusted',
    priceMultiplier: 1.03,
  }));
}

function lots(count: number): SaleableLotView[] {
  return Array.from({ length: count }, (_, index) => ({
    lotId: `LOT-${String(index).padStart(3, '0')}`,
    cropId: 'corn',
    quantity: 120,
    unit: 'bu',
    grade: 'No. 2',
    basePriceCentsPerUnit: 450,
    netQuoteCentsPerUnit: 438,
    buyerStandingMultiplier: 1,
    moisturePct: 15.5,
    testWeightLbPerBu: 56,
    wetHoldingHours: 0,
    wetHoldingLimitHours: 24,
    inspectionRecommended: false,
    phiViolated: false,
    sampleGradeSuspected: false,
    enablingTool: 'sell_spot',
  }));
}

function destinationContext(count: number): TurnContext {
  return {
    session: { day: 10, yearIndex: 0 },
    crops: [],
    records: [],
    inventory: [],
    desks: {
      sales: {
        elevator: {
          slots: Array.from({ length: count }, (_, index) => ({
            slotId: `SLOT-${String(index).padStart(3, '0')}`,
            elevatorId: 'EL-1',
            day: index + 1,
            capacityUnits: 1000,
            bookedUnits: 100,
            availableUnits: 900,
          })),
          capacityUnits: 12_000,
          bookedUnits: 1_200,
          queueDays: 2,
          handlingCentsPerBu: 3,
          freightCentsPerKm: 10,
          queueCostCentsPerHour: 100,
        },
      },
    },
  } as unknown as TurnContext;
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

describe('virtualized market surfaces', () => {
  test('market desk windows commodity prices and keeps the first rows', async () => {
    await render(
      <MarketDesk
        context={marketContext(200)}
        detail={undefined}
        actions={[]}
        onOpenAction={() => undefined}
      />,
    );
    const rows = listItems();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(400);
    expect(document.body.textContent).toContain('P 000');
    expect(document.body.textContent).not.toContain('P 199');
  });

  test('market desk windows a long inventory table', async () => {
    const context = {
      ...marketContext(0),
      inventory: Array.from({ length: 120 }, (_, index) => ({
        productId: `INV-${String(index).padStart(3, '0')}`,
        quantity: 10,
        unit: 'bu',
        valueCents: 1000,
      })),
    } as unknown as TurnContext;
    await render(
      <MarketDesk
        context={context}
        detail={undefined}
        actions={[]}
        onOpenAction={() => undefined}
      />,
    );
    const rows = listItems();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    const inventoryText = rows
      .map((row) => row.textContent ?? '')
      .join(' ');
    expect(inventoryText).toContain('INV 000');
    expect(inventoryText).not.toContain('INV 119');
  });

  test('market records filter, select and stay windowed', async () => {
    const context = {
      ...marketContext(0),
      records: Array.from({ length: 120 }, (_, index) => ({
        kind: 'contract',
        id: `REC-${String(index).padStart(3, '0')}`,
        label: `Contract ${index}`,
        fields: { status: 'open' },
      })),
    } as unknown as TurnContext;
    await render(
      <MarketDesk
        context={context}
        detail={undefined}
        actions={[]}
        onOpenAction={() => undefined}
      />,
    );
    expect(listItems().length).toBeLessThan(120);
    const search = getByRole(document.body, 'textbox', {
      name: 'Search market records',
    });
    await interact(() =>
      fireEvent.input(search, { target: { value: 'REC-042' } }),
    );
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: /REC-042/ })),
    );
    expect(document.body.textContent).toContain('Record details');
    expect(document.body.textContent).toContain('Contract 42');
  });

  test('focusing a price row control scrolls its virtualized list', async () => {
    const context = {
      ...marketContext(120),
      inventory: Array.from({ length: 120 }, (_, index) => ({
        productId: `P-${String(index).padStart(3, '0')}`,
        quantity: 10,
        unit: 'bu',
        valueCents: 1000,
      })),
    } as unknown as TurnContext;
    const actions = [
      {
        id: 'sell-action',
        verb: 'market',
        label: 'Sell product',
        description: 'Sell a product.',
        toolName: 'sell_product',
        available: true,
        propertyKeys: ['product_id'],
        suggestedValues: {},
        targets: [],
        inputs: [],
      },
    ] as unknown as GameActionView[];
    await render(
      <MarketDesk
        context={context}
        detail={undefined}
        actions={actions}
        onOpenAction={() => undefined}
      />,
    );
    const sellButtons = [...document.querySelectorAll('button')].filter(
      (button) => button.getAttribute('aria-label')?.startsWith('Sell P '),
    );
    expect(sellButtons.length).toBeGreaterThan(0);
    const last = sellButtons[sellButtons.length - 1];
    const list = last?.closest('[role="list"]') as HTMLElement;
    await interact(() => last?.focus());
    expect(list.scrollTop).toBeGreaterThan(0);
  });

  test('contract book windows contract rows and keeps the terms action', async () => {
    const opened: string[] = [];
    await render(
      <ContractBook
        book={contractBook(200)}
        onOpenTool={(tool) => opened.push(tool)}
      />,
    );
    expect(listItems().length).toBeGreaterThan(0);
    expect(listItems().length).toBeLessThan(200);
    expect(document.querySelector('[title="Contract C-000"]')).not.toBeNull();
    expect(document.querySelector('[title="Contract C-199"]')).toBeNull();
    const terms = getAllByRole(document.body, 'button', {
      name: 'Contract terms',
    });
    await interact(() => fireEvent.click(terms[0] as HTMLElement));
    expect(opened).toEqual(['get_contract_terms']);
  });

  test('contract book windows the receivables table once it is long', async () => {
    await render(<ContractBook book={contractBook(200)} />);
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'tab', { name: 'Receivables' })),
    );
    expect(listItems().length).toBeGreaterThan(0);
    expect(listItems().length).toBeLessThan(200);
    expect(document.querySelector('[title="Contract C-000"]')).not.toBeNull();
    expect(document.querySelector('[title="Contract C-199"]')).toBeNull();
  });

  test('contract book windows negotiation sessions', async () => {
    await render(<ContractBook book={contractBook(120)} />);
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'tab', { name: 'Negotiation' })),
    );
    expect(listItems().length).toBeGreaterThan(0);
    expect(listItems().length).toBeLessThan(120);
    expect(document.querySelector('[title="Session N-000"]')).not.toBeNull();
    expect(document.querySelector('[title="Session N-119"]')).toBeNull();
  });

  test('buyer board windows buyer cards', async () => {
    await render(
      <BuyerBoard
        standing={{ counterparties: buyers(120), feeBands: [] }}
        elevator={undefined}
      />,
    );
    expect(listItems().length).toBeGreaterThan(0);
    expect(listItems().length).toBeLessThan(120);
    expect(document.body.textContent).toContain('Buyer 1');
    expect(document.body.textContent).not.toContain('Buyer 120');
  });

  test('buyer comparison table virtualizes once the lot has many buyers', async () => {
    const [lot] = lots(1);
    await render(
      <BuyerBoard
        standing={{ counterparties: buyers(120), feeBands: [] }}
        elevator={undefined}
        {...(lot === undefined ? {} : { lot })}
      />,
    );
    const list = document.querySelector('[aria-label="Buyer comparison"]');
    expect(list).not.toBeNull();
    const rows = [...(list?.querySelectorAll('[role="listitem"]') ?? [])];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
  });

  test('saleable lots window rows and keep the sell handler', async () => {
    const sold: string[] = [];
    await render(
      <SaleableLots lots={lots(120)} onSell={(lot) => sold.push(lot.lotId)} />,
    );
    expect(listItems().length).toBeGreaterThan(0);
    expect(listItems().length).toBeLessThan(120);
    expect(document.body.textContent).toContain('Lot 1');
    expect(document.body.textContent).not.toContain('LOT-119');
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'Sell lot LOT-000' }),
      ),
    );
    expect(sold).toEqual(['LOT-000']);
  });

  test('a pledged saleable lot shows the badge and blocks the sell action', async () => {
    const sold: string[] = [];
    const rows = lots(2).map((lot, index) =>
      index === 0 ? { ...lot, pledged: true } : lot,
    );
    await render(
      <SaleableLots lots={rows} onSell={(lot) => sold.push(lot.lotId)} />,
    );
    expect(document.body.textContent).toContain('pledged');
    const sellButton = getByRole(document.body, 'button', {
      name: 'Sell lot LOT-000',
    }) as HTMLButtonElement;
    expect(sellButton.disabled).toBe(true);
    await interact(() => fireEvent.click(sellButton));
    expect(sold).toEqual([]);
  });

  test('a pledged lot whose lien was released can still be sold', async () => {
    const sold: string[] = [];
    const rows = lots(1).map((lot) => ({
      ...lot,
      pledged: true,
      lienReleased: true,
    }));
    await render(
      <SaleableLots lots={rows} onSell={(lot) => sold.push(lot.lotId)} />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'Sell lot LOT-000' }),
      ),
    );
    expect(sold).toEqual(['LOT-000']);
  });

  test('destination board renders receiving rows through the virtual list', async () => {
    await render(
      <DestinationBoard context={destinationContext(30)} maxRows={30} />,
    );
    const list = document.querySelector('[aria-label="Receiving days"]');
    expect(list).not.toBeNull();
    const rows = listItems();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(7);
    expect(document.body.textContent).toContain('SLOT-000');
  });
});
