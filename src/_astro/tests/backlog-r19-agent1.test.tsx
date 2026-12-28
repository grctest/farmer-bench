/** Round-19 storage drying projection and drying desk surfaces. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import type { GameActionView } from '../src/game/types';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r19-agent1]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { fireEvent, getByRole, getByLabelText } = await import(
  '@testing-library/dom'
);
const { StorageDesk } = await import('../src/components/game/storage-desk.tsx');
const { EquipmentDesk } = await import(
  '../src/components/game/equipment-desk.tsx'
);
const { harnessContext } = await import('../src/dev/dialog-context.ts');

const act = React.act;

const dryAction = {
  id: 'manage-storage-1',
  verb: 'market',
  label: 'Dry stored grain',
  description: 'Bring a lot down to a safe moisture.',
  toolName: 'manage_storage',
  available: true,
  propertyKeys: ['action', 'lotId', 'targetMoisturePct'],
  suggestedValues: {},
  targets: [],
  inputs: [],
} as unknown as GameActionView;

const dryingLot = {
  lotId: 'L-R19-CORN',
  productId: 'corn',
  moisturePct: 22,
  quantityBu: 2000,
  safeMinPct: 13,
  safeMaxPct: 15,
  targetMoisturePct: 13,
  moisturePointsToSafePct: 7,
  rateCentsPerBu: 6,
  costCents: 12_000,
  hours: 4,
  fuelGallons: 360,
  fuelGallonsPerPoint: 0.02,
  maxBushelsPerPass: 5000,
  maxHoursPerPass: 10,
  capacityBuPerHour: 500,
  enablingTool: 'manage_storage',
};

const dryingBatches = [
  {
    position: 1,
    batchId: 'DRY-BATCH-R19',
    lotId: 'L-R19-CORN',
    status: 'drying',
    startMoisturePct: 22,
    targetMoisturePct: 15,
    hours: 3.5,
    fuelUsedL: 20,
  },
];

const dryer = {
  id: 'dryer-r19',
  capacityBuPerHour: 500,
  fuelLitresPerBu: 0.8,
  conditionPct: 90,
  airTemperatureC: 45,
  maxAirTemperatureC: 60,
  dryBeanMaxAirTemperatureC: 35,
  fuelGallonsAvailable: 100,
};

function storageContext(): TurnContext {
  const base = harnessContext();
  return {
    ...base,
    desks: {
      ...base.desks,
      storage: {
        active: true,
        structures: [],
        lots: [
          {
            lotId: 'L-R19-CORN',
            productId: 'corn',
            quantity: 2000,
            unit: 'bu',
            moisturePct: 22,
          },
        ],
        dryer,
        dryingBatches,
        drying: [dryingLot],
      },
    },
  } as unknown as TurnContext;
}

function equipmentContext(): TurnContext {
  const base = harnessContext();
  return {
    ...base,
    desks: {
      ...base.desks,
      equipment: { dryer, dryingBatches },
    },
  } as unknown as TurnContext;
}

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
  return container;
}

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

afterEach(() => {
  mounted?.root.unmount();
  mounted?.container.remove();
  mounted = undefined;
});

describe('round-19 grain drying desk', () => {
  test('renders the safe band, estimate, one-pass note and batch receipt', () => {
    const html = renderToStaticMarkup(
      React.createElement(StorageDesk, {
        context: storageContext(),
        detail: undefined,
        actions: [dryAction],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Grain drying');
    expect(html).toContain('safe band 13–15%');
    expect(html).toContain('At 13.0%: 9.0 pts removed');
    expect(html).toContain('One pass accepts at most 5000 bu');
    expect(html).toContain('DRY-BATCH-R19');
    expect(html).toContain('air ceiling 60 °C');
  });

  test('the bounded target input updates the estimate and opens dry_batch', async () => {
    const opened: Array<{ id: string; prefill?: Record<string, unknown> }> = [];
    const container = await render(
      React.createElement(StorageDesk, {
        context: storageContext(),
        detail: undefined,
        actions: [dryAction],
        onOpenAction: (id, prefill) => opened.push({ id, prefill }),
      }),
    );
    const input = getByLabelText(
      container,
      'Target moisture for L-R19-CORN',
    ) as HTMLInputElement;
    await interact(() => fireEvent.change(input, { target: { value: '15' } }));
    expect(container.textContent).toContain('At 15.0%: 7.0 pts removed');
    await interact(() =>
      fireEvent.click(
        getByRole(container, 'button', { name: /Dry batch at 15.0%/ }),
      ),
    );
    expect(opened).toEqual([
      {
        id: 'manage-storage-1',
        prefill: {
          action: 'dry_batch',
          lotId: 'L-R19-CORN',
          targetMoisturePct: 15,
        },
      },
    ]);
  });

  test('equipment desk shows the loader resale beside attachment resale', () => {
    const base = equipmentContext();
    const context = {
      ...base,
      machines: [
        {
          machineId: 'LOAD-1',
          name: 'Loader',
          resaleValueCents: 450_000,
          attachmentId: 'ATT-1',
          condition: 82,
          fuelTankL: 40,
          fuelCapacityL: 90,
          engineHours: 120,
        },
        {
          machineId: 'ATT-1',
          name: 'Bucket',
          resaleValueCents: 90_000,
          condition: 80,
          engineHours: 30,
        },
      ],
      records: [],
      workOrders: [],
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      React.createElement(EquipmentDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('resale $4,500.00');
    expect(html).toContain('Bay resale');
    expect(html).toContain('loader $4,500.00');
    expect(html).toContain('attachments $900.00');
  });

  test('equipment desk renders the air ceiling and persisted batch queue', () => {
    const html = renderToStaticMarkup(
      React.createElement(EquipmentDesk, {
        context: equipmentContext(),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('ceiling 60 °C');
    expect(html).toContain('Drying batches');
    expect(html).toContain('DRY-BATCH-R19');
    expect(html).not.toContain('Batch queue is not persisted yet');
  });

  test('equipment desk renders upkeep debt points, haircut and deferred rows', () => {    const base = equipmentContext() as unknown as {
      desks?: Record<string, unknown>;
    };
    const context = {
      ...equipmentContext(),
      desks: {
        ...base.desks,
        infrastructure: {
          upkeep: {
            itemCount: 2,
            dueCount: 1,
            deferredCount: 1,
            debtProxyCents: 12_000,
            debtPoints: 4,
            assetHaircutPct: 0.004,
            accrualCentsYtd: 350,
            accrualCapCents: 21_200,
            nextAccrualCents: 57,
            deferredItems: [
              {
                id: 'UP-1',
                kind: 'fence_repair',
                category: 'fencing',
                deferredFromDay: 10,
                debtPoints: 4,
                consequenceIfDeferred: 'Storm loss rises',
              },
            ],
            enablingTool: 'get_upkeep',
          },
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      React.createElement(EquipmentDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('4 debt points');
    expect(html).toContain('0.4%');
    expect(html).toContain('$0.57');
    expect(html).toContain('fence_repair');
    expect(html).toContain('Storm loss rises');
  });

  test('paused work orders expose a cancel action from the machine dossier', async () => {
    const opened: Array<{
      id: string;
      prefill?: Record<string, unknown>;
    }> = [];
    const context = {
      ...equipmentContext(),
      machines: [
        {
          machineId: 'M-PAUSED',
          name: 'Paused tractor',
          condition: 80,
          resaleValueCents: 1_000_000,
          fuelCapacityL: 100,
          fuelTankL: 50,
          pausedWorkOrderIds: ['WO-9'],
        },
      ],
      records: [],
      workOrders: [],
    } as unknown as TurnContext;
    const cancelAction = {
      id: 'cancel-work-order',
      toolName: 'cancel_work_order',
      label: 'Cancel a work order',
      description: 'Cancel an active work order.',
      available: true,
      propertyKeys: ['order_id'],
      suggestedValues: {},
      targets: [],
      inputs: [],
    } as unknown as GameActionView;
    const container = await render(
      React.createElement(EquipmentDesk, {
        context,
        detail: undefined,
        actions: [cancelAction],
        onOpenAction: (id, prefill) => opened.push({ id, prefill }),
      }),
    );
    const selectButton = container.querySelector(
      'button[aria-label^="Select machine Paused tractor"]',
    );
    expect(selectButton).not.toBeNull();
    await interact(() => fireEvent.click(selectButton as HTMLElement));
    const cancelButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.includes('Cancel order'),
    );
    expect(cancelButton).toBeDefined();
    await interact(() => fireEvent.click(cancelButton as HTMLElement));
    expect(opened[0]).toEqual({
      id: 'cancel-work-order',
      prefill: { order_id: 'WO-9' },
    });
  });
});
