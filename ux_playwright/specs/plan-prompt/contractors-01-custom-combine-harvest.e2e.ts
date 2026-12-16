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
 * Custom combine harvest - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Harvest ready" task card when a crop is
 * mature and no adequate combine is owned; a guided first booking (read quote
 * → scan weeks → pick field → confirm); a "Harvest booked" card with week and
 * field; a settlement card comparing cost and grain.
 *
 * Analysis (Partially supported): the Contractor desk already publishes an
 * eight-week quote table with the cheapest and peak weeks marked, crew-day
 * pools, remaining capacity, the next week with capacity, a capacity
 * calendar, a three-step guided booking wizard with a crew-cost estimate and
 * a 25% cancellation note, plus a standing panel that explains the
 * multiplier never adds crew-days; but there is no quote chart, no maturity
 * gate or stand stage in the booking, no settlement card comparing cost with
 * grain delivered, no standing delta, and no receipt that draws the reserved
 * crew-days.
 *
 * Results (prompt_results/entity-readiness/contractors/custom-combine-harvest):
 * partially functional; 12 stages, most fully functional, 2, 3, 4, 6 and 11
 * partially functional, economics not established; findings 2 high, 2 medium,
 * 8 low - CH-01 the booked Night harvest omits contractorCombine and
 * grainHandling (quality/loss parity broken), CH-02 immediate hires do not
 * persist crew-day drawdown; CH-04 the next-week hint ignores the physical
 * pool cap, CH-08 an unaffordable forfeiture escapes the 25% penalty.
 */
const prompt = loadPrompt('plan-prompt/contractors-01-custom-combine-harvest.md');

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
  test('A student can book a combine crew without reading JSON or a tool name.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(
      wizard.getByRole('heading', { name: 'Book a contractor' }),
    ).toBeVisible();
    await expect(
      wizard.getByText(
        'Estimate only: the engine quotes at booking and settles on completion.',
      ),
    ).toBeVisible();
    await expect(wizard.getByText(/Nothing is committed here/)).toBeVisible();
    const steps = wizard.getByRole('list', { name: 'Steps' });
    for (const step of ['Field', 'Service', 'Week']) {
      await expect(steps.getByText(new RegExp(`${step}$`))).toBeVisible();
    }
  });

  test('The quote curve, peak week and remaining capacity are visible before choosing a week.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Quote comparison')).toBeVisible();
    await expect(
      office.getByText(/Next 8 quoted weeks per service/),
    ).toBeVisible();
    await expect(
      office.getByText(/cheapest week highlighted/),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Left' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Capacity left' }),
    ).toBeVisible();
    // Engine authority: the published market terms are an 8-week horizon, a
    // 25% cancellation and the 3,500c/acre combine base rate.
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
              weeks: readonly {
                baseRateCents: number;
                quotedRateCentsPerAcre?: number;
              }[];
            }[];
          }
        | undefined;
      expect(details?.weekCount, 'eight quoted weeks').toBe(8);
      expect(details?.cancellationPct).toBe(25);
      const combine = details?.quotes?.find(
        (quote) => quote.service === 'combine_harvest',
      );
      expect(combine?.weeks[0]?.baseRateCents).toBe(3500);
      expect(
        combine?.weeks[0]?.quotedRateCentsPerAcre,
        'the rate is published per acre',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the peak-week marker only renders when peak week falls inside the first 8 quoted weeks; at the start of the run the marked peak week is not in view',
    );
    await expect(office.getByText('peak', { exact: true }).first()).toBeVisible();
  });

  test('The total cost and cancellation penalty are previewed before confirming either action.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText('Crew cost', { exact: true })).toBeVisible();
    await expect(
      wizard.getByText(/Cancelling a booked window collects the documented 25% penalty/),
    ).toBeVisible();
  });

  test('The harvest only settles on a mature stand and the player sees grain delivered.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Contractor services')).toBeVisible();
    test.fail(
      true,
      'gap: the contractor desk has no stand-maturity panel and no settlement view showing grain delivered - standStage is projected for bookings but never drawn, so a student can book a field that cannot settle; results CH-01: the booked Night harvest omits contractorCombine and grainHandling, so moisture loss, shatter, rotor loss, cracked grain and dockage are zero on the booked path while the immediate path pays them',
    );
    await expect(office.getByText(/Waiting for maturity/)).toBeVisible();
  });

  test('The ledger posts once and the settlement reconciles cost with grain value.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(office.getByText('Bookings')).toBeVisible();
    test.fail(
      true,
      'gap: no settlement card reconciles the crew cost with the grain value delivered - "Quote vs settled" is a two-word status plus hint rows, and the desk stops at the booking record; CH-10 adds that the booked settlement persists no work order, only a notice and field/inventory deltas',
    );
    await expect(office.getByText(/was it worth it\?/i)).toBeVisible();
  });

  test('Standing changes (+2/−3) and the capacity multiplier are explained.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByText(/never adds crew-days/),
    ).toBeVisible();
    await expect(office.getByText(/0\.8× at 0, 1\.0× at 50, 1\.2× at 100/)).toBeVisible();
    test.fail(
      true,
      'gap: the standing deltas for honouring (+2) and cancelling (−3) a booking are not published - the desk literally says "Standing delta per booking: not published", so the reputation loop cannot be taught',
    );
    await expect(office.getByText(/Honouring a booking: \+2 standing/)).toBeVisible();
  });

  test('Every refusal names the cause and a next valid action.', async ({
    page,
  }) => {
    const office = await openContractors(page);
    await expect(
      office.getByRole('button', { name: 'Book Combine' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a service that cannot be booked is only a disabled button with a title tooltip; no visible refusal names the cause and the next valid action - CH-02 means immediate hires never draw the crew-day pool, so a refusal cannot even be reached from repeated immediate use',
    );
    await expect(office.getByText(/Fully booked/)).toBeVisible();
  });

  test('Peak-week scarcity is a lesson, not a dead end.', async ({ page }) => {
    const { office, wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    await expect(wizard.getByText(/% left/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the contractor desk lists weeks and rates but has no peak-week lesson card and no "best booked early" guidance',
    );
    await expect(office.getByText(/best booked early/i)).toBeVisible();
  });

  test('Field, week and offer are pickered or bounded with units and defaults; crew-days are derived rather than typed.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await expect(wizard.getByText(/Pick the field the crew will work/)).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick the custom service/)).toBeVisible();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    await expect(wizard.getByText(/% left/).first()).toBeVisible();
    await expect(wizard.getByText(/\/ac$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the guided wizard stops before the offer; the offer rate is only an input on the raw hire_contractor action form',
    );
    await expect(wizard.getByLabel(/offer/i)).toBeVisible();
  });

  test('Booking ends in an in-dialog receipt with the locked cost and penalty; settlement ends with the actuals posted once.', async ({
    page,
  }) => {
    const { wizard } = await openPreview(page);
    await expect(wizard.getByText(/25% penalty/)).toBeVisible();
    test.fail(
      true,
      'gap: the wizard has no booking receipt with a locked cost, and no settlement receipt posts the actuals once',
    );
    await expect(wizard.getByText(/locked cost/i)).toBeVisible();
  });

  test('Unavailable weeks are disabled with the crew-day count and owner attribution, never a bare disabled control.', async ({
    page,
  }) => {
    const { wizard } = await openWizard(page);
    await wizard.getByRole('button', { name: 'Review' }).click();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(wizard.getByText(/Pick a crew week/)).toBeVisible();
    test.fail(
      true,
      'gap: week rows are never disabled and carry no owner attribution - a tight week is just a low "% left" number',
    );
    await expect(wizard.getByText(/booked by/i)).toBeVisible();
  });

  test('Estimates are labelled until settlement, and an immature stand reads "waiting", not "ready".', async ({
    page,
  }) => {
    const { office, wizard } = await openWizard(page);
    await expect(
      wizard.getByText(/Estimate only: the engine quotes at booking and settles on completion\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no stand-maturity state is shown anywhere on the contractor desk, so an immature stand cannot read "waiting"',
    );
    await expect(office.getByText(/Waiting for maturity/)).toBeVisible();
  });

  test('At 360 px the booking dialog and quote table do not overflow, and axe is clean with the booking dialog open.', async ({
    page,
  }) => {
    await openWizard(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
