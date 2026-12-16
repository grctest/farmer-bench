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
 * Weather livestock sale logistics farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk pickup card, the Sale wizard
 * and its ticket, the Weather strip, Pickup event cards, and the season recap.
 *
 * Analysis (Partially supported): livestock sales, processor pickups,
 * weather-driven misses, discounts and a processor reputation hit are real
 * engine behaviour, and a generic sale wizard with an itemised quote exists,
 * but the pickup risk the engine publishes is never shown, the pickup day is a
 * bare number, and no livestock pickup card, reschedule dialog or weather-aware
 * ticket exists.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/weather-livestock-sale-logistics-farmer):
 * Partially ready - weather forces misses that cut and reschedule the payment,
 * but the cut is never written off against the receivable; findings 1 high,
 * 1 medium, 6 low (SL-01..SL-08).
 */
const prompt = loadPrompt('environmental-prompts/29-weather-livestock-sale-logistics-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The pickup card shows the weather risk for each pickup day as a labeled forecast.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    // Results layer: pickup risk and the due day are published on the herd read.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_herd_status' },
      ]);
      expect(status.ok).toBe(true);
      expect(
        JSON.stringify(status),
        'the herd read publishes pickup risk and the due day',
      ).toMatch(/processorPickup|pickup/i);
    });
    test.fail(
      true,
      'gap: there is no pickup card and no pickup risk strip - processorPickupRisk and processorPickupDue are computed but unread, and pickupDay is a bare 1-365 number input (SL-03: the band reads actual future weather, not the forecast; SL-02: no reschedule action exists)',
    );
    await expect(office.getByText(/pickup risk/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The sale preview shows the net and every discount with its cause before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await page.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      page.getByRole('heading', { name: /^Sell / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale estimate itemises grade, standing, moisture, dockage and the engine haircut, but no weather-driven discount row (heat shrink, rain delay, welfare refusal) with its cause appears (SL-01: the miss discount never posts a loss)',
    );
    await expect(page.getByText(/delay discount|heat shrink/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A missed pickup explains its cause and offers a reschedule with cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine posts PROCESSOR_PICKUP_MISSED with reason and penalty, but no card shows it, no recovery action exists and there is no reschedule verb for the processing receivable (SL-01: the cut is never written off; SL-07: the notice names no enabling tool)',
    );
    await expect(office.getByText(/holding cost/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The receipt matches the preview row for row.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the herd sale ends in a generic action receipt, not a ticket reconciled row by row with its preview - only the grain wizard pairs a preview with SettlementTicket (SL-05: weight is silently ignored, so a preview cannot be trusted row for row)',
    );
    await expect(
      office.getByText(/row for row|matches the preview/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Species, lot, channel, quantity and reschedule date are pickers; no lot or channel id is typed or shown as a label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await page.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      page.getByRole('heading', { name: /^Sell / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wizard picks a lot and channel but shows the raw lot id as its option label, and there is no reschedule date picker at all (SL-04: pickupDay is validated against day-of-year only)',
    );
    await expect(page.getByLabel(/reschedule date/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Review shows net, every discount with its cause and the pickup-day weather risk before confirm, and the ticket repeats the rows.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await page.getByRole('button', { name: 'Guided sale' }).click();
    await expect(
      page.getByRole('heading', { name: /^Sell / }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Review shows the estimate rows and net, but no pickup-day weather risk and no weather-driven discount with its cause; the ticket repeats no such rows (SL-03: the risk band is not the forecast the agent acts on)',
    );
    await expect(page.getByText(/pickup-day|pickup day/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("A reschedule previews the holding cost and both dates' risk side by side.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: there is no reschedule dialog, so no holding cost and no side-by-side risk for the old and new pickup dates (SL-02: no pre-emptive reschedule or cancel; SL-08: a delay has no holding cost because head is removed at booking)",
    );
    await expect(office.getByText(/holding cost/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The Market desk and sale wizard at 360 px have no horizontal overflow, and confirm and reschedule are 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard has no reschedule control, so its 44 px target cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: /reschedule/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Axe reports no serious or critical violations with the sale wizard open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Inventory', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the sale wizard is an inline section with no pickup or discount ticket, so axe cannot be run against the promised surface',
    );
    await page.getByRole('button', { name: 'Guided sale' }).click();
    await axeClean(page);
    await expect(
      page.getByRole('region', { name: /pickup/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
