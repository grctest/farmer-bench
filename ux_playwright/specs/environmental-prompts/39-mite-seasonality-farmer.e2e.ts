import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Mite-seasonality farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Mite board, the treatment
 * planner, the withdrawal calendar and the honey lot list. Journal alerts when
 * the load crosses the action guide and when a withdrawal ends.
 *
 * Analysis (Partially supported): the engine models seasonal Varroa growth, a
 * health-damage gate, treatment efficacy, a 42-day treatment plus 14-day
 * withdrawal, forced-treatment condemnation and standing loss, and the Apiary
 * desk shows the mite load with its season multiplier and withdrawal chips, but
 * there is no mite board, trend line, treatment planner, forced-treatment
 * confirm, withdrawal calendar or honey lot-status list.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/mite-seasonality-farmer):
 * verdict PARTIAL; findings 0 high, 3 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/39-mite-seasonality-farmer.md');

/** The Apiary desk region inside the Farm office, optionally on one tab. */
async function openApiary(page: Page, tab?: string): Promise<Locator> {
  await openOffice(page, 'Apiary');
  const apiary = page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('region', { name: 'Apiary desk' });
  await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
  if (tab !== undefined) {
    await apiary.getByRole('tab', { name: tab, exact: true }).click();
  }
  return apiary;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The mite board shows load, season band and the action guide.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    // Supported today: the withdrawal summary and the hive mite fact line.
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    await expect(
      apiary.getByText(/No hives yet\. Place a hive near bloom to start a forage record\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mite board; a hive detail can print a mite count with a season multiplier, but no season band, action guide or trend is shown - F39-03 leaves predictedThresholdDay a permanent null, and F39-02 gives the season peak no documented day basis',
    );
    await expect(apiary.getByText(/action guide/i)).toBeVisible();
  });

  test('Mite growth visibly varies with the brood-rearing season.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no mite trend exists; the season multiplier is a one-off number beside the load with no brood-rearing band or curve - results stage 2 confirms growth is genuinely seasonal (Gaussian brood curve, winter floor 0.08, thermal term), but F39-02 finds VARROA_BROOD_PEAK_DAY = 190 consumed as a raw run day (September 6) with no documented basis',
    );
    await expect(apiary.getByText(/brood[- ]rearing/i)).toBeVisible();
  });

  test('Treatment reduces mites and starts a withdrawal.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    test.fail(
      true,
      'gap: a withdrawal count is published but there is no treatment form or receipt showing mites before/after and the withdrawal it starts; F39-01 shows growth is not suppressed during the 42-day treatment, so a peak-season treatment can end above its start despite the advertised 83%/92% efficacy',
    );
    await expect(apiary.getByText(/mites .*(before|after)/i)).toBeVisible();
  });

  test('Forced treatment previews condemned lots and the standing hit.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no forced-treatment path, so no condemned-lot preview and no standing hit is shown - results stage 4 has the engine condemn the stored honey and dock 5 standing points, but only after the call',
    );
    await expect(apiary.getByText(/condemned/i)).toBeVisible();
  });

  test('Condemned lots cannot be sold; clean lots settle.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no honey lot list and no sale action, so a condemned lot can neither be seen nor blocked; results stage 6 confirms apiarySaleBlocked really gates every honey outlet, but the hold is apiary-wide rather than lot-scoped',
    );
    await expect(apiary.getByText(/in withdrawal until/i)).toBeVisible();
    await expect(apiary.getByRole('button', { name: /sell/i }).first()).toBeDisabled();
  });

  test('Uncontrolled mites reduce colony strength and honey.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: mite load, colony health and honey are separate facts with no attribution line connecting an untreated load to strength or honey loss - results stage 5 confirms the engine already debits 0.5 health per tick above the 50% gate, multiplies honey by health and adds 0.25 * miteShare to winter loss',
    );
    await expect(apiary.getByText(/mites.*(strength|honey)/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on a player surface; the planner shows efficacy, withdrawal and lots at risk before commitment, and treatment ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the hive card prints the raw colonyId in monospace, and there is no treatment planner showing efficacy, withdrawal and lots at risk with a receipt; F39-01 makes the reported post-treatment level optimistic and F39-05 finds get_bee_treatment_guard does not exist as a read',
    );
    await expect(apiary.getByText(/lots at risk/i)).toBeVisible();
  });

  test('Treatment days and withdrawal days are bounded numbers with dates, the mite load is labelled a sampled estimate, and a hive without a sample reads "no sample this week", never zero mites.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    test.fail(
      true,
      'gap: the mite figure is a bare number (with a season multiplier) with no "sampled estimate" label, and an unsampled hive omits the row instead of reading "no sample this week"; F39-05 also finds no single pre-flight guard read for treatment days and withdrawal end',
    );
    await expect(apiary.getByText(/sampled estimate/i)).toBeVisible();
    await expect(apiary.getByText(/no sample this week/i)).toBeVisible();
  });

  test('The forced-treatment dialog requires the typed confirm, cannot be submitted while the text mismatches, and returns focus on cancel.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no forced-treatment dialog, typed confirm or focus-return behaviour',
    );
    await expect(apiary.getByLabel(/type .* to confirm/i)).toBeVisible();
  });

  test('The mite board, planner and lot list have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither a mite board, a planner nor a lot list exists; only the Apiary desk could be measured',
    );
    await expect(page.getByRole('region', { name: /mite board/i })).toBeVisible();
  });

  test("A test names the behaviour: treating raises the withdrawal timer and flags the lots, and a condemned lot's sale button is disabled with its reason.", async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no treat action and no lot sale button, so the withdrawal timer and the condemned-lot block cannot be exercised; F39-01 also means the withdrawal the timer and lot flags belong to can be undone by growth during treatment',
    );
    await expect(apiary.getByRole('button', { name: /sell/i }).first()).toBeDisabled();
  });
});
