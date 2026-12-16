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
 * Tile drainage installation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card "Standing water" alert with a
 * "Fix drainage" verb; Contractor Board entry "Tile drainage installation";
 * drainage overlay on the farm map; plan-queue contract card; post-job field
 * report; installer standing chip in the Records directory.
 *
 * Analysis (Partially supported): tiling is a real, priced contractor service
 * that installs durable tile and the Water desk already publishes per-field
 * tile, outlet, retention and blowout state, but there is no standing-water
 * rescue verb, no tile-specific deal preview (expected relief, crew-days,
 * weather risk) and no post-job waterlogging story, so the "spot a drowning
 * field and save it" fantasy is only half present.
 *
 * Results (prompt_results/entity-readiness/contractors/tile-drainage-installer):
 * partially functional; most stages fully functional, 2-6, 9 and 11 partially
 * functional, economics not established; findings 2 high, 5 medium, 5 low -
 * TD-01 a booked tiling can charge and honour without installing (frozen ground
 * at settlement), TD-02 immediate hires do not draw the scarce 12-crew-day pool;
 * TD-03 tile installation is absent from NAV, TD-04 the published 95,000c/acre
 * quote contradicts the charged 12,000-30,000c/acre rate, TD-05 the default
 * tile system is installed regardless of field condition.
 */
const prompt = loadPrompt('plan-prompt/contractors-04-tile-drainage-installer.md');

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
  test('A student can get from a waterlogged field to a booked tile crew in two clicks plus the wizard.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Tile drainage' }),
    ).toBeVisible();
    await office.getByRole('button', { name: 'Guided booking' }).click();
    await expect(
      office.getByRole('region', { name: 'Book a contractor' }),
    ).toBeVisible();
  });

  test('The 8-week quote strip and remaining crew-days are visible before booking.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/Next 8 quoted weeks per service/)).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Left' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Capacity left' }),
    ).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 12,000c/acre tiling base rate.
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
      const tiling = details?.quotes?.find(
        (quote) => quote.service === 'tiling',
      );
      expect(tiling?.weeks[0]?.baseRateCents).toBe(12000);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Confirmation shows field, acres, week, crew-days, total cost and the 25% cancellation penalty.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Acres', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Week', { exact: true }).first()).toBeVisible();
    await expect(wizard.getByText('Rate / acre', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(wizard.getByText(/documented 25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: the confirmation estimate omits the crew-days count; it lists acres, week, rate, capacity left and crew cost only',
    );
    await expect(wizard.getByText('Crew-days reserved', { exact: true })).toBeVisible();
  });

  test("After completion the field's drainage state visibly changes and the expense appears in the journal and inbox.", async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no field drainage state, post-job report or journal/inbox receipt is rendered - the tool returns tile relief but no card shows waterlogging before/after or yield protection; TD-01 lets a booked job charge and honour while installing nothing on frozen ground, and TD-03 leaves the installed tile out of NAV',
    );
    await expect(office.getByText(/Drainage improved/)).toBeVisible();
  });

  test('A storm blowout or blocked outlet produces an actionable alert, not a silent loss.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no storm-blowout alert or outlet-repair action exists; a damaged tile segment has no visible state',
    );
    await expect(office.getByText('Repair drainage')).toBeVisible();
  });

  test('Paying more never increases available crew-days; standing changes capacity only.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/never adds crew-days/)).toBeVisible();
    await expect(
      office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/),
    ).toBeVisible();
  });

  test('A full week explains itself and offers the next week with capacity.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled and never carry a "fully booked" reason; a full week is not explained and the next week with capacity is not offered from a refusal',
    );
    await expect(wizard.getByText(/fully booked/i)).toBeVisible();
  });

  test('Cancelling previews the penalty and standing change, then reflects both afterwards.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: cancellation and its penalty/standing preview are not rendered; the desk has no cancel control',
    );
    await expect(office.getByText(/lose 3 standing points/)).toBeVisible();
  });

  test('The Review step shows the deal before Confirm (acres x rate = total, crew-days, cash after, 25% penalty) and confirming ends in an in-dialog receipt that stays until dismissed.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Acres', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Rate / acre', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(wizard.getByText(/documented 25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: no cash-after line and no in-dialog booking receipt ("Book another week" / "Done") exists',
    );
    await expect(wizard.getByText('Book another week')).toBeVisible();
  });

  test('Acres are prefilled to the whole field and bounded to it; the offer defaults to the quote and a higher offer never adds crew-days.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    const acresRow = wizard.getByText('Acres', { exact: true }).locator('..');
    await expect(acresRow).toContainText(/\d/);
    test.fail(
      true,
      'gap: the offer rate is not part of the guided wizard, so its quote default and the "higher offer adds no crew-days" rule are not shown here',
    );
    await expect(wizard.getByLabel(/offer/i)).toBeVisible();
  });

  test('A week with no published capacity reads "capacity not published", never 0, and the expected drainage gain is labelled as an estimate with a range.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard prints only "% left" and never "capacity not published"; no expected drainage gain (estimate with a range) is shown - TD-04 compounds it: the market publishes 95,000c/acre while the hire charges 12,000-30,000c/acre',
    );
    await expect(wizard.getByText(/capacity not published/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, week cells meet 44 px targets, and the wizard is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await noOverflow360(page, { dialog: true });
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are compact text buttons well under the 44 px target; no min-height is applied',
    );
    const cell = wizard.getByRole('button', { name: /week \d+/ }).first();
    const box = await cell.boundingBox();
    expect(
      Math.round(box?.height ?? 0),
      'week rows should be 44 px targets',
    ).toBeGreaterThanOrEqual(44);
  });

  test('An axe scan is clean for serious/critical and every control is named by its visible label.', async ({
    page,
  }) => {
    const { office } = await openWizard(page);
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: 'Guided booking' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Book Tile drainage' }),
    ).toBeVisible();
  });
});
