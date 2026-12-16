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
 * Custom drilling - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field card "Drill window" for
 * small-grain/cover fields; Contractor Board "Custom drilling"; plan-queue
 * hand-off card; stand report.
 *
 * Analysis (Partially supported): drilling is quoted alongside planting with
 * its own lower base rate and a visibly smaller crew pool, and the engine
 * already redirects an immediate drill hire to `plant_field`; but nothing in
 * the dashboard explains drilling versus planting, the small pool is buried
 * in an all-service table, and there is no drill hand-off, seeding-rate bound
 * or stand report.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-drilling):
 * partially functional; findings 2 high, 5 medium, 5 low - DRL-01 a drill
 * booking does not substitute for an owned drill or operator (the enabling
 * order still needs machine and operator, so the crew-day charge and the farm
 * operator are both paid), DRL-02 cancelling after drilling completed costs only
 * 25% and keeps the stand; DRL-03 a used booking can be forfeited at 25%,
 * DRL-06 a smaller acres request is silently charged as the whole field.
 */
const prompt = loadPrompt('plan-prompt/contractors-09-custom-drilling.md');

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
  test('A student can tell drilling from planting and justify the cheaper service.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Drilling' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Book Planting' }),
    ).toBeVisible();
    await expect(office.getByText('Seed drilled in tight rows.')).toBeVisible();
    await expect(office.getByText('Contractor planter sows seed.')).toBeVisible();
    test.fail(
      true,
      'gap: no side-by-side service comparison (best crops, base price, pool size, enabling action) explains why drilling is cheaper but tighter - the central teaching contrast is written down nowhere in the UI',
    );
    await expect(office.getByText(/Small-grain and cover-crop seeding crew/)).toBeVisible();
  });

  test('Booking then drilling is two clear steps, with the hand-off never lost.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no drill hand-off card persists after booking; the plant action is never linked - DRL-01: the booking does not even substitute for an owned drill or operator, so the enabling order still needs a machine and operator',
    );
    await expect(office.getByText('Drill field')).toBeVisible();
  });

  test('The smaller crew pool is visible as remaining crew-days before booking.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/Next 8 quoted weeks per service/)).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Left' })).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Pool' })).toBeVisible();
    // Engine authority: the drill service publishes the 2,800c/acre base rate.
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
            quotes?: readonly {
              service: string;
              weeks: readonly { baseRateCents: number }[];
            }[];
          }
        | undefined;
      const drill = details?.quotes?.find((quote) => quote.service === 'drill');
      expect(drill?.weeks[0]?.baseRateCents).toBe(2800);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Seed and soil temperature gate the drilling action with plain-language messages.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: no drill hand-off exists, so seed and soil-temperature gates with plain-language messages are absent',
    );
    await expect(wizard.getByText(/Soil too cold for drilling/)).toBeVisible();
  });

  test('The stand report and both cost lines are inspectable in the journal.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote vs settled')).toBeVisible();
    test.fail(
      true,
      'gap: no stand report and no split crew/seed cost lines are rendered for drilling',
    );
    await expect(office.getByText(/stand report/i)).toBeVisible();
  });

  test('A full week offers the next available week across the full scan.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled and the full 9-week scan with the next available week is not offered - DRL-08: the tool scans only currentWeek..currentWeek+7 (8 weeks)',
    );
    await expect(wizard.getByText(/No crew-days left/)).toBeVisible();
  });

  test('Cancelling previews penalty and standing and leaves seed intact.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no cancel control, penalty/standing preview or seed-untouched receipt exists - DRL-02: cancelling after the drilling completed costs only the 25% penalty and keeps the stand',
    );
    await expect(office.getByText(/seed is untouched/i)).toBeVisible();
  });

  test('The comparison drawer names both services by their visible names and no raw tool name appears on the hand-off.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/^Drilling/).first()).toBeVisible();
    await expect(office.getByText(/^Planting/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no comparison drawer and no hand-off, so the two services are never compared by their visible names',
    );
    await expect(office.getByRole('table', { name: /Drilling.*Planting/ })).toBeVisible();
  });

  test('Booking and drilling each end in an in-dialog receipt, and the hand-off stays until the stand exists.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: neither the booking receipt ("drill not done") nor a drilling receipt (stand established) is rendered',
    );
    await expect(wizard.getByText(/drill not done/i)).toBeVisible();
  });

  test('Acres and seeding rate are bounded, unit-labelled and defaulted; an unpublished crew-day count reads "not published", never 0.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/\d+(\.\d+)? ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: seeding rate is not part of the wizard and an unpublished crew-day count has no "not published" rendering',
    );
    await expect(wizard.getByText(/seeds\/acre/)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the 9-week strip is keyboard-scrollable, and targets meet 44 px.', async ({
    page,
  }) => {
    await openWizard(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the 9-week strip is not a keyboard-scrollable region and its rows are compact text buttons under 44 px',
    );
    await expect(
      page.getByRole('region', { name: /9-week|nine-week|quoted weeks/ }),
    ).toBeVisible();
  });

  test('Axe is clean for serious/critical and a test names the smaller-pool trade-off and the no-crop-without-drill rule.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: the smaller-pool trade-off and the no-crop-without-drill rule are not stated on screen, so they cannot be named by a test',
    );
    await expect(page.getByText(/smaller pool/i)).toBeVisible();
  });
});
