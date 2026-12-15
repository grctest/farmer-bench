import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Postharvest lines - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Holdings -> Packhouse card; Harvest -> "Send
 * to packhouse" action; Inbox "Fresh lot - 7-day window"; Plan-queue "Wash and
 * pack lot" / "Cool lot" / "Grade lot"; suggestion "A graded lot sells for
 * more"; sale card showing grade premium.
 *
 * Analysis (Partially supported): the four postharvest lines exist with an
 * 8-line cap, the Processing desk has a Packhouse card with per-line capacity,
 * a text pipeline, a bottleneck warning, a current-grade ladder and an
 * expired-lot salvage path, but there is no grade in/out preview, no build or
 * line-picker surface, no Guided Farm hook, and the "7-day window" the prompt
 * treats as the central urgency is in the engine the graded lot's shelf life,
 * which the card itself says is not a processing window.
 */
const prompt = loadPrompt('plan-prompt/processing-06-postharvest-lines.md');

/** Open the Processing desk, where the packhouse card lives. */
async function processing(page: Page) {
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Packhouse', { exact: true })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can take a fresh lot through the whole chain and sell it without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    // The four-step pipeline is named, and the card is honest that nothing is installed.
    await expect(office.getByText(/Harvest -> Wash\/Pack -> Cool -> Grade/)).toBeVisible();
    await expect(office.getByText(/No packhouse lines are installed/)).toBeVisible();
    test.fail(
      true,
      'gap: no packhouse line exists and no fresh lot can enter the chain, so the wash -> cool -> grade -> sell path cannot be run',
    );
    await expect(office.getByText(/No fresh lots/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The four lines are distinct and capped at 8 total.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await expect(office.getByText(/No packhouse lines are installed/)).toBeVisible();
    test.fail(
      true,
      'gap: no postharvest line is built, so the four line types and the 8-line cap badge are not shown - the empty card names only wash/pack, cooler and grader',
    );
    await expect(office.getByText(/Packhouse lines: \d+ of 8/)).toBeVisible();
  });

  test('The 7-day window is visible at every step and is not confused with shelf life.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the "7-day window" the prompt means does not exist - the 7 days is the graded lot\'s shelf life (postharvest.ts:181-186) and the card itself says it is not a processing window; no lot is projected to show a per-step countdown',
    );
    await expect(
      page.getByText(/processing window, not shelf life/i),
    ).toBeVisible();
  });

  test('The preview shows grade change, cost and sale-price delta.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no process dialog can be opened without a fresh lot, and no surface shows a grade in -> out pair, cost or sale-price delta - the tool returns only figures after the run',
    );
    await expect(office.getByText(/grade in .* grade out/i)).toBeVisible();
  });

  test('Cooling preserves grade rather than silently degrading it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    // The card teaches the rule even before a cooler exists.
    await expect(office.getByText(/Cooling preserves grade/)).toBeVisible();
    test.fail(
      true,
      'gap: no cooling step runs, so the prevented decay is never shown as a number and no "no quality lost this step" result exists',
    );
    await expect(office.getByText(/no quality lost this step/i)).toBeVisible();
  });

  test('An expired window is reported and recoverable.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no lot can expire from the fresh chain, so no expired-window report and salvage offer exists',
    );
    await expect(page.getByText(/no longer be cooled or graded/i)).toBeVisible();
  });

  test('The sale price is grade-dependent and read-only.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no graded lot exists to sell and no grade-dependent price board is shown - lots funnel to the generic direct sale',
    );
    await expect(page.getByText(/price by grade|grade-dependent/i)).toBeVisible();
  });

  test("The AI cockpit can trace each lot's steps and the premium earned.", async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('link', { name: 'AI', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Mission control' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the AI cockpit only configures model runs; there is no postharvest lot trace in the Guided Farm and producing one needs a model run',
    );
    await expect(
      page.getByRole('region', { name: /decision trace/i }),
    ).toBeVisible();
  });

  test('The process dialog previews grade in -> grade out, capacity, days consumed, cost and the estimated sale-price delta before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no process dialog exists without a fresh lot - the preview block is never shown and the grade before processing is deliberately not published',
    );
    await expect(office.getByText(/estimated sale-price delta/i)).toBeVisible();
  });

  test('Lot and line pickers replace free-text ids; a busy or unbuilt line states its reason instead of disappearing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no lot or line picker exists - the batch wizard enumerates value-added lines only, so a postharvest line is never a first-class choice and an unbuilt line has no reason row',
    );
    await expect(office.getByRole('combobox', { name: /line/i })).toBeVisible();
  });

  test("Every step ends in an in-dialog receipt with the lot's new position and a next step, in the same shell as the packhouse card.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    test.fail(
      true,
      'gap: no step can be run, so no in-dialog receipt with the lot position and a next step exists',
    );
    await expect(office.getByRole('button', { name: 'Next step' })).toBeVisible();
  });

  test('At 360 px the pipeline has no horizontal overflow, targets are 44 px, axe is clean, and a test names the "processing window, not shelf life" label.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the per-lot pipeline is a sentence without lines, and the "processing window, not shelf life" label does not exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByText(/processing window, not shelf life/i),
    ).toBeVisible();
  });

  test('A lot missing its harvest day shows "window unknown", never 0 days left.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no lot chip exists to carry a window, so a missing harvest day is never shown as "window unknown"',
    );
    await expect(page.getByText(/window unknown/i)).toBeVisible();
  });
});
