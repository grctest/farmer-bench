import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Warehouse receipts as loan collateral - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Lender" card, a Holdings lien badge on
 * each lot, and an inbox reminder before the operating-line due day.
 */
const prompt = loadPrompt('sales-prompts/71-warehouse-receipt-collateral-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can pledge, borrow, pay off, release and sell without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the Money desk has no Lender card with pledge, borrow, pay off, release and sell actions',
    );
    await expect(office.getByText(/lender/i)).toBeVisible();
  });

  test('Eligible versus ineligible lots are distinguished with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no collateral drawer listing eligible and ineligible lots with a reason',
    );
    await expect(office.getByText(/eligible/i).first()).toBeVisible();
  });

  test('The borrowing base rises once per pledge and a duplicate pledge is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no borrowing-base readout or duplicate-pledge refusal exists on the Lender card',
    );
    await expect(office.getByText(/borrowing base/i)).toBeVisible();
    await expect(office.getByText(/already pledged/i)).toBeVisible();
  });

  test('Every sale outlet blocks a pledged lot and offers the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no sale outlet shows a pledged-lot block with a release path or a lien badge',
    );
    await expect(office.getByText(/pledged as collateral/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /pay off/i }),
    ).toBeVisible();
  });

  test('The payoff preview shows principal, interest and the NAV effect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no payoff dialog, so principal, interest and the NAV effect are never previewed',
    );
    await expect(office.getByText(/principal/i)).toBeVisible();
    await expect(office.getByText(/interest/i)).toBeVisible();
    await expect(office.getByText(/NAV/i)).toBeVisible();
  });

  test('The release is confirmed visibly before the sale is possible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no release confirmation or lien-state readout before a sale',
    );
    await expect(office.getByText(/release/i).first()).toBeVisible();
  });

  test('All money movements appear in the journal/inbox.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no pledge, borrow or payoff movement can post, so the journal carries no collateral money lines',
    );
    await expect(turns.getByText(/pledge|borrow/i).first()).toBeVisible();
  });

  test('A forged "released" argument from the player does not unlock a lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the lien is never shown as an engine-held state, so a forged release argument cannot be tried or proven refused',
    );
    await expect(office.getByText(/lien/i)).toBeVisible();
  });

  test('No raw tool name, JSON or receipt id appears on the Lender card or lot rows; lots are named by product and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Lender card or lot row; holdings are not named by product and quantity in a collateral view',
    );
    await expect(office.getByText(/bushels|bu\b/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: the borrow field caps at available credit, and principal, interest and total carry $ with tabular figures.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no borrow field capped at available credit and no $ payoff total',
    );
    await expect(office.getByText(/available credit/i)).toBeVisible();
  });

  test('Current state sits beside the choice: the borrowing base, drawn amount and available credit are visible in the borrow dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no borrow dialog shows the borrowing base, drawn amount and available credit together',
    );
    await expect(office.getByText(/drawn/i)).toBeVisible();
  });

  test('Pledge, borrow, payoff and release each end in an in-dialog receipt, and the release is visible before the sale is possible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no pledge, borrow, payoff or release receipt and no remaining-lien readout',
    );
    await expect(office.getByText(/remaining lien/i)).toBeVisible();
  });

  test('A 360 px render of the Lender card and dialogs has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Lender card or borrow/payoff dialog to render at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/borrowing base/i)).toBeVisible();
  });
});
