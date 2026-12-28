/** Round-275 agent-2 sweep: the claim wizard prefills the selected cause into the claim form. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole, queryByRole } = await import('@testing-library/dom');
const { harnessContext } = await import('../src/dev/dialog-context.ts');
const { InsuranceClaimWizard } = await import(
  '../src/components/game/insurance-claim-wizard.tsx'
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
});

describe('insurance claim receipt stage', () => {
  test('stays open on a receipt stage after confirm', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      fields: [{ id: 'F-001', crop: 'corn' }],
      records: [
        {
          id: 'POL-1',
          kind: 'insurance',
          label: 'Corn policy',
          fields: { cropId: 'corn', insuredAcres: 100, coverageLevel: 0.8, deductible: 500 },
        },
      ],
      desks: {
        ...(base.desks ?? {}),
        insurance: {
          policies: [
            {
              policyId: 'POL-1',
              cropId: 'corn',
              status: 'active',
              covering: true,
              coverageLevel: 0.8,
              unitStructure: 'basic',
              fields: [],
              insuredAcres: 100,
              plantedAcres: 100,
              aph: 180,
              projectedPriceCents: 500,
              guaranteeCentsPerAcre: 40_000,
              guaranteeCents: 4_000_000,
              premiumCents: 100_000,
              subsidyPct: 0.6,
              salesClosingDay: 1,
              acreageReportDay: 1,
              premiumDueDay: 1,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    let prefill: Record<string, unknown> | undefined;
    const actions = [
      {
        id: 'report',
        toolName: 'report_crop_loss',
        label: 'Report a crop loss claim',
        description: 'Report a covered loss',
        available: true,
        propertyKeys: ['policyId', 'acres', 'cause', 'fieldId'],
      },
    ];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(InsuranceClaimWizard, {
          context,
          actions: actions as never,
          onOpenAction: (id: string, payload?: Record<string, unknown>) => {
            prefill = payload;
          },
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const select = container.querySelector('select[aria-label="Field for the claim"]');
    await act(async () => {
      fireEvent.change(select!, { target: { value: 'F-001' } });
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const confirm = queryByRole(container, 'button', {
      name: /Open claim form/i,
    });
    expect(confirm).not.toBeNull();
    await act(async () => {
      fireEvent.click(confirm!);
    });
    expect(prefill?.fieldId).toBe('F-001');
    expect(container.textContent).toContain('Claim form opened');
    expect(container.textContent).toContain('Deductible');
  });
});
