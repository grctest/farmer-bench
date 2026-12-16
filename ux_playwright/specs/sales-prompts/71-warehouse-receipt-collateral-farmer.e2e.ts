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
 *
 * Analysis (Partially supported): the engine has a complete, fail-closed lien
 * cycle - a receipt must exist before a stored lot can be pledged, a duplicate
 * pledge is refused, the pledged sale is hard-blocked at every consumed-lot
 * outlet with SALE_REQUIRES_LIEN_RELEASE, a payoff artifact gates the release,
 * and the lender observation publishes each pledged lot's receipt, payoff and
 * lien state plus the borrowing base - but the dashboard shows this as one
 * shelf table and a payoff button, with no lien badge on holdings or sale
 * dialogs, no collateral picker, no release button, no payoff or NAV preview,
 * and a borrowing-base panel that reads generic records instead of the lender
 * slice.
 *
 * Results (prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer):
 * partially functional; findings 0 critical, 3 high, 3 medium, 2 low - the lien
 * cycle is real, but F-71-01 counts pledged grain twice against the draw
 * ceiling, F-71-02 guards a different lot than sell_spot settles, F-71-03 leaves
 * several lot-consuming outlets unguarded and F-71-04 releases a pledge that is
 * not bound to a debt.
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
    // The Money desk is the right home; its lender panels render honestly.
    await expect(office.getByText('Borrowing base', { exact: true })).toBeVisible();
    await expect(office.getByText('Credit line', { exact: true })).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Lender card with pledge, borrow, pay off, release and sell - the lender slice is one shelf table and a payoff button, and the borrowing-base panel reads generic records',
    );
    await expect(office.getByText(/lender/i).first()).toBeVisible();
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
      'gap: there is no collateral drawer listing eligible and ineligible lots - collateral_id has no options, so the pledge field reads "No collateral records are available yet; type an id."',
    );
    await expect(office.getByText(/eligible/i).first()).toBeVisible();
    await expect(office.getByText(/no warehouse receipt/i)).toBeVisible();
  });

  test('The borrowing base rises once per pledge and a duplicate pledge is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base', { exact: true })).toBeVisible();
    await expect(
      office.getByText('No borrowing base or lien reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: pledging is a blind form with no base-increase preview - the engine refuses a second pledge and reports alreadyPledged, but nothing shows the existing pledge before or after; F-71-01 counts the same pledged grain twice against the draw ceiling',
    );
    await expect(office.getByText(/already pledged/i)).toBeVisible();
  });

  test('Every sale outlet blocks a pledged lot and offers the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Inventory' })).toBeVisible();
    test.fail(
      true,
      'gap: the lien is invisible until a sale fails - no padlock on holdings, no state in the sale wizard, and the SALE_REQUIRES_LIEN_RELEASE refusal arrives as an after-submit code rather than a blocked card with Pay off and View loan; F-71-02 lets sell_spot guard one lot and settle another, and F-71-03 leaves several outlets unguarded',
    );
    await expect(office.getByText(/pledged as collateral/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /pay off/i })).toBeVisible();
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
      'gap: pay_off_lien posts the operating principal only, and the form shows no principal/interest split, no cash-after line and no NAV effect - the summary covers borrow, repay, payroll and margin only',
    );
    await expect(office.getByText(/principal/i)).toBeVisible();
    await expect(office.getByText(/interest/i)).toBeVisible();
    await expect(office.getByText(/NAV/i).first()).toBeVisible();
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
      'gap: there is no per-lot Release action beside a paid-off lot - the shelf offers only Pay off even when payoffReady is true and the lien is still active; F-71-04 lets a release follow a re-borrow because the pledge stores no loan',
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
      'gap: no pledge, borrow or payoff movement can post from a guided surface, so the journal carries no collateral money lines; F-71-03 can realize cash while the pledged collateral leaves the farm',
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
      'gap: the lien is never shown as an engine-held state with its receipt and payoff artifact, so a forged release argument cannot be tried or proven refused on a player surface; F-71-04 shows release checks only markers',
    );
    await expect(office.getByText(/lien/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or receipt id appears on the Lender card or lot rows; lots are named by product and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no Lender card or lot row, and the raw tool index is the only way to record a warehouse receipt - lots are not named by product and quantity in a collateral view; F-71-05 accepts a receipt on any lot with no warehouse, fee, expiry or revocation',
    );
    await noEngineIds(page);
    await plainLanguage(page);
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
      'gap: the borrow field shows no available credit and caps at nothing in the UI - the engine enforces the line only - and no payoff total in $ is rendered',
    );
    await expect(office.getByText(/available credit/i)).toBeVisible();
  });

  test('Current state sits beside the choice: the borrowing base, drawn amount and available credit are visible in the borrow dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The credit-line panel already separates limit, drawn and available when
    // an operating line exists; the borrowing-base panel is its own region.
    await expect(office.getByText('Credit line', { exact: true })).toBeVisible();
    await expect(office.getByText('No operating line reported.')).toBeVisible();
    test.fail(
      true,
      'gap: no borrow dialog shows the borrowing base, drawn amount and available credit together - the borrowing-base panel derives from record fields instead of lender.advanceCents',
    );
    await expect(office.getByText('Drawn', { exact: true })).toBeVisible();
    await expect(office.getByText('Available', { exact: true })).toBeVisible();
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
      'gap: the generic receipt prints up to four *Cents keys and offers no next step, so no pledge, borrow, payoff or release receipt exists and no remaining-lien readout precedes a sale',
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
      'gap: there is no Lender card and no borrow or payoff dialog to render at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/borrowing base/i).first()).toBeVisible();
  });
});
