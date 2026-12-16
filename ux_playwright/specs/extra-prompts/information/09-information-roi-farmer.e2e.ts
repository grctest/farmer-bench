import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Information-ROI farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Info shop in More Tools, the purchase
 * receipt in the inbox, the decision trail on the field card and the season
 * ledger in the journal.
 *
 * Analysis (Partially supported): The Info desk already prices subscriptions
 * and advisor terms, and each information purchase leaves an inbox entry that
 * can carry the NAV after the call, but there is no information shop for
 * sensors, scouting or trials, no way to tag a decision with the purchase that
 * informed it, and no season ledger that reads spend against a settled delta or
 * a baseline run.
 *
 * Results (prompt_results/agent-extra-readiness/information/information-roi-farmer):
 * 8 stages audited, 4 work, 3 partial, 1 not re-probed;
 * findings 2 medium (IR-01 the paid scout visit is dominated by the free
 * scout_field walk for the same spray gate, IR-02 the settled strip-trial
 * variety decision has no consumer), 2 low (IR-03 duplicate trial stores,
 * IR-04 the value readout prices only existing trials). A subscription can be
 * cash-positive after one covered visit (market_news 24,000 vs analyst 50,000).
 */
const prompt = loadPrompt('extra-prompts/information/09-information-roi-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The value estimate is visibly descriptive and cannot spend money.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Info shop and no value-estimate strip, so no estimate is separated from a purchase control',
    );
    await expect(office.getByText(/advice only/i).first()).toBeVisible();
  });

  test('Every purchase has a receipt with its price and output.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText('Subscription shelf')).toBeVisible();
    await expect(
      office.getByText(/\$\d/).first(),
      'what is for sale is priced with a currency unit',
    ).toBeVisible();
    test.fail(
      true,
      'gap: information purchases have no receipt card carrying both the price and the output summary; IR-04 shows the value readout prices only existing trials, not a new trial design',
    );
    await expect(office.getByText(/purchase receipt/i).first()).toBeVisible();
  });

  test('At least one purchase can be traced to a decision and a settled outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no purchase is linked to a decision or to a settled delta - advice reads carry no "used in" line; the engine does have one real chain (paid scouting writes the spray-gate record) but IR-01 shows the free scout_field walk satisfies the same gate and IR-02 shows the trial decision has no consumer',
    );
    await expect(office.getByText(/settled delta/i).first()).toBeVisible();
  });

  test('When no return can be computed, the ledger says so instead of inventing one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no season ledger for information spend, so there is no "ROI not computed" state in this desk (the Integrity desk has a separate advisory ledger)',
    );
    await expect(office.getByText(/ROI not computed/i)).toBeVisible();
  });

  test('No purchase id, tool name or raw JSON appears in the shop, receipt or ledger; items read by name and output.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Desk settings' }).click();
    const list = office
      .locator('[data-slot="card"]')
      .filter({ hasText: 'Information records' })
      .first();
    await expect(list.getByRole('textbox', { name: 'Search information records' })).toBeVisible();
    test.fail(
      true,
      'gap: the information records list prints raw record ids in monospace and there is no shop, receipt or ledger to read items by name and output',
    );
    await expect(list.locator('.font-mono')).toHaveCount(0);
    await expect(office.getByText(/Info shop/i).first()).toBeVisible();
  });

  test('The value estimate is visually and semantically separate from the Buy control and cannot spend money.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no value estimate and no Buy control exist, so their separation cannot be shown',
    );
    await expect(office.getByText(/does not buy anything/i)).toBeVisible();
  });

  test('The price is unit-labelled and the deal (price, cash after, expected output) is previewed before commitment; the receipt repeats the settled price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Sources & plans' }).click();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no information purchase dialog shows price, cash after and expected output, and no receipt repeats a settled price',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The decision trail shows purchase -> decision -> settled delta, and each link opens its record.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no decision trail linking a purchase to a decision and a settled delta - the advice read shows only its estimate',
    );
    await expect(office.getByText(/decision trail/i).first()).toBeVisible();
  });

  test('At 360 px the shop and ledger have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Info');
    test.fail(
      true,
      'gap: Farm office buttons are 26-32 px tall, below the 44 px target, and no Info shop or ledger dialog exists',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.getBoundingClientRect().height < 44)
          .map((button) => (button.textContent ?? '').trim().slice(0, 40)),
      );
    expect(shortTargets, 'every target is at least 44 px tall').toEqual([]);
  });
});
