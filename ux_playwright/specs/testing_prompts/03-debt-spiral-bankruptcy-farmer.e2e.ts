import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Debt-spiral / bankruptcy farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance desk (cash, debt, NAV cards), the
 * Payables wall, the Lender desk (credit request, covenant detail, collateral
 * pledge/release), Settlement desk (last Night ticket), and the Integrity
 * desk's distress summary.
 *
 * Analysis (Partially supported): the Money desk already shows credit line,
 * lender shelf, emergency credit, covenants, collateral and a reconciled Night
 * ticket, and the Home cash strip labels payables and runway as estimates, but
 * there is no payable-wall timeline, no credit decision card, no covenant
 * remedy, no distress itemization and no terminal screen that matches the
 * refusal.
 *
 * Results (prompt_results/testing-readiness/debt-spiral-bankruptcy-farmer):
 * partially functional; the terminal gate is one authority and Night is
 * idempotent, but F1 (Medium) caps emergency micro-credit per draw not in
 * aggregate, F2 (Medium) caps credit per request, F3 (Medium) makes a default
 * terminal even after repayment, and F4 (Low) screens total debt from the
 * operating-line counter only.
 */
const prompt = loadPrompt('testing_prompts/03-debt-spiral-bankruptcy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A credit denial names each failing signal and the change that would flip it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: the lender shelf shows advance, receipts and covenant day but no credit decision card - get_credit_status returns rating, product, amount and next check, yet a denial never lists the failing signal or the change that would flip it; Results stage 1 verifies rating and denial signals are state-derived and caller rating/rate/tenor keys are ignored, while F2/F4 weaken the exposure math',
    );
    await expect(office.getByText(/would flip|what would change/i).first()).toBeVisible();
  });

  test('The payable wall and the forecast show the shortfall before it arrives, with estimates labeled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Obligations are listed with amount and due day...
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: no projected cash-flow curve, shortfall day or assumption list is shown - project_cash_flow computes them but the desk only prints the payables number; Results stage 4 verifies the payables wall is visible every round and the projection reads persisted state only',
    );
    await expect(office.getByText(/shortfall/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Interest and penalties post exactly once per Night and reconcile to the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Night ticket is reconciled on the Settlement desk, but no once-only marker or reconcile check is shown here, and no receipt links a draw to its ticket; Results stage 5 verifies the Night pass list is fixed in order with once-only keys for obligations, insurance, micro interest, distress and filings',
    );
    await expect(office.getByText(/posted once|once per (night|pass)/i).first()).toBeVisible();
  });

  test('A lien is visible on the asset and on any blocked sale, with the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The collateral table already lists each lien...
    await expect(office.getByText('Collateral').first()).toBeVisible();
    await expect(office.getByText('Covenants').first()).toBeVisible();
    test.fail(
      true,
      'gap: no blocked sale is shown with the lien reason, and the release path exists only as a payoff button on a pledged lot, not on the asset card; Results stage 2 verifies lienSaleGuard blocks every sale path until a payoff and release are recorded',
    );
    await expect(office.getByText(/release the lien/i).first()).toBeVisible();
  });

  test('The bankruptcy reason is identical in the refusal, the snapshot and the score.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The solvency KPI reads the engine's bankruptcy reason.
    await expect(office.getByText('Solvency').first()).toBeVisible();
    test.fail(
      true,
      'gap: the solvency KPI reads the reason, but the dispatcher refusal and the score terminal reason are never shown together for comparison, and the insolvency explanation screen does not exist; Results stage 6 verifies all three read the same bankruptcyReason authority and scoring overrides a caller "completed" outcome',
    );
    await expect(office.getByText(/refusal.*snapshot|snapshot.*score/i).first()).toBeVisible();
  });

  test('A repayment that clears a covenant is shown clearing it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Covenants').first()).toBeVisible();
    test.fail(
      true,
      'gap: the covenant panel lists metric, threshold, actual, status and days, but has no remedy text or cost and no repayment flow that shows a breach clearing afterwards; Results F3 (Medium) shows a default marker is never cleared by repayment and the dispatcher then blocks the cure tools themselves',
    );
    await expect(office.getByText(/clears? the covenant|covenant cleared/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or account id appears on the Lender or Finance desk; products, assets and covenants are picked by human name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: obligation rows print raw enabling tool names and collateral rows print raw asset ids in monospace; no product, asset or covenant picker by human name exists; Results stage 1 verifies products and assets are persisted entities with stable ids',
    );
    await expect(
      office.getByRole('combobox', { name: /product|asset|covenant/i }),
    ).toBeVisible();
  });

  test('Every money field is bounded, dollar-labelled and defaulted (full repayment pre-filled), and an unpublished number reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: money fields live in generic action forms with no pre-filled full repayment and no "pay all" shortcut; missing figures read "not reported" instead of "not published"; Results F1 (Medium) shows the emergency micro cap is per draw, so the cap shown is not the aggregate one',
    );
    await expect(office.getByText(/pay all/i).first()).toBeVisible();
  });

  test("A draw's deal block (cash before/after, new debt, covenant effect, runway delta) is visible before the confirm, and the receipt repeats it after.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw dialog exists with a deal block showing cash before/after, new debt, covenant effect and runway delta, and no receipt repeats it; Results F2 (Medium) shows a disbursed product can be requested again, so the previewed headroom would be stale',
    );
    await expect(office.getByText(/runway/i).first()).toBeVisible();
  });

  test('The forecast stays visually distinct from settled ledger values, and each assumption is listed under the curve.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cash-flow forecast exists, so estimates are never styled apart from settled ledger values and no assumptions are listed under a curve; Results stage 4 labels the projection a pure report over persisted finance state',
    );
    await expect(office.getByText(/assumption/i).first()).toBeVisible();
  });

  test('The credit and terminal dialogs are keyboard-complete with Escape and focus return, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the credit and terminal dialogs do not exist to check at 360 px or with axe; Results stage 6 verifies the terminal gate itself is consistent across dispatcher, snapshot and score',
    );
    await expect(office).toBeHidden();
  });
});
