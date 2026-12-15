import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildGameActions } from '../src/game/action-catalog.ts';
import { harnessContext } from '../src/dev/dialog-context.ts';
import { AnimalCareWizard } from '../src/components/game/animal-care-wizard.tsx';
import { ContractorBookingWizard } from '../src/components/game/contractor-booking-wizard.tsx';
import { CropSeasonWizard } from '../src/components/game/crop-season-wizard.tsx';
import { GrainSaleWizard } from '../src/components/game/grain-sale-wizard.tsx';
import { HaulSettleWizard } from '../src/components/game/haul-settle-wizard.tsx';
import { InsuranceClaimWizard } from '../src/components/game/insurance-claim-wizard.tsx';
import { IrrigationPassWizard } from '../src/components/game/irrigation-pass-wizard.tsx';
import { LeaseRenewalWizard } from '../src/components/game/lease-renewal-wizard.tsx';
import { MachineCareWizard } from '../src/components/game/machine-care-wizard.tsx';
import { ManureSpreadWizard } from '../src/components/game/manure-spread-wizard.tsx';
import { PestTriageWizard } from '../src/components/game/pest-triage-wizard.tsx';
import { ProcessingBatchWizard } from '../src/components/game/processing-batch-wizard.tsx';
import { ProgramApplicationWizard } from '../src/components/game/program-application-wizard.tsx';
import { WorkerTaskWizard } from '../src/components/game/worker-task-wizard.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#wizard-smoke]]
const context = harnessContext();
const actions = buildGameActions(context);
const noopOpen = (): void => undefined;
const noopClose = (): void => undefined;

const CASES: readonly { readonly name: string; readonly markup: () => string }[] =
  [
    {
      name: 'Animal care',
      markup: () =>
        renderToStaticMarkup(
          createElement(AnimalCareWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Book a contractor',
      markup: () =>
        renderToStaticMarkup(
          createElement(ContractorBookingWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Crop season',
      markup: () =>
        renderToStaticMarkup(
          createElement(CropSeasonWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Sell grain',
      markup: () =>
        renderToStaticMarkup(
          createElement(GrainSaleWizard, {
            lots: [],
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Haul and settle',
      markup: () =>
        renderToStaticMarkup(
          createElement(HaulSettleWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Insurance claim',
      markup: () =>
        renderToStaticMarkup(
          createElement(InsuranceClaimWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Irrigation pass',
      markup: () =>
        renderToStaticMarkup(
          createElement(IrrigationPassWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Lease renewal',
      markup: () =>
        renderToStaticMarkup(
          createElement(LeaseRenewalWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Machine care',
      markup: () =>
        renderToStaticMarkup(
          createElement(MachineCareWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Spread manure',
      markup: () =>
        renderToStaticMarkup(
          createElement(ManureSpreadWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Pest triage',
      markup: () =>
        renderToStaticMarkup(
          createElement(PestTriageWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Processing batch',
      markup: () =>
        renderToStaticMarkup(
          createElement(ProcessingBatchWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Program application',
      markup: () =>
        renderToStaticMarkup(
          createElement(ProgramApplicationWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
    {
      name: 'Assign a task',
      markup: () =>
        renderToStaticMarkup(
          createElement(WorkerTaskWizard, {
            context,
            actions,
            onOpenAction: noopOpen,
            onClose: noopClose,
          }),
        ),
    },
  ];

describe('wizard smoke matrix', () => {
  test('all 14 guided wizards are covered', () => {
    expect(CASES).toHaveLength(14);
  });

  for (const entry of CASES) {
    test(`${entry.name} renders without raw input traps`, () => {
      const window = new Window();
      window.document.body.innerHTML = entry.markup();
      const document = window.document;
      const text = document.body.textContent ?? '';
      expect(text).toContain('Guided setup');
      expect(text).toContain('Nothing is committed here');
      expect(text).not.toContain('undefined');
      expect(document.querySelector('textarea')).toBeNull();
      expect(text).not.toContain('Expert JSON');
      expect(text).not.toContain('extra arguments (JSON)');
      const controls = [
        ...document.querySelectorAll(
          'input:not([type="range"]), select, textarea',
        ),
      ];
      for (const control of controls) {
        const labelled =
          control.getAttribute('aria-label') !== null ||
          control.closest('label') !== null ||
          (control.id !== '' &&
            document.querySelector(`label[for="${control.id}"]`) !== null);
        expect(
          labelled,
          `${entry.name}: ${control.outerHTML.slice(0, 120)} has no name`,
        ).toBe(true);
      }
    });
  }
});
