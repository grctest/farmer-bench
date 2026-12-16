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
 * Custom planting - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card "Planting window open" with soil
 * temperature; Contractor Board "Custom planting"; plan-queue card "Crew
 * booked - Next: plant field"; planting report with stand count.
 *
 * Analysis (Partially supported): the engine already separates capacity from
 * the crop - an immediate planting hire is rejected and redirected to
 * `plant_field`, a future window can be booked, and the plant form,
 * soil-temperature gauge and stand card exist - but the dashboard never
 * presents them as one hand-off, so a student can book a crew and never learn
 * that the crop still needs a separate plant action.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-planting):
 * partially functional; findings 1 high, 2 medium, 7 low - PL-01 immediate
 * hires do not draw the shared pool, PL-02 the next-week hint exceeds bookable
 * capacity, PL-03 an unaffordable forfeiture avoids the 25% cash penalty;
 * PL-09 a booked window settles at dueDay with only three deferrals, and PL-08
 * the exported zoneStandPlanterParity gate has no caller.
 */
const prompt = loadPrompt('plan-prompt/contractors-08-custom-planting.md');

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
  test('A student can book a planting crew and then plant the field without guessing that these are two steps.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Planting' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no "Next: plant field" hand-off exists after booking - the wizard closes to the generic action dialog and enablingTool is filtered out of the visible hints - so the two steps are never shown together (PL-09: the window settles at dueDay with only three deferrals)',
    );
    await expect(office.getByText('Next: plant field')).toBeVisible();
  });

  test('The UI rejects immediate use and names the planting action.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor planter sows seed.')).toBeVisible();
    test.fail(
      true,
      'gap: no immediate-use rejection names the plant action; the hire form does not redirect to planting - PL-08 leaves the exported zoneStandPlanterParity gate with no caller',
    );
    await expect(office.getByText(/Use Plant field/)).toBeVisible();
  });

  test('Seed and soil temperature are visible before planting.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard shows neither seed on hand nor soil temperature, and there is no plant hand-off to show them',
    );
    await expect(wizard.getByText(/soil temperature/i)).toBeVisible();
  });

  test('The stand report and two cost lines appear in the journal after planting.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote vs settled')).toBeVisible();
    test.fail(
      true,
      'gap: no stand report and no split crew/seed ledger lines are rendered after planting',
    );
    await expect(office.getByText(/stand established/i)).toBeVisible();
  });

  test('A booking with no seed or cold soil remains recoverable, not wasted.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no seed or soil-temperature gate, so a blocked planting cannot show that the booking stays recoverable',
    );
    await expect(wizard.getByText(/Buy seed/)).toBeVisible();
  });

  test('Cancelling previews penalty and standing and leaves seed untouched.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no cancel control or receipt previews the penalty and standing, and no seed-untouched statement exists',
    );
    await expect(office.getByText(/seed is untouched/i)).toBeVisible();
  });

  test('Paying more cannot add crew-days.', async ({ page }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/never adds crew-days/)).toBeVisible();
    await expect(
      office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/),
    ).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 3,200c/acre planting base rate.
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
      const plant = details?.quotes?.find((quote) => quote.service === 'plant');
      expect(plant?.weeks[0]?.baseRateCents).toBe(3200);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The hand-off shows the deal before Confirm and booking and planting each end in their own in-dialog receipt.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: no planting hand-off and no separate booking/planting receipts are rendered',
    );
    await expect(wizard.getByText('Plant another field')).toBeVisible();
  });

  test('Seed is a picker named by crop and variety with bags on hand; acres are bounded and prefilled; depth and population collapse under "More options" with schema bounds.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/\d+(\.\d+)? ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard has no seed picker and no "More options" for depth/population; seed selection is absent from this surface',
    );
    await expect(wizard.getByText('More options')).toBeVisible();
  });

  test('A disabled "Plant field" always states its reason in text, and no seed or cold soil leaves the booking recoverable.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "Plant field" action, so no disabled state with a reason can be shown',
    );
    await expect(office.getByRole('button', { name: 'Plant field' })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets meet 44 px, and the path from booking to hand-off to receipt is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no hand-off or receipt to walk, and the wizard rows are compact text buttons without an Escape/focus-return contract',
    );
    await expect(
      page.getByRole('region', { name: 'Book a contractor' }),
    ).toBeFocused();
  });

  test('Axe is clean for serious/critical, no lot id or tool name appears on the hand-off, and a test names the rejection-and-redirect.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the hand-off does not exist, so the rejection-and-redirect cannot be named or tested',
    );
    await expect(page.getByText(/planting happens on the field/i)).toBeVisible();
  });
});
