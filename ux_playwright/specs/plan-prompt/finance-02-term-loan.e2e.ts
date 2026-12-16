import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Term loan - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance card "Term loan"; Shop financing
 * option on big purchases ("Finance this"); Inbox payment and covenant notices;
 * deadline rail; journal.
 *
 * Analysis (Partially supported): loan records render in a Loans table with
 * principal, rate, due day and remaining balance, and the desk pairs them with
 * collateral, covenant and borrowing-base panels plus working repay and
 * refinance tools that carry a real fee, rate step-up and duplicate guard; but
 * there is no offer dialog, no amortisation schedule anywhere in the product,
 * no payment-split receipt on screen, no "Finance this" option in the shop,
 * and no refinance comparison with break-even.
 *
 * Results (prompt_results/entity-readiness/finance/term-loan): partially
 * functional - 2 medium (TL-1, TL-2), 1 low (TL-3), 0 high; issuance, nightly
 * interest, due-day servicing, remembered default, standing-priced rates and
 * NAV are live, but the loan is an interest-only balloon (TL-1) and a defaulted
 * loan has no in-run cure (TL-2).
 */
const prompt = loadPrompt('plan-prompt/finance-02-term-loan.md');

/** Open the Money desk and wait for the loan panels. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Loans' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can take a loan, see the schedule and make a payment without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText('No loan records reported.')).toBeVisible();
    test.fail(
      true,
      'gap: no loan offer, amortisation schedule or payment sheet exists on the Money desk - the loan model is a balloon with no term or schedule (results: TL-1 Medium - TermLoanState carries only balance, rate and due date)',
    );
    await expect(
      office.getByRole('region', { name: 'Loan offer' }),
    ).toBeVisible();
  });

  test('Rate and terms are read-only and derived from lender state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Credit line' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no rate or term field is displayed with its lender-derived build - the rate in the table is a bps number and prime, spread and standing are never shown together',
    );
    await expect(office.getByText(/prime \+ spread/i)).toBeVisible();
  });

  test('Collateral and the lien gate are visible before and after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no collateral rows exist on a fresh farm and no lien gate is shown on a sale before or after a pledge - the asset sale screen never says "cannot sell until released"',
    );
    await expect(
      office.getByText(/cannot sell until released/i),
    ).toBeVisible();
  });

  test('Covenants and the check day are visible ahead of time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Covenants' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no covenant records or check-day countdown are shown before a breach - status is derived client-side and the caption admits it (results: the engine checks day 306)',
    );
    await expect(office.getByText(/day 306/)).toBeVisible();
  });

  test('The amortisation table reconciles to the ledger.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Loans' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no amortisation table to reconcile against the ledger - no amortisation code exists anywhere in the product (results: TL-1 - the loan is interest-only with one balloon)',
    );
    await expect(
      office.getByRole('region', { name: 'Amortisation table' }),
    ).toBeVisible();
  });

  test('Refinancing shows fees and break-even.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Loans' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no refinance sheet shows the old versus new schedule, fees or a break-even month - the 1% fee and +100 bps are posted silently',
    );
    await expect(office.getByText(/break-even month/i)).toBeVisible();
  });

  test('Late/default consequences are explained and remembered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no late-payment or default state is shown with its fee, standing hit or memory - only generic loan codes exist (results: TL-2 Medium - the default is remembered once but permanently quarantines the loan)',
    );
    await expect(office.getByText(/late fee/i)).toBeVisible();
  });

  test('The AI cockpit can replay the underwriting and payments.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of underwriting or payments - finance tools have no trace domain',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or loan/asset id appears on the offer, card or amortisation surface; ids sit in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no offer, loan card or amortisation surface exists, so a loan id is never presented with a disclosure around it',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Loan disclosure' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled ($, %, months), the rate is read-only, and the term picker defaults to the shortest schedule that fits the payment.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: no principal field, term picker or read-only rate exists to bound, label or default (results: TL-3 Low - status lists terms but not the next installment or payoff amount)',
    );
    await unitsOnNumbers(page);
    await expect(
      page.getByRole('dialog').getByRole('combobox', { name: /term/i }),
    ).toBeVisible();
  });

  test('The offer shows total interest, APR and collateral before acceptance, and the payment posts with an in-dialog receipt that matches the amortisation row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Loans' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no offer with total interest, APR and collateral exists, and no payment receipt matches an amortisation row - the receipt keeps only cents details',
    );
    await expect(office.getByText(/total interest/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is serious/critical clean, and covenant status is icon + word.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: covenant rows are empty and their status is never shown as an icon plus word',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('table', { name: /Covenant/i }),
    ).toBeVisible();
  });

  test('A test names the pledged-asset sale block and the refinance duplicate guard.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pledged asset exists to block a sale, and no refinance duplicate guard is surfaced - it only refuses at the engine',
    );
    await expect(office.getByText(/duplicate the loan record/i)).toBeVisible();
  });
});
