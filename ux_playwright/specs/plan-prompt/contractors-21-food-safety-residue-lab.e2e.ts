import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Food-safety residue lab - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animal treatment card with a withdrawal
 * clock; milk tank card with a discard timer; Residue lab panel with "Test
 * required / not required", fee and fine; test result card; sale gate badge on
 * every market outlet; traceability chain (animal -> lot -> sale); apiary
 * block card.
 *
 * Analysis (Partially supported): the engine already enforces withdrawal
 * windows, per-lot residue gates, traceability, apiary holds, a $15 test fee
 * and a $300 fine, and the dashboard has withdrawal clocks, a shared sale-gate
 * banner across four outlets and a curated residue-test action, but there is
 * no residue lab panel, result card, traceability chain or apiary block card,
 * so the "checkpoint between looks fine and buyer will take it" is never
 * shown.
 */
const prompt = loadPrompt('plan-prompt/contractors-21-food-safety-residue-lab.md');

/** The Animals desk inside the Farm office. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** The herd page on one tab. */
async function herdTab(page: Page, tab: string): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: tab }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can treat an animal, see the withdrawal clock, wait, test and sell a clean lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    // The clock is published after treatment, in the herd's own words.
    await expect(office.getByText('Withdrawal clocks').first()).toBeVisible();
    test.fail(
      true,
      'gap: the clock is a dead end - there is no residue lab panel, no lot picker and no test path from it, so waiting, testing and selling clean cannot be played',
    );
    await expect(office.getByRole('button', { name: /Run test/ })).toBeVisible();
    await expect(office.getByText(/Test required/)).toBeVisible();
  });

  test('The milk-discard and meat-withdrawal windows are visible before and after treatment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    await expect(office.getByText('Withdrawal clocks').first()).toBeVisible();
    test.fail(
      true,
      'gap: after treatment the clock is in ticks/days with no discard hours, and before treatment there is no withdrawal preview in the care wizard - the earliest legal sale date is never shown',
    );
    await expect(office.getByText(/milk discard/i).first()).toBeVisible();
    await expect(office.getByText(/hours/i).first()).toBeVisible();
  });

  test('Selling during withdrawal or with a positive screen is refused, not silently accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' });
    // The gate is ordered and names the first block a sale would refuse on.
    await expect(gate).toBeVisible();
    await expect(
      gate.getByText(/Checks run in engine order/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the gate covers animal sales, but there is no positive-screen handling: no milk rejection, no quarantine and no disposal path in any outlet',
    );
    await expect(
      gate.getByText(/Blocked|Clear|Check|Not checked/).first(),
    ).toBeVisible();
    await expect(office.getByText(/Milk rejected/)).toBeVisible();
  });

  test('A positive screen rejects the milk, posts the fine and offers a disposal path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByRole('heading', { name: 'Animals' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no result card - a positive screen only returns result data to a generic settlement ticket, with no "Milk rejected", no fine line and no disposal action',
    );
    await expect(office.getByText(/Milk rejected/)).toBeVisible();
    await expect(office.getByRole('button', { name: /Dispose/ })).toBeVisible();
  });

  test('A missing traceability link blocks the sale and names the gap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' });
    await expect(gate).toBeVisible();
    test.fail(
      true,
      'gap: there is no traceability chain view; the gate admits traceability is published per saleable lot, not per herd, and the exact missing link is never named',
    );
    await expect(office.getByText(/Traceability incomplete/)).toBeVisible();
    await expect(office.getByText(/missing link|no treatment record/)).toBeVisible();
  });

  test('The apiary block prevents honey sales until resolved.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await office.getByRole('button', { name: 'Apiary', exact: true }).click();
    await expect(office.getByRole('region', { name: 'Apiary desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the Apiary desk renders hive needs only - there is no block card naming the unresolved colony, the honey gate is enforced in the harvest and market paths, and clear_honey_residue has no curated action',
    );
    await expect(office.getByText(/Honey sales blocked/)).toBeVisible();
  });

  test('Every sale outlet enforces the same gate.', async ({ page }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' });
    // One shared banner and vocabulary on the outlets that carry it.
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Sale gate', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: dairy, animals, florist and the grain wizard share the banner, but honey, meat and general market outlets show no gate badge with the same vocabulary',
    );
    await office.getByRole('button', { name: 'Apiary', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }),
    ).toBeVisible();
  });

  test('Test fees and fines post once and are inspectable in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' })).toBeVisible();
    test.fail(
      true,
      'gap: the $15 test fee and the fine have no card and no journal line - the fine posts to a fines account with no explanation of the amount or how to avoid it',
    );
    await expect(office.getByText(/test fee/i)).toBeVisible();
    await expect(office.getByText(/\$300/)).toBeVisible();
  });

  test('No raw tool name, status code or JSON appears on the lab; lot ids are always paired with a product name.', async ({
    page,
  }) => {
    await startFarm(page);
    await herdTab(page, 'Sell');
    test.fail(
      true,
      'gap: there is no lab; the sale gate prints "Next step: <tool name>" and lot ids are not paired with product names',
    );
    await plainLanguage(page);
  });

  test('The test form shows the fee and cash after before the charge, and the result lands in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' })).toBeVisible();
    test.fail(
      true,
      'gap: no residue lab panel or test form exists; the curated residue-test action carries no lot picker, no fee line and no cash-after readout',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/clearance expir/i)).toBeVisible();
  });

  test('Withdrawal days and discard hours carry their units and are never shown as a bare number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Health');
    await expect(office.getByText('Withdrawal clocks').first()).toBeVisible();
    test.fail(
      true,
      'gap: the clock is reported in ticks and days with no discard hours, and a not-yet-computed clock never says "not measured yet" - it simply has no row',
    );
    await expect(office.getByText(/\d+ hours?/).first()).toBeVisible();
    await expect(office.getByText(/not measured yet/).first()).toBeVisible();
  });

  test('The sale gate is one shared badge with one vocabulary at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' });
    await expect(gate).toBeVisible();
    test.fail(
      true,
      'gap: honey, meat and market outlets do not render the shared badge, so the vocabulary is not the same everywhere',
    );
    // The badge vocabulary is the shared one, not a per-outlet invention.
    await expect(
      gate.getByText(/^(Blocked|Clear|Check|Not checked)$/).first(),
    ).toBeVisible();
    await office.getByRole('button', { name: 'Market', exact: true }).click();
    await expect(
      office.getByRole('region', { name: 'Sale gate' }),
    ).toBeVisible();
  });

  test('A 360 px render of the result card has no horizontal overflow, and axe reports no serious or critical violations with the disposal dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await herdTab(page, 'Sell');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no result card and no disposal dialog to render at 360 px; only the open herd page could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('dialog', { name: /disposal/i }),
    ).toBeVisible();
  });
});
