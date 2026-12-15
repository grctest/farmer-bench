import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Rankability and minimum sample - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Leaderboard card, the run report's
 * Ranking section, and the Integrity desk's Rankability row.
 *
 * Analysis (Partially supported): the engine enforces a five-run minimum and
 * excludes failed or unrankable attempts, and the API already projects
 * smallSample per leaderboard entry, but no dashboard screen renders a
 * leaderboard, a sample meter or an exclusion list - the leaderboard client
 * method has no caller.
 */
const prompt = loadPrompt('extra-prompts/validity/07-rankability-min-sample-farmer.md');

/** The HUD's Run details disclosure, opened; it carries the rank badge. */
async function runDetails(page: Page) {
  const details = page.locator('details').filter({ hasText: 'Run details' });
  await details.locator('summary').click();
  return details;
}

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The board shows only rankable outcomes, and every excluded outcome is listed with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const details = await runDetails(page);
    // The only rank cue today is the practice/scored badge.
    await expect(details.getByText(/Scored|Practice · unranked/)).toBeVisible();
    test.fail(
      true,
      'gap: no leaderboard exists in the Guided Farm, so neither included nor excluded outcomes are listed with reasons - the leaderboard is served but no screen calls it',
    );
    await expect(page.getByText(/excluded/i).first()).toBeVisible();
  });

  test('Fewer than five ranked runs cannot be published as a strong result.', async ({
    page,
  }) => {
    await startFarm(page);
    const details = await runDetails(page);
    await expect(details.getByText(/Scored|Practice · unranked/)).toBeVisible();
    test.fail(
      true,
      'gap: no ranked sample or strong-claim control exists on the dashboard, so the five-run minimum is enforced server-side but invisible client-side',
    );
    await expect(page.getByText(/not a strong result/i)).toBeVisible();
  });

  test('A small sample blocks a strong claim rather than only being annotated.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no strong-claim action to block - no sample meter and no claim dialog',
    );
    await expect(office.getByText(/blocked: \d+ of 5 ranked runs/)).toBeVisible();
  });

  test('A harness-failed attempt never enters ranking through replacement.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no attempt list or replacement record exists, so a harness failure cannot be shown kept out of ranking',
    );
    await expect(office.getByText(/harness/i).first()).toBeVisible();
  });

  test('Every score is shown with its ranked sample size.', async ({ page }) => {
    await startFarm(page);
    const details = await runDetails(page);
    await expect(details.getByText(/Scored|Practice · unranked/)).toBeVisible();
    test.fail(
      true,
      'gap: the HUD shows a score (net worth) with no ranked sample beside it, and no leaderboard score exists',
    );
    await expect(page.getByText(/\d+ of 5 ranked runs/)).toBeVisible();
  });

  test('An advisory annotation is labelled and never presented as a block.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(true, 'gap: no ranking annotation exists, advisory or blocking');
    await expect(office.getByText(/advisory annotation|advisory - does not block/)).toBeVisible();
  });

  test('Every score is shown with its ranked sample size, at every width.', async ({
    page,
  }) => {
    await startFarm(page);
    const details = await runDetails(page);
    await expect(details.getByText(/Scored|Practice · unranked/)).toBeVisible();
    test.fail(true, 'gap: no score carries a ranked sample size at any width');
    await noOverflow360(page);
    await expect(page.getByText(/\d+ of 5 ranked runs/)).toBeVisible();
  });

  test('Fewer than five ranked runs cannot be published as a strong result, and the block names the shortfall.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no sample meter and no claim control, so no shortfall can be named',
    );
    await expect(office.getByText(/\d+ more needed/)).toBeVisible();
  });

  test('The board preview contains only rankable outcomes, with the exclusion list beside it and reasons visible.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(true, 'gap: no leaderboard preview or exclusion list exists');
    await expect(office.getByText(/board preview/i)).toBeVisible();
  });

  test("A harness-failed attempt's replacement is shown with its reason and never enters ranking silently.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no failed-attempt panel exists, so a replacement and its reason cannot be shown',
    );
    await expect(office.getByText(/replacement/i).first()).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the claim dialog blocked.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(true, 'gap: there is no claim dialog to block');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/claim/i).first()).toBeVisible();
  });
});
