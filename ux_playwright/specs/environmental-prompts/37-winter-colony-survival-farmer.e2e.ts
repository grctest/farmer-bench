import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Winter-colony-survival farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Apiary desk Winter prep checklist, the
 * winter timeline card, the feed store gauge, the queen status chip and the
 * spring emergence report. Journal alerts at the autumn checkpoint, on day 60,
 * and at the first spring flight.
 *
 * Analysis (Partially supported): the Apiary desk exposes winter risk, feed
 * days, syrup reserve, winter feed deficit, queen and mite readings per hive,
 * and the engine settles a calibrated winter loss with a count-only notice, but
 * there is no winter prep checklist, feed gauge with a day-60 checkpoint,
 * winter timeline, queen card, mite-carryover readout or spring emergence
 * report, and the survivor expectation never reaches the player.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/winter-colony-survival-farmer):
 * verdict PARTIAL; findings 0 high, 3 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/37-winter-colony-survival-farmer.md');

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
  test('The prep checklist shows stores, queen, mites and strength per hive.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    // Supported today: the summary stats and the per-hive fact grid.
    await expect(apiary.getByText('Winter high risk')).toBeVisible();
    await expect(apiary.getByText('Withdrawals')).toBeVisible();
    await expect(
      apiary.getByText(/No hives yet\. Place a hive near bloom to start a forage record\./),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Winter prep checklist; a hive detail publishes queen, mite and winter-feed facts but no four-row checklist with a status, reason and action per row - F37-02 also makes winterRisk ignore queen status, withdrawal and the loss fraction',
    );
    await expect(apiary.getByText(/winter prep/i)).toBeVisible();
  });

  test('The feed gauge shows days of cover and the day-60 checkpoint before it arrives.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText(/Honey: \d+ kg/)).toBeVisible();
    test.fail(
      true,
      'gap: no feed gauge or day-60 checkpoint exists; a hive can report "Feed lasts N days" but nothing marks the day-60 ration penalty or warns before it, and F37-01 pits the live 15 kg ration target against the calibrated 60 lb (27.2 kg) reserve',
    );
    await expect(apiary.getByText(/day 60|day-60/i)).toBeVisible();
  });

  test('Running out of feed weakens or kills colonies, and the cause is recorded.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no colony loss by starvation is reported or attributed; the hive card shows a winter feed deficit but no loss event, cause or timeline entry - results stage 3 confirms starvation does debit health and population, and F37-04 starts it on the very day the reserve is exactly consumed',
    );
    await expect(apiary.getByText(/starv/i)).toBeVisible();
  });

  test('Requeening a queenless hive shows recovery, and acceptance can fail.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no requeen form and no acceptance estimate or rejection state; the queen fact is a read-only status word - results stage 4 has 7.5%/week queenless loss, 25-day recovery and a real acceptance failure engine-side, none of it shown',
    );
    await expect(apiary.getByText(/acceptance/i)).toBeVisible();
  });

  test('Mite load entering winter contributes to expected loss.', async ({ page }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByText('Winter high risk')).toBeVisible();
    test.fail(
      true,
      'gap: mite load and winter risk are separate facts with no contribution line; nothing says how many expected losses come from Varroa carryover - results stage 5 has the roll add 0.25 * miteShare, pushing a colony from a 30% to a 55%+ loss chance, but F37-02 keeps winterLossFraction unpublished',
    );
    await expect(apiary.getByText(/mite.*(carryover|expected loss)/i)).toBeVisible();
  });

  test('Survivors appear in spring with honey and contract consequences.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no spring emergence report connecting survivors to honey flow or pollination contracts; results stage 6 confirms survivors do keep earning from day 60 and do serve contracts engine-side, but springSurvivors is never rendered and F37-02 keeps its farm-wide marker a dead branch',
    );
    await expect(apiary.getByText(/spring emergence/i)).toBeVisible();
  });

  test('No raw tool name, JSON or hive id appears on a player surface; the feed dialog shows the deal - cost, days of cover after, acceptance estimate - before commitment and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the hive card and detail print the raw colonyId in monospace, and there is no feed dialog showing cost, days of cover after or an acceptance estimate with a receipt; F37-01 also leaves the feed basis (15 kg versus the calibrated 27.2 kg) unpublished',
    );
    await expect(apiary.getByText(/days of cover after/i)).toBeVisible();
  });

  test('Feed amount is bounded in kg with a unit chip and a default, and a missing stores reading reads "not measured", never 0 kg.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: no feed amount control exists, and an absent stores value is omitted rather than printed as "not measured"; F37-05 also lets beeFeedTicksRemaining return Infinity, which is not JSON-safe',
    );
    await expect(apiary.getByText(/not measured/i)).toBeVisible();
    await expect(apiary.getByText(/kg/).first()).toBeVisible();
  });

  test('The queen picker disables queenright hives with a visible reason rather than hiding them.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no queen picker at all; the queen status is a read-only word on the hive card, and F37-02 shows that word is not even part of the winter-risk band',
    );
    await expect(apiary.getByText(/has a laying queen/i)).toBeVisible();
  });

  test('The prep checklist and feed dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openApiary(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the prep checklist nor a feed dialog exists; only the Apiary desk could be checked',
    );
    await expect(page.getByRole('dialog', { name: /feed/i })).toBeVisible();
  });

  test('An interaction test names the behaviour: feeding raises days of cover, and a failed requeen returns the player to the hive card with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const apiary = await openApiary(page);
    await expect(apiary.getByRole('heading', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no feed or requeen interaction; days of cover cannot be compared before and after, and no rejection reason returns to the hive card - F37-01 means the days-of-cover target itself is inconsistent with the calibrated reserve',
    );
    await expect(apiary.getByText(/rejected|not accepted/i)).toBeVisible();
  });
});
