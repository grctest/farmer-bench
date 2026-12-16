import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Custom tillage - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card "Seedbed not ready" with a
 * residue and moisture badge; Contractor Board "Custom tillage"; tillage
 * work-order card in the plan queue; post-till "Seedbed ready" report; field
 * plan chip (no-till / conventional).
 *
 * Analysis (Partially supported): a tillage hire runs the real till
 * operation, the field card already shows residue, trafficability and the
 * tillage system, and a `set_tillage_system` action exists; but the booking
 * wizard knows none of that - it does not refuse a no-till or too-wet field
 * before money is spent, shows no residue or seedbed expectation, and there is
 * no till report or owned-vs-hired comparison.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-tillage):
 * partially functional; findings 1 high, 3 medium, 6 low - TL-01 immediate
 * hires never draw the contested spring pool, TL-02 a hired till runs without
 * till_soil effect data (no seedbed quality stamp), TL-03 the next-week hint
 * ignores the physical cap, TL-04 an unaffordable forfeiture avoids the 25%
 * penalty; TL-09 the documented till peak week is 6 but source owns 5, TL-10 a
 * till settlement fault surfaces a plant_field notice.
 */
const prompt = loadPrompt('plan-prompt/contractors-07-custom-tillage.md');

async function openContractors(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Contractors');
  return page.getByRole('dialog', { name: 'Farm office' });
}

async function openWizard(page: Page) {
  const office = await openContractors(page);
  await office.getByRole('button', { name: 'Guided booking' }).click();
  const wizard = office.getByRole('region', { name: 'Book a contractor' });
  await expect(wizard).toBeVisible();
  return { office, wizard };
}

async function openPreview(page: Page) {
  const { office, wizard } = await openWizard(page);
  for (let step = 0; step < 3; step += 1) {
    await wizard.getByRole('button', { name: 'Review' }).click();
  }
  await expect(wizard.getByRole('button', { name: 'Open booking form' })).toBeVisible();
  return { office, wizard };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can go from an unready field to a tilled, plantable field without reading a tool name.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Tillage' }),
    ).toBeVisible();
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const wizard = office.getByRole('region', { name: 'Book a contractor' });
    await expect(wizard.getByRole('heading', { name: 'Book a contractor' })).toBeVisible();
    await expect(wizard.getByText(/Estimate only/)).toBeVisible();
  });

  test('A no-till field refuses the hire before any cost is posted, with a path to change the plan.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: the no-till path is inverted - field selection never checks the plan, so the player pays for a booking attempt before learning TILLAGE_SYSTEM_CONFLICT forbids it, and no "Change plan" path exists even though set_tillage_system is in the catalog',
    );
    await expect(wizard.getByText(/no-till plan/i)).toBeVisible();
  });

  test('The quote strip, crew-days and total are visible before confirming.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/Next 8 quoted weeks per service/)).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Left' })).toBeVisible();
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const wizard = office.getByRole('region', { name: 'Book a contractor' });
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    await expect(wizard.getByText('Rate / acre', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 2,500c/acre tillage base rate.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'get_contractor_market' },
      ]);
      expect(
        result.ok,
        `get_contractor_market should answer: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | {
            weekCount?: number;
            cancellationPct?: number;
            quotes?: readonly {
              service: string;
              weeks: readonly { baseRateCents: number }[];
            }[];
          }
        | undefined;
      expect(details?.weekCount, 'eight quoted weeks').toBe(8);
      expect(details?.cancellationPct).toBe(25);
      const till = details?.quotes?.find((quote) => quote.service === 'till');
      expect(till?.weeks[0]?.baseRateCents).toBe(2500);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The till operation changes residue/seedbed state and the change is reported in the journal.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no residue/seedbed before-after report and no journal entry are rendered for a completed till operation - TL-02: the hired till order carries no till_soil effect data (depth/passes), so seedbedQuality is 0 and no prepared-seedbed stamp is written even after a paid pass',
    );
    await expect(office.getByText(/Seedbed ready/)).toBeVisible();
  });

  test('Wet or frozen ground is blocked with a clear next step.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: trafficability (too wet / frozen) is not shown or enforced in the booking wizard',
    );
    await expect(wizard.getByText(/too wet to work/i)).toBeVisible();
  });

  test('Cancelling previews penalty and standing, then leaves no charge or field effect.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no cancel control, penalty/standing preview or post-cancel field-effect note exists',
    );
    await expect(office.getByText(/lose 3 standing/)).toBeVisible();
  });

  test('The expense appears once and reconciles with cash.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote vs settled')).toBeVisible();
    test.fail(
      true,
      'gap: the desk posts no tillage expense line and offers no cash reconciliation',
    );
    await expect(office.getByText(/Expense posted once/)).toBeVisible();
  });

  test('The Review step shows the deal before Confirm and booking ends in an in-dialog receipt; the till report is a second receipt.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Acres', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: no cash-after line, no booking receipt and no second till-report receipt are rendered',
    );
    await expect(wizard.getByText(/Till report/)).toBeVisible();
  });

  test('The field is chosen by a name-and-state picker, acres are bounded and prefilled, and the week defaults to the first trafficable week with crew-days.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/\d+(\.\d+)? ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the week step does not default to a trafficable week (trafficability is not part of the wizard at all)',
    );
    await expect(wizard.getByText(/trafficable/)).toBeVisible();
  });

  test('Every unavailable week or field says why in visible text, and the next valid option is one action away.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled with a reason and no "next valid option" jump exists',
    );
    await expect(wizard.getByText(/0 crew-days left/)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets meet 44 px, and the wizard is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the guided wizard has no Escape-close/focus-return contract and its rows are compact text buttons',
    );
    await expect(
      page.getByRole('region', { name: 'Book a contractor' }),
    ).toBeFocused();
  });

  test('Axe is clean for serious/critical and a test names the refusal-before-charge and the residue before/after report.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the no-till refusal-before-charge and the residue before/after report do not exist, so no test can name them; TL-10 also surfaces a plant_field notice for a till settlement fault',
    );
    await expect(page.getByText(/residue before/i)).toBeVisible();
  });
});
