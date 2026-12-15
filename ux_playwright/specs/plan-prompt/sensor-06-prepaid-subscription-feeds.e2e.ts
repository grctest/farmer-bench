import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Prepaid information feeds - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Information card in the Shop suggestions
 * and in the plan queue when advice is being paid for repeatedly; an
 * active-subscriptions strip with expiry countdowns; coverage badges on advice
 * reads; a renewal nudge before expiry.
 *
 * Analysis (Partially supported): the four feeds are published and a feed can
 * be bought, listed with its term and days left, and warned before expiry, but
 * the products are never compared as a set, no read receipt shows the waived
 * fee or shorter lag they exist to change, and the advice card prints the
 * catalog list price rather than what was charged.
 */
const prompt = loadPrompt('plan-prompt/sensor-06-prepaid-subscription-feeds.md');

/** Open the Info desk on the sensors and subscriptions tab. */
async function openSensors(page: Page): Promise<Locator> {
  await openOffice(page, 'Info');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: /Sources & plans/ }).click();
  await expect(office.getByText('My sensors')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare the four feeds, buy one and see its effect on a read, without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Subscription shelf' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the shelf lists plans by machine id with no name or promise, and no read shows a waived fee or shorter lag after a purchase',
    );
    await expect(office.getByText(/fee waived/i).first()).toBeVisible();
  });

  test('Coverage is source-scoped: covered reads improve, uncovered reads do not.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Source catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no subscription is active, so no source is marked covered and no read shows the improved versus unchanged band - the "covered" badge reflects any active subscription, not which feed covers which source',
    );
    await expect(office.getByText('covered', { exact: true }).first()).toBeVisible();
  });

  test('A duplicate active feed is refused without a second charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Subscription shelf' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the duplicate refusal ("You already have this feed until day X.") is never rendered, and no active record is shown to compare against',
    );
    await expect(office.getByText(/already have this feed/i)).toBeVisible();
  });

  test('The 365-day term and expiry day are visible, and the benefit stops at expiry with a renewal action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Your subscriptions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no subscription is active, so no expiry day is shown, the renewal banner never appears and there is no named Renew verb',
    );
    await expect(
      office.getByText(/Renew before covered reads lose/i),
    ).toBeVisible();
  });

  test('A prepaid term cannot be reused in a second season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Your subscriptions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the active row shows term and expiry but no renewal or before/after comparison, so nothing states that an expired term is not reused',
    );
    await expect(office.getByText(/cannot be reused/i)).toBeVisible();
  });

  test('A feed never discloses hidden truth - only fee, lag and band change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Source catalog' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: nothing on the desk states that a feed changes fee, lag and band rather than the underlying facts',
    );
    await expect(office.getByText(/does not change the truth/i)).toBeVisible();
  });

  test('The purchase posts once and the active record persists across the year boundary until expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Your subscriptions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no subscription row with its term, expiry day and days left is rendered, so persistence across the year boundary cannot be seen',
    );
    await expect(office.getByText(/days left/).first()).toBeVisible();
  });

  test('No raw tool name, JSON or feed id appears on the marketplace or read receipt; feeds are named in words with their covered sources.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: no read receipt exists, the shelf titles feeds by machine id (titleCase(plan.id)), and the expiry banner names them by raw id instead of their names',
    );
    await expect(page.getByText(/read receipt/i).first()).toBeVisible();
  });

  test('The advice source is a picker and every fee, lag and band is unit-labelled with the coverage applied visibly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: the advice source is a free-text input, not a picker, and no fee, lag or band with the coverage applied is shown before sending',
    );
    await expect(page.getByLabel(/source/i).first()).toBeVisible();
  });

  test('The coverage matrix marks covered and uncovered sources explicitly; an uncovered read keeps its standard fee and lag.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('table', { name: 'Sensor kinds covering each field' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the matrix maps sensors to fields only; no source-by-feed coverage matrix exists and no read shows covered versus uncovered fee and lag',
    );
    await expect(office.getByText(/uncovered/i).first()).toBeVisible();
  });

  test('The 365-day term, expiry day and days left are visible before purchase and on the active strip.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Subscription shelf' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the shelf shows each plan’s price and duration but no expiry day or days left, and the active strip has no term bar',
    );
    await expect(office.getByText(/expires day/i).first()).toBeVisible();
  });

  test('A test names the expiry behaviour: on the expiry day the benefit stops, the banner offers renewal, and the old term cannot be reused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Your subscriptions' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no expired subscription state, renewal action or term-reuse guard is rendered',
    );
    await expect(office.getByText(/expired/i).first()).toBeVisible();
  });
});
