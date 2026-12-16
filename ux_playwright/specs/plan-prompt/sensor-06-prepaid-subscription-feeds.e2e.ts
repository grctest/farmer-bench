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
 *
 * Results (prompt_results/entity-readiness/information/prepaid-subscriptions):
 * ready for technical support (Fully functional), economics not demonstrated;
 * findings 0 high, 0 medium, 6 low - PS-01 the expiry transition is silent,
 * PS-02 the invariant bounds but does not pin catalog terms, PS-05 the
 * advisory_desk fee waiver is vacuous. The four 365-day feeds are 24,000c,
 * 18,000c, 42,000c and 60,000c with bands 0.65, 0.6, 0.65 and 0.55.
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
      'gap: PS-05 (Low) and stage-1 - the shelf lists plans by machine id with no name or promise, and no read shows a waived fee or shorter lag after a purchase; the catalog is market_news 24,000c/0.65/1d, weather_premium 18,000c/0.6/0d, agronomy_service 42,000c/0.65/1d and advisory_desk 60,000c/0.55/0d, whose covered lender and dealer fees are already 0',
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
      'gap: stage-3 (Fully functional) - no subscription is active, so no source is marked covered and no read shows the improved versus unchanged band; the engine already scopes noise by covered source id and kind, and get_subscriptions publishes per-source multipliers, but the "covered" badge reflects any active subscription, not which feed covers which source',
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
      'gap: stage-2 - the duplicate refusal ("You already have this feed until day X.") is never rendered, and no active record is shown to compare against; the engine already refuses ALREADY_ACTIVE before any mutation',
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
      'gap: PS-01 (Low) and PS-06 (Low) - no subscription is active, so no expiry day is shown, the renewal banner never appears and there is no named Renew verb; the expiry transition is silent, and the purchase result and persisted expiry differ by one day',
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
      'gap: stage-5 - the active row shows term and expiry but no renewal or before/after comparison, so nothing states that an expired term is not reused; the engine does prune expired records and creates a fresh 365-day term',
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
      'gap: stage-4 - nothing on the desk states that a feed changes fee, lag and band rather than the underlying facts; the advice result already publishes only the observation ± band and never hidden truth',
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
      'gap: PS-02 (Low) - no subscription row with its term, expiry day and days left is rendered, so persistence across the year boundary cannot be seen; the invariant bounds record terms but never pins them to the catalog, so a tampered save passes',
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
      'gap: stage-1 - no read receipt exists, the shelf titles feeds by machine id (titleCase(plan.id)), and the expiry banner names them by raw id instead of their names; the catalog names and promises never reach the card',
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
      'gap: PS-03 (Low) - the advice source is a free-text input, not a picker, and no fee, lag or band with the coverage applied is shown before sending; the boundary also accepts a noiseMultiplier argument that the handler silently ignores',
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
      'gap: stage-3 - the matrix maps sensors to fields only; no source-by-feed coverage matrix exists and no read shows covered versus uncovered fee and lag, even though the engine already waives the fee and reduces lag only for covered source ids',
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
      'gap: PS-06 (Low) - the shelf shows each plan’s price and duration but no expiry day or days left, and the active strip has no term bar; the purchase result and the persisted inclusive expiry disagree by one day',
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
      'gap: PS-01 (Low) - no expired subscription state, renewal action or term-reuse guard is rendered; an expired feed simply disappears from the active list with no notice',
    );
    await expect(office.getByText(/expired/i).first()).toBeVisible();
  });
});
