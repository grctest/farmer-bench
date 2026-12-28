/** Round-237 agent-2 sweep: insurance claim acres are bounded by planted acres. */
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
const { fireEvent, getByRole } = await import('@testing-library/dom');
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

describe('insurance claim acres bounded by planted acres', () => {
  test('caps the claim at the planted acres from the desk view', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      records: [
        {
          id: 'POL-1',
          kind: 'insurance',
          label: 'Corn policy',
          fields: { cropId: 'corn', insuredAcres: 100, coverageLevel: 0.8 },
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
              plantedAcres: 60,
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
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(InsuranceClaimWizard, {
          context,
          actions: [],
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('FSA planted evidence reports 60 acres');
    const input = container.querySelector('#claim-acres');
    expect(input?.getAttribute('max')).toBe('60');
  });

  test('reads policy choices from the typed insurance slice when records are empty', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      records: [],
      desks: {
        ...(base.desks ?? {}),
        insurance: {
          policies: [
            {
              policyId: 'POL-TYPED',
              cropId: 'corn',
              status: 'active',
              covering: true,
              coverageLevel: 0.75,
              unitStructure: 'basic',
              fields: [],
              insuredAcres: 80,
              aph: 180,
              projectedPriceCents: 500,
              guaranteeCentsPerAcre: 40_000,
              guaranteeCents: 3_200_000,
              premiumCents: 80_000,
              subsidyPct: 0.6,
              salesClosingDay: 1,
              acreageReportDay: 1,
              premiumDueDay: 1,
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(InsuranceClaimWizard, {
          context,
          actions: [],
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Corn');
    expect(text).toContain('75% coverage');
    expect(text).toContain('Basic unit');
  });
});
