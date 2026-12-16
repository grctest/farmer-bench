import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Tax-aware farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Tax desk" header
 * (tax position, filing window, next installment, prepaid balance), the
 * election sheet, the basis ledger, the filing checklist, the property-tax
 * card and the year-end close sheet.
 *
 * Analysis (Partially supported): the Money desk has a Tax sheet with engine
 * income, tax due, prepaid and balance, filed and extension badges and three
 * verbs (file, pay an estimate, set an election), and the filing tool behind it
 * carries the day-300 window, once-per-year guard, prepayment application,
 * refund and unsupported-deduction assessment; but there is no election sheet
 * with what-if values, no basis ledger, no filing checklist with a window
 * countdown, no property-tax card, no year-end close sheet and no tax recap.
 *
 * Results (prompt_results/agent-readiness-v6/tax-aware-farmer): partially
 * functional; findings 3 high, 1 medium, 2 low - the same cumulative purchase
 * basis is expensed and depreciated every year and each purchase is recorded
 * twice (TAX-05), a pre-filing close erases the income the return measures
 * (TAX-06), and the prepaid-input cap is deducted as if it were an expense
 * (TAX-07).
 */
const prompt = loadPrompt('scenario-prompts/51-tax-aware-farmer.md');

/** The farm office with the Money desk open on its Tax sheet. */
async function taxDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Tax sheet' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('What-if form fields are visually distinct from live values and never mutate state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    // The live figures are published as plain money lines...
    await expect(office.getByText('Income', { exact: true })).toBeVisible();
    await expect(office.getByText('Tax due', { exact: true })).toBeVisible();
    // ...but there is no what-if field to distinguish from them. The report:
    // "No election sheet. set_tax_election is a bare form; the current
    // election state per asset is never shown, so a what-if cannot sit beside
    // the engine value."
    test.fail(
      true,
      'gap: no what-if fields exist on the Tax sheet - the election form is a bare tool form and the engine value is never shown beside it, so preview and live cannot be told apart',
    );
    await expect(office.getByText(/what-if/i)).toBeVisible();
  });

  test('The election sheet states which elections the engine records and which the player cannot change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Return not filed')).toBeVisible();
    // No election state is shown on the sheet. The report: "the current
    // election state per asset is never shown".
    test.fail(
      true,
      'gap: no election sheet - the Tax sheet shows no current election state per asset and does not say which elections the engine records from purchase basis and which the player cannot change',
    );
    await expect(office.getByText(/election sheet/i)).toBeVisible();
  });

  test('Every purchase shows the basis it records before confirm, and the ledger keeps it once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(
      office.getByText('Balance due', { exact: true }),
    ).toBeVisible();
    // No basis ledger exists. The report: "No basis ledger. Nothing shows an
    // asset's cost, acquisition year, remaining basis, this year's
    // depreciation or the election applied, and nothing links a row back to
    // its purchase."
    test.fail(
      true,
      "gap: no basis ledger - an asset's cost, acquisition year, remaining basis, this year's depreciation and the election applied are never shown, and a purchase never states the basis it records before confirm; TAX-05 (High): the same cumulative purchase basis is deducted every year and each machine purchase is recorded under both its equipment id and its machine id, doubling the basis",
    );
    await expect(office.getByText(/basis ledger/i)).toBeVisible();
  });

  test('The filing checklist shows the day-300 window, the once-per-year guard, the assessed tax, the prepayment application and any penalty with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    // The filed state is a badge only; the window lives inside the tool.
    await expect(office.getByText('Return not filed')).toBeVisible();
    // Engine authority (stage 4, window): before day 300 the return is refused
    // with OUTSIDE_FILING_WINDOW.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const early = await submitTurn(page.request, sessionId, [
        { name: 'file_tax_return', args: {} },
      ]);
      expect(early.ok, 'a return before day 300 is refused').toBe(false);
      expect(early.code).toBe('OUTSIDE_FILING_WINDOW');
    } finally {
      await stopSession(page.request, sessionId);
    }
    // The report: "The day-300 window, the once-per-year guard, the assessed
    // tax, prepayments applied and any penalty are only discovered inside the
    // form or in its error."
    test.fail(
      true,
      'gap: no filing checklist - the day-300 window, once-per-year guard, assessed tax, prepayment application and penalty reason are only discovered inside the filing form or its error',
    );
    await expect(office.getByText(/day 300/i)).toBeVisible();
  });

  test('Property-tax installments show dates and posted amounts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Prepaid', { exact: true })).toBeVisible();
    // There is no property-tax card. The report: "No property-tax card in
    // finance-desk.tsx; installments are not projected."
    test.fail(
      true,
      'gap: no property-tax card - installments, their dates and posted amounts are not projected anywhere on the Money desk',
    );
    await expect(office.getByText(/property tax/i)).toBeVisible();
  });

  test('The close sheet reconciles the trial balance and labels each statement view.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(
      office.getByText(/Engine figures for the year to date/),
    ).toBeVisible();
    // Engine authority (stage 6, once per year): a second close is refused.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const first = await submitTurn(page.request, sessionId, [
        { name: 'close_period', args: {} },
      ]);
      expect(first.ok, `the first close should post: ${first.code}`).toBe(true);
      const second = await submitTurn(page.request, sessionId, [
        { name: 'close_period', args: {} },
      ]);
      expect(second.ok, 'a second close in the same year is refused').toBe(
        false,
      );
      expect(second.code).toBe('ALREADY_CLOSED');
    } finally {
      await stopSession(page.request, sessionId);
    }
    // No close sheet exists. The report: "No close sheet: the trial balance,
    // P&L, balance sheet and cash flow are not surfaced, so 'does it
    // reconcile?' cannot be answered in play."
    // TAX-06: closePeriod zeroes every income and expense account, so a close
    // before filing erases the income the return measures.
    test.fail(
      true,
      'gap: no close sheet - the trial balance, P&L, balance sheet and cash flow are not surfaced and labelled, so the reconciliation cannot be checked in play; TAX-06 (High): closePeriod zeroes every income and expense account into retained earnings, and the return measures income from exactly those accounts, so a pre-filing close makes income read as zero',
    );
    await expect(office.getByText(/trial balance/i)).toBeVisible();
  });

  test('The recap separates tax due, refunds, penalties, property tax and gains.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Tax due', { exact: true })).toBeVisible();
    // One balance line only. The report: "No tax recap and no second-cycle
    // comparison; the season recap has no tax lines."
    test.fail(
      true,
      'gap: the Tax sheet has one balance line - refunds, penalties, property tax and gains are not separated, and the season recap has no tax lines',
    );
    await expect(office.getByText(/refund/i)).toBeVisible();
  });

  test('Assets, parcels and filings are pickers; no raw id or tool name appears on the Tax desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Return not filed')).toBeVisible();
    // No asset, parcel or filing picker exists on the sheet. The report: "the
    // payment form field is a raw cents number" and the election form is a
    // bare tool form.
    test.fail(
      true,
      'gap: no asset, parcel or filing picker exists on the Tax sheet - the payment amount is a raw cents field and the election is a bare tool form',
    );
    await expect(
      office.getByRole('combobox', { name: /asset|parcel|filing/i }),
    ).toBeVisible();
  });

  test('Payment amounts are bounded by cash and defaulted to the safe-harbour shortfall, with cash after shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Prepaid', { exact: true })).toBeVisible();
    // Engine authority (stage 4): a non-positive amount is a validation error,
    // an amount above cash is refused for funds, and an accepted payment moves
    // cash exactly once.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cash = before.context?.finance?.cashCents ?? 0;
      const zero = await submitTurn(page.request, sessionId, [
        { name: 'pay_estimated_tax', args: { amountCents: 0 } },
      ]);
      expect(zero.ok, 'a zero estimate is refused').toBe(false);
      expect(zero.code).toBe('VALIDATION_ERROR');
      const tooMuch = await submitTurn(page.request, sessionId, [
        { name: 'pay_estimated_tax', args: { amountCents: cash + 100 } },
      ]);
      expect(tooMuch.ok, 'an estimate above cash is refused').toBe(false);
      expect(tooMuch.code).toBe('INSUFFICIENT_FUNDS');
      const paid = await submitTurn(page.request, sessionId, [
        { name: 'pay_estimated_tax', args: { amountCents: 10_000 } },
      ]);
      expect(paid.ok, `the payment should post: ${paid.code}`).toBe(true);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'cash falls by exactly the payment',
      ).toBe(cash - 10_000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // The report: "The payment amount is an unbounded-feeling cents field; it
    // is not defaulted to the safe-harbour shortfall and cash after is not
    // shown beside it."
    test.fail(
      true,
      'gap: the estimated-payment field is a raw cents amount - it is not bounded by cash, not defaulted to the safe-harbour shortfall, and cash after is not shown beside it',
    );
    await expect(office.getByText(/safe harbour/i)).toBeVisible();
  });

  test('What-if fields are labelled preview and cannot mutate state; the engine-recorded election is shown beside them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Income', { exact: true })).toBeVisible();
    // The report: "a what-if is not a filing" - and the sheet never labels a
    // preview or shows the engine-recorded value beside it.
    test.fail(
      true,
      'gap: no preview-labelled what-if field exists, and the engine-recorded election is not shown beside one - a what-if cannot be distinguished from a filing',
    );
    await expect(office.getByText(/preview, not filed/i)).toBeVisible();
  });

  test('The filing preview shows assessed tax, prepayments and refund or penalty before confirm, and the receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await taxDesk(page);
    await expect(office.getByText('Tax due', { exact: true })).toBeVisible();
    // The report: "the receipt is the generic action receipt".
    test.fail(
      true,
      'gap: the file-return action has no preview of assessed tax, applied prepayments or refund/penalty, and its receipt is the generic action receipt that repeats none of them; TAX-07 (High): stateDerivedTaxPosition deducts prepaidInputCapCents, the 50%-of-income ceiling itself, as if it were a prepaid expense, so every return gets a free deduction of half its ordinary income',
    );
    await expect(office.getByText(/assessed tax/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a what-if does not change the filed return.', async ({
    page,
  }) => {
    await startFarm(page);
    await taxDesk(page);
    await noOverflow360(page, { dialog: true });
    // The sheet fits at 360 px, but there is no what-if field to compare with
    // the filed return.
    test.fail(
      true,
      'gap: no what-if field exists, so nothing can show that a what-if leaves the filed return unchanged',
    );
    await expect(
      page.getByRole('dialog', { name: 'Farm office' }).getByText(/what-if/i),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });
});
