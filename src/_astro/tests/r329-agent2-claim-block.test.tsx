/** Round-329 agent-2 sweep: a cancelled policy or a filed claim blocks the claim flow. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import {
  claimCauses,
  insurancePlan,
  policyChoices,
} from '../src/game/insurance-plan.ts';
import type { EntityRecordView } from '../src/api/types.ts';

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

function policyRecord(fields: Record<string, string | number>): EntityRecordView {
  return {
    kind: 'insurance_policy',
    id: 'POL-1',
    label: 'Corn policy',
    fields: { cropId: 'corn', insuredAcres: 100, ...fields },
  } as EntityRecordView;
}

describe('claim block', () => {
  test('marks a cancelled policy as refused', () => {
    const choice = policyChoices([
      policyRecord({ status: 'cancelled', coverageCents: 500_000 }),
    ])[0];
    const plan = insurancePlan({
      policy: choice,
      acres: 10,
      cause: claimCauses[0],
    });
    expect(plan.claimBlock?.reason).toBe('policy-inactive');
    expect(plan.claimBlock?.message).toContain('cancelled');
  });

  test('marks a policy with a filed claim as refused', () => {
    const choice = policyChoices([
      policyRecord({ status: 'active', claimReportedDay: 10 }),
    ])[0];
    const plan = insurancePlan({
      policy: choice,
      acres: 10,
      cause: claimCauses[0],
    });
    expect(plan.claimBlock?.reason).toBe('claim-filed');
    expect(plan.duplicateClaim?.key).toBe('claimReportedDay');
  });

  test('disables the claim form on a cancelled policy and states the refusal', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      fields: [{ id: 'F-001', crop: 'corn' }],
      records: [
        {
          id: 'POL-1',
          kind: 'insurance',
          label: 'Corn policy',
          fields: {
            cropId: 'corn',
            insuredAcres: 100,
            status: 'cancelled',
          },
        },
      ],
      desks: {
        ...(base.desks ?? {}),
        insurance: {
          policies: [
            {
              policyId: 'POL-1',
              cropId: 'corn',
              status: 'cancelled',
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
    let opened = false;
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
          onOpenAction: () => {
            opened = true;
          },
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const open = getByRole(container, 'button', {
      name: 'Open claim form',
    }) as HTMLButtonElement;
    expect(open.disabled).toBe(true);
    expect(container.textContent).toContain('Claiming is refused');
    await act(async () => {
      fireEvent.click(open);
    });
    expect(opened).toBe(false);
  });
});
