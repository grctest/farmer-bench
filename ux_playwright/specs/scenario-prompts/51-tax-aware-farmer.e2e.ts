import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Tax-aware farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Tax desk" header
 * (tax position, filing window, next installment, prepaid balance), the
 * election sheet, the basis ledger, the filing checklist, the property-tax
 * card and the year-end close sheet.
 */
const prompt = loadPrompt('scenario-prompts/51-tax-aware-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('What-if form fields are visually distinct from live values and never mutate state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there are no what-if form fields on the Tax sheet - only the published Income, Tax due, Prepaid and Balance due figures',
    );
    await expect(office.getByText(/what-if/i)).toBeVisible();
  });

  test('The election sheet states which elections the engine records and which the player cannot change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Tax sheet')).toBeVisible();
    test.fail(
      true,
      'gap: no election sheet exists; the Tax sheet has no §179/bonus/MACRS election state or read-only election value',
    );
    await expect(office.getByText(/election sheet/i)).toBeVisible();
  });

  test('Every purchase shows the basis it records before confirm, and the ledger keeps it once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Tax sheet')).toBeVisible();
    test.fail(
      true,
      'gap: the purchase dialog has no basis line and there is no basis ledger on the Tax sheet',
    );
    await expect(office.getByText(/basis ledger/i)).toBeVisible();
  });

  test('The filing checklist shows the day-300 window, the once-per-year guard, the assessed tax, the prepayment application and any penalty with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Return not filed')).toBeVisible();
    test.fail(
      true,
      'gap: there is no filing checklist with the day-300 window, once-per-year guard or penalty reason; the Tax sheet shows only filed/not filed and four totals',
    );
    await expect(office.getByText(/day 300/i)).toBeVisible();
  });

  test('Property-tax installments show dates and posted amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no property-tax card with installment dates and posted amounts',
    );
    await expect(office.getByText(/property tax/i)).toBeVisible();
  });

  test('The close sheet reconciles the trial balance and labels each statement view.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no year-end close sheet with P&L, balance sheet, cash flow and a trial-balance check',
    );
    await expect(office.getByText(/trial balance/i)).toBeVisible();
  });

  test('The recap separates tax due, refunds, penalties, property tax and gains.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Tax due')).toBeVisible();
    test.fail(
      true,
      'gap: the Tax sheet has one balance line; refunds, penalties, property tax and gains are not separated anywhere',
    );
    await expect(office.getByText(/property tax/i)).toBeVisible();
  });

  test('Assets, parcels and filings are pickers; no raw id or tool name appears on the Tax desk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Tax sheet')).toBeVisible();
    test.fail(
      true,
      'gap: no asset, parcel or filing picker exists on the Tax sheet',
    );
    await expect(
      office.getByRole('combobox', { name: /asset|parcel|filing/i }),
    ).toBeVisible();
  });

  test('Payment amounts are bounded by cash and defaulted to the safe-harbour shortfall, with cash after shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the estimated-payment form is not on the Tax sheet; no default, bound or cash-after line is shown',
    );
    await expect(office.getByText(/safe harbour/i)).toBeVisible();
  });

  test('What-if fields are labelled preview and cannot mutate state; the engine-recorded election is shown beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: there is no preview-labelled what-if field and no engine-recorded election value beside it',
    );
    await expect(office.getByText(/preview, not filed/i)).toBeVisible();
  });

  test('The filing preview shows assessed tax, prepayments and refund or penalty before confirm, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Tax sheet')).toBeVisible();
    test.fail(
      true,
      'gap: the file-return action has no preview of assessed tax, applied prepayments or refund/penalty, and no receipt',
    );
    await expect(office.getByText(/assessed tax/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a what-if does not change the filed return.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no what-if field to compare with the filed return',
    );
    await expect(office.getByText(/what-if/i)).toBeVisible();
  });
});
