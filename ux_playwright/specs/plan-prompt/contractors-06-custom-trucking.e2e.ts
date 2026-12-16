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
 * Custom trucking - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Contractor Board "Custom trucking";
 * plan-queue card with a "Next: schedule delivery" step; grain-bin card with a
 * "Move grain" verb; freight reconciliation panel after delivery.
 *
 * Analysis (Partially supported): the real haul path exists end to end
 * (delivery booking, haul and settlement wizards, elevator destination board,
 * CDL readiness on the people desk), but the trucking crew is a recorded-only
 * cost with no link to that path, no delivery-planner hand-off, no driver-rule
 * badge beside the load and no freight reconciliation, so the player can
 * easily read "crew booked" as "grain moved".
 *
 * Results (prompt_results/entity-readiness/contractors/custom-trucking):
 * partially functional; findings 4 medium, 4 low - TR-01 immediate hires do
 * not draw the physical pool, TR-02 the immediate recorded-only payload names a
 * hauled lot/bushels/destination with no grain movement, TR-03 the next-week
 * hint exceeds bookable capacity, TR-04 an unaffordable forfeiture avoids the
 * 25% cash penalty.
 */
const prompt = loadPrompt('plan-prompt/contractors-06-custom-trucking.md');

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
  test('A student can book a trucking crew and then complete a delivery without confusing the two.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Trucking' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: after booking a trucking crew there is no "Next: schedule delivery" hand-off, so the delivery half of the pair does not exist',
    );
    await expect(office.getByText('Next: schedule delivery')).toBeVisible();
  });

  test('The UI states before booking that the crew does not move grain or waive driver rules.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the booking wizard only says "estimate only" - it never states that the crew does not move grain, waive driver rules or raise axle limits, and the board warning is dead code (TR-02: the immediate payload still reports hauledLotId, hauledBushels and dest although no inventory moves)',
    );
    await expect(
      wizard.getByText(
        'This books crew and cost. It does not move grain, waive driver rules or raise axle limits.',
      ),
    ).toBeVisible();
  });

  test('A delivery changes bin stock and posts freight/receivable exactly once.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery form or receipt exists here, so bin stock, freight and receivables are never posted from this surface',
    );
    await expect(office.getByText(/bin after/i)).toBeVisible();
  });

  test('A blocked delivery explains the driver/axle rule and offers a valid next action.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery form, driver-rule badge or axle-limit warning is rendered on the trucking surface',
    );
    await expect(office.getByText(/needs a CDL driver/)).toBeVisible();
  });

  test('The journal links the crew cost to the later freight so the double spend is understandable.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote vs settled')).toBeVisible();
    test.fail(
      true,
      'gap: no freight reconciliation panel links the crew hire cost to the freight and receivable actually posted - TR-01 means the crew-day pool is not even drawn down by the hire',
    );
    await expect(office.getByText(/double spend/i)).toBeVisible();
  });

  test('Cancelling shows penalty and standing, then leaves no phantom delivery.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cancel control or receipt, so no penalty/standing preview and no phantom-delivery check',
    );
    await expect(office.getByText(/phantom delivery/i)).toBeVisible();
  });

  test('The trucking crew is visibly distinct from the elevator delivery path and from other hauling services.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Trucking' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Book Hauling' }),
    ).toBeVisible();
    await expect(office.getByText('Long-distance delivery trucks.')).toBeVisible();
    await expect(office.getByText('Field grain moved to storage.')).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 900c/acre trucking base rate.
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
      const trucking = details?.quotes?.find(
        (quote) => quote.service === 'trucking',
      );
      expect(trucking?.weeks[0]?.baseRateCents).toBe(900);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Booking and delivery each end in their own in-dialog receipt, and the two are linked so the double spend reconciles.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard hands off to a form instead of ending in a receipt; there is no delivery receipt to link it to',
    );
    await expect(wizard.getByText(/grain not moved/i)).toBeVisible();
  });

  test('Tonnes are bounded to bin stock and the axle limit, default to the largest legal load, and an over-limit entry is clamped with a visible reason.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery planner with a tonnes field, axle bar or clamping reason exists',
    );
    await expect(office.getByText(/largest legal load/i)).toBeVisible();
  });

  test('Every freight and receivable figure is labelled an estimate until it settles; a missing figure reads "not published", never 0.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Estimate only/)).toBeVisible();
    test.fail(
      true,
      'gap: the booking preview carries no freight or receivable figure at all, so neither the estimate label nor a "not published" state can appear',
    );
    await expect(wizard.getByText(/freight/i)).toBeVisible();
  });

  test('At 360 px no surface overflows horizontally, the segment control meets 44 px, and the planner is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no "Who moves it?" segment control and no delivery planner to be keyboard-complete',
    );
    await expect(
      page.getByRole('group', { name: /Who moves it/ }),
    ).toBeVisible();
  });

  test('Axe is clean for serious/critical and a test fails if a crew booking ever moves grain or creates a receivable.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the no-movement guarantee is not stated on the booking surface ("Grain not moved yet" does not exist), so it cannot be guarded',
    );
    await expect(page.getByText('Grain not moved yet')).toBeVisible();
  });
});
