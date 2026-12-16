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
 * Custom spraying - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Pest pressure in Field 2" card whose
 * recommended flow is Scout → Book crew window → Apply spray; a checklist with
 * the two steps; a warning card if the player tries to spray without a booked
 * crew.
 *
 * Analysis (Partially supported): the spray tool already exists with a
 * bounded form, the pest desk publishes label windows and PHI/REI facts, the
 * sprayer-hygiene card carries pollinator notices and bloom alerts, and the
 * weather strip publishes a spray work-window verdict; but the two-step "book
 * the crew, then apply the spray" relationship is never shown as a task,
 * there is no gate checklist before submission, no persistent Apply task
 * after a booking, no application receipt listing the gates, and the booking
 * and the spray are not linked in the UI at all.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-spraying):
 * partially functional; stages 1, 5, 7-10 fully functional, 2-4, 6 and 11
 * partially functional, economics not established; findings 2 high, 3 medium,
 * 5 low - SP-01 an immediate product spray bypasses the spray_field hard gates,
 * SP-02 immediate hires do not persist crew-day drawdown; SP-03 a booked spray
 * forfeits at the window's start day, SP-04 the next-week hint exceeds
 * bookable capacity, SP-05 an unaffordable forfeiture avoids the 25% penalty.
 */
const prompt = loadPrompt('plan-prompt/contractors-02-custom-spraying.md');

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
  test('A student understands that hiring a crew does not spray the field.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Spraying' }),
    ).toBeVisible();
    await expect(office.getByText('Hired sprayer applies sprays.')).toBeVisible();
    test.fail(
      true,
      'gap: no two-step task card separates booking a spray crew from applying the spray - the relationship is stated only in the engine tool description, while the catalog card says just "Reserve custom crew capacity"',
    );
    await expect(office.getByText('Apply spray')).toBeVisible();
  });

  test('The "Apply spray" task is always visible and linked after a booking.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    test.fail(
      true,
      'gap: no persistent "Apply spray" hand-off exists; after the crew window is booked there is no task linking to the spray planner - SP-03 makes it worse: the booking is due at the window start day and forfeits if the application has not completed, with no deferral inside the written window',
    );
    await expect(wizard.getByText('Apply spray')).toBeVisible();
  });

  test('The label, PHI/REI, weather and pollinator gates are explained before submission.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the contractor desk shows no label, PHI/REI, weather or pollinator gate checklist before a spray is submitted - the facts are scattered across the pest desk, hygiene card and weather strip and never joined for the chosen field and product; SP-01: an immediate product hire applies the chemistry without the spray_field hard gates at all',
    );
    await expect(office.getByText(/Leaf wetness/)).toBeVisible();
  });

  test('The cost is posted once and the settlement shows the application, not just the booking.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no application settlement is rendered - the desk only carries booking records, so the spray application itself is never shown',
    );
    await expect(office.getByText(/application receipt/i)).toBeVisible();
  });

  test('The quote, total and cancellation penalty are previewed.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(
      wizard.getByText(/Cancelling a booked window collects the documented 25% penalty/),
    ).toBeVisible();
    await expect(wizard.getByText('Rate / acre', { exact: true })).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 900c/acre spraying base rate.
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
      const spraying = details?.quotes?.find(
        (quote) => quote.service === 'spraying',
      );
      expect(spraying?.weeks[0]?.baseRateCents).toBe(900);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('Every block names the exact gate and a next action.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Spraying' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a blocked spray names no gate and no next action; the only block surface is a disabled control with a tooltip',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible();
  });

  test('Standing changes are shown and the capacity multiplier is explained.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText(/never adds crew-days/)).toBeVisible();
    await expect(
      office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the standing deltas for honouring (+2) and cancelling (−3) are not published - the desk says "Standing delta per booking: not published"',
    );
    await expect(office.getByText(/Honouring a booking: \+2 standing/)).toBeVisible();
  });

  test('Field, week, offer, product and rate are pickered or bounded controls with units and defaults; weather gates show values and ranges.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick the custom service/)).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    await expect(wizard.getByText(/\/ac$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: product, rate and weather values are not part of the booking wizard, and the weather panel with acceptable ranges does not exist here',
    );
    await expect(wizard.getByText(/Leaf wetness/)).toBeVisible();
  });

  test('The application ends in an in-dialog receipt with each gate\'s value, the booking consumed and one ledger post; a refusal keeps the booking.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: no application receipt lists gate values, the consumed booking and a single ledger post; refusals are not modelled on screen',
    );
    await expect(wizard.getByText(/booking consumed/i)).toBeVisible();
  });

  test('Every blocked gate names its rule, the failing value and a next valid action - never a bare disabled Submit.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate checklist, so a blocked submission cannot name its rule, failing value or next action',
    );
    await expect(office.getByText(/failing value/i)).toBeVisible();
  });

  test('PHI/REI is shown as an earliest date, not a duration the player must compute.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: no PHI/REI panel is rendered as an earliest harvest date on the spray booking surface - the spray dialog has no PHI field and the pest desk shows durations, not "Earliest harvest day 18 (PHI 7 days)"',
    );
    await expect(office.getByText(/Earliest harvest day/)).toBeVisible();
  });

  test('At 360 px the planner does not overflow, and axe is clean with the planner open.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
