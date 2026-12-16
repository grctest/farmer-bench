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
 * Custom baling - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card "Hay ready to bale?" with a
 * moisture badge and a curing estimate; Contractor Board entry "Custom
 * baling"; bale-quality report; Holdings link to stored forage; plan-queue
 * contract card.
 *
 * Analysis (Partially supported): baling capacity is priced and the equipment
 * desk already shows windrow bale windows, moisture bands and stored-lot
 * quality, but the contractor hire is recorded-only (it moves no hay), the
 * booking flow never shows moisture, curing risk or the follow-up bale
 * action, and there is no bale-quality report tying the hire to stored feed.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-baling):
 * partially functional (the recorded-only contract itself is fully
 * functional); findings 3 medium, 6 low - BA-01 immediate hires do not draw the
 * physical pool, BA-02 the next-week hint exceeds bookable capacity, BA-03 an
 * unaffordable forfeiture avoids the 25% cash penalty; BA-06 the recorded-only
 * next tool names haul_load while the real baling path is manage_forage.
 */
const prompt = loadPrompt('plan-prompt/contractors-05-custom-baling.md');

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
  test('A student can bale a cut field and find the stored bales without reading a tool name.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByRole('button', { name: 'Book Baling' })).toBeVisible();
    await expect(office.getByText('Windrows baled into forage.')).toBeVisible();
    await office.getByRole('button', { name: 'Guided booking' }).click();
    const wizard = office.getByRole('region', { name: 'Book a contractor' });
    await expect(wizard.getByRole('heading', { name: 'Book a contractor' })).toBeVisible();
    await expect(wizard.getByText(/Estimate only/)).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 1,400c/acre baling base rate.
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
      const baling = details?.quotes?.find(
        (quote) => quote.service === 'baling',
      );
      expect(baling?.weeks[0]?.baseRateCents).toBe(1400);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test("The booking preview states that curing and hay quality remain the farmer's risk.", async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard never mentions curing or hay quality - no moisture band, forecast or "the crew bales what\'s there" line - so it does not say the risk stays with the farmer',
    );
    await expect(wizard.getByText(/curing/i)).toBeVisible();
  });

  test('A wet-swath booking produces an explained quality outcome, never perfect feed for free.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: no moisture reading, wet-swath warning or bale-quality outcome exists in the booking flow',
    );
    await expect(wizard.getByText(/Moisture is high/)).toBeVisible();
  });

  test('The result appears in the journal, the bale report and Holdings, and can be inspected.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no bale report or Holdings link is rendered; a completed baling has no inspectable result on this desk - BA-09: the settlement notice even lists delivery/sale tools for a recorded-only bale instead of the curing path (manage_forage)',
    );
    await expect(office.getByText(/Bale report/)).toBeVisible();
  });

  test('A full week offers the next available week instead of a dead end.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: a week with no capacity is not disabled or explained, and the wizard does not offer the next available week',
    );
    await expect(wizard.getByText(/No crew-days left/)).toBeVisible();
  });

  test('Cancelling previews penalty and standing, then leaves no phantom bales or charge.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cancel control, penalty/standing preview or no-phantom-bales receipt - BA-03 lets an unaffordable forfeiture escape the 25% cash penalty entirely',
    );
    await expect(office.getByText(/no phantom/i)).toBeVisible();
  });

  test('The crew quote cannot be raised to manufacture crew-days.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/never adds crew-days/)).toBeVisible();
    await expect(
      office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/),
    ).toBeVisible();
  });

  test('Booking and the bale report each end in an in-dialog receipt; the report is reachable from the receipt, not only a toast.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard ends in a form hand-off, not a receipt, and no bale report is reachable from it',
    );
    await expect(wizard.getByText('Book another field')).toBeVisible();
  });

  test('Acres are bounded to the cut field and prefilled; the week defaults to the first with crew-days; the moisture band or "not measured" is shown before Confirm.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Acres', { exact: true })).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard has no moisture band and no "not measured" state before Confirm',
    );
    await expect(wizard.getByText(/not measured/i)).toBeVisible();
  });

  test('A wet-swath booking keeps the warning on the receipt and the report explains the grade from moisture and weather the player could see.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: neither a wet-swath warning nor a grade explanation derived from moisture and weather is rendered',
    );
    await expect(wizard.getByText(/grade/i)).toBeVisible();
  });

  test('At 360 px the quote strip has no horizontal overflow, controls meet 44 px, and the wizard is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the wizard has no Escape-to-close/focus-return contract implemented on the guided steps, and the week rows are compact text buttons',
    );
    await expect(page.getByRole('region', { name: 'Book a contractor' })).toBeFocused();
  });

  test('Axe is clean for serious/critical, and a test names the no-phantom-bales rule after a cancelled hire.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: cancellation is not modelled in the UI, so the no-phantom-bales rule cannot be exercised or named on screen',
    );
    await expect(page.getByText(/no phantom bales/i)).toBeVisible();
  });
});
