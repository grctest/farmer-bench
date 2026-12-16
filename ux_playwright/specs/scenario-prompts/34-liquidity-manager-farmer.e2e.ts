import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage, noEngineIds } from '../../support/probes.ts';

/**
 * Liquidity-manager farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Cash room" header,
 * the payable wall, the credit card stack, the covenant board, the collateral
 * shelf and the alerts inbox; the Settlement desk for postings.
 *
 * Analysis (Partially supported): the Money desk already shows cash, debt,
 * NAV, the operating line, borrowing base, emergency credit, collateral,
 * covenants and obligations, but the cash projection, the covenant headroom,
 * the in-dialog rate/fee/covenant preview and the season solvency verdict the
 * prompt builds around are missing or unpublished.
 *
 * Results (prompt_results/agent-readiness-v6/liquidity-manager-farmer):
 * partially ready; the treasury surface is broad and state-derived -
 * obligations, both NAV bases, credit and lender status, borrowing,
 * repayment, term credit, emergency micro, refinance, collateral pledge and
 * lien release are registered and feed one Night finance order with interest
 * accrual, term-loan service, automatic line draws, covenant checks and
 * overdraft distress, with caller overrides ignored or whatIf-gated - findings
 * 2 medium, 1 low: the only cash projection is payables-only (L34-R1), a
 * granted lender consent is never consumed (L34-R2), and the two credit
 * readouts expose different what-if surfaces (L34-R3); economics not
 * established.
 */
const prompt = loadPrompt('scenario-prompts/34-liquidity-manager-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The projection is labeled payables-only and lists what it does not model.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The payable wall is real, with each obligation's date and severity.
    await expect(office.getByText('Obligations').first()).toBeVisible();
    const obligations = office.getByRole('list', { name: 'Upcoming obligations' });
    if (await obligations.isVisible().catch(() => false)) {
      await expect(obligations).toBeVisible();
    }
    test.fail(
      true,
      'gap: there is no cash projection drawer - project_cash_flow is published by the engine with an honest payables_only basis, but no component calls it, so it is neither labelled payables-only nor lists the receivables and scheduled income it omits',
    );
    const projection = office.getByRole('region', { name: 'Cash projection' });
    await expect(projection).toBeVisible();
    await expect(
      projection.getByText(
        /This projection lists known payables only; receivables and scheduled income are not included\./,
      ),
    ).toBeVisible();
    await expect(projection.getByText(/not included/i)).toBeVisible();
    // L34-R1 (Medium): project_cash_flow is read-only, takes a horizon of
    // 1-365 days, reports receivablesModeled: false and the historical ledger
    // leg beside the forecast. The drawer must list the missing inflows.
    await expect(
      projection.getByText(/pending credit disbursements/i),
    ).toBeVisible();
    await expect(projection.getByText(/stored-grain proceeds/i)).toBeVisible();
    await expect(projection.getByText(/1-365 days/i)).toBeVisible();
  });

  test('A credit preview shows rate, fees, cash in, debt after and covenant effect from engine values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The operating line and borrowing base are read out today.
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    await expect(office.getByText('Operating line').first()).toBeVisible();
    test.fail(
      true,
      'gap: no credit dialog previews rate, fees, cash in, debt after and covenant effect together - action-catalog.ts:1389 exposes amount only, and the rest appear, if at all, after the fact in the receipt',
    );
    const preview = office.getByRole('region', { name: 'Credit preview' });
    await expect(preview).toBeVisible();
    for (const line of ['Rate', 'Fees', 'Cash in', 'Debt after', 'Covenant']) {
      await expect(preview.getByText(line)).toBeVisible();
    }
    // Engine authority (stage 3): the rate is state-derived - caller rating,
    // rate and limit keys are ignored - and the field says so.
    await expect(preview.getByText(/set by the lender from your rating/i)).toBeVisible();
    await expect(preview.getByText(/caller .*(ignored|not accepted)/i)).toBeVisible();
  });

  test('Every payable row shows its date and funding source, and no high-severity alert is truncated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const obligations = office.getByRole('list', { name: 'Upcoming obligations' });
    await expect(obligations).toBeVisible();
    // Rows carry a due day and an enabling tool...
    await expect(obligations.getByText(/day \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: obligation rows carry a due day and an enabling tool but no funding source, and the list is capped by a scrolling max-height (finance-desk.tsx:1544) with no severity guarantee',
    );
    await expect(office.getByText(/funding source/i).first()).toBeVisible();
  });

  test('Covenant status shows threshold, current value, headroom and the next remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The header is honest that headroom is not published...
    await expect(office.getByText('Covenant headroom').first()).toBeVisible();
    await expect(office.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: covenant headroom is not projected - the KPI prints "Not published" (office-dialog.tsx:335) while the covenant table shows threshold and actual separately, with no headroom and no remedy',
    );
    const board = office.getByRole('region', { name: 'Covenant board' });
    await expect(board).toBeVisible();
    for (const line of ['Threshold', 'Current', 'Headroom', 'Status', 'Remedy']) {
      await expect(board.getByText(line).first()).toBeVisible();
    }
    // L34-R2 (Medium): the granted new-debt consent is never consumed, so
    // every later draw skips the covenant marker even after the conditions
    // changed; consent must be per draw.
    await expect(board.getByText(/consent.*per draw/i)).toBeVisible();
    await expect(board.getByText(/remedy.*cost/i).first()).toBeVisible();
  });

  test('A lien block names the loan and offers the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no blocked sale names the loan behind a lien and links its release - the lender shelf lists pledged lots and a payoff verb only',
    );
    const block = office.getByRole('region', { name: 'Lien block' });
    await expect(block).toBeVisible();
    await expect(block.getByText(/loan/i).first()).toBeVisible();
    await expect(block.getByRole('button', { name: /release/i })).toBeVisible();
    // Engine authority (stage 5): every consumed-lot outlet asks the same
    // lienSaleStatusForLot decision, so the block can name the loan and the
    // release path with one shared reason.
    await expect(block.getByText(/shared lien decision/i)).toBeVisible();
  });

  test('Cash and debt reconcile to the ledger after every borrowing or repayment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Cash, debt and NAV are settled header values, and NAV has its buckets.
    await expect(office.getByText('NAV breakdown').first()).toBeVisible();
    test.fail(
      true,
      'gap: the NAV residual check reconciles assets and liabilities, but no per-transaction receipt reconciles cash and debt after a borrowing or repayment',
    );
    const receipt = office.getByRole('region', { name: 'Posting receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/cash/i)).toBeVisible();
    await expect(receipt.getByText(/debt/i)).toBeVisible();
    await expect(receipt.getByText(/ledger/i)).toBeVisible();
    // Engine authority (stage 4): repayment reports paid = debt before -
    // debt after and the outstanding balance, so the receipt cannot claim
    // more than the engine paid.
    await expect(receipt.getByText(/outstanding/i)).toBeVisible();
    await expect(receipt.getByText(/reconciles/i).first()).toBeVisible();
  });

  test('The recap states solvency and the bankruptcy classification if reached, with both NAV bases.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The KPI does state solvency today, in one word.
    await expect(office.getByText('Solvency').first()).toBeVisible();
    test.fail(
      true,
      'gap: the header states solvency only as a one-word KPI - no season recap carries the bankruptcy classification and both NAV bases, and no tight window is marked',
    );
    const recap = office.getByRole('region', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(recap.getByText(/solven/i)).toBeVisible();
    await expect(recap.getByText(/cost basis|market basis/i).first()).toBeVisible();
    // Engine authority (stage 7): bankruptcyReason/isBankrupt classify the
    // terminal state and get_nav_breakdown always exposes both the holding and
    // the forced-liquidation basis.
    await expect(recap.getByText(/forced liquidation/i)).toBeVisible();
    await expect(
      recap.getByText(/bankruptcy classification|not bankrupt/i),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Cash room, a credit card or a receipt; the line, loan and asset are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    // Engine authority (stage 1): the treasury reads are phase-free and
    // read-only, so the Cash room can show them without a turn.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of [
        'get_upcoming_obligations',
        'get_credit_status',
        'get_lender_status',
        'get_nav_breakdown',
      ]) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is advertised`).toBeDefined();
        expect(tool?.readOnly, `${name} only reads`).toBe(true);
        expect(tool?.phase, `${name} works in every phase`).toBe('*');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the obligations list prints the enabling tool name verbatim in a mono chip on the Cash room',
    );
    await plainLanguage(page);
    await noEngineIds(page);
  });

  test('Every amount is bounded by the headroom or balance, unit-labelled, and defaulted to a defensible value; an over-limit entry shows its error at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw or repay amount field is rendered with a bound, a $ unit and a default - the desk only prints the line readout',
    );
    const dialog = office.getByRole('region', { name: 'Credit dialog' });
    await expect(dialog).toBeVisible();
    const amount = dialog.getByRole('spinbutton', { name: /amount/i });
    await expect(amount).toBeVisible();
    await expect(amount).toHaveAttribute('max');
    await expect(dialog.getByText(/over the limit|exceeds headroom/i)).toBeVisible();
    // Engine authority (stage 3): the emergency micro is capped at $5,000 and
    // refused without a state-derived distress reason.
    await expect(office.getByText(/emergency.*\$5,000/i).first()).toBeVisible();
  });

  test("Cash, debt, headroom and covenant state sit next to the choice, and the projection's payables-only scope is visible on the drawer itself.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no credit choice carrying cash, debt, headroom and covenant state beside it, and no projection drawer to scope',
    );
    const stack = office.getByRole('region', { name: 'Credit card stack' });
    await expect(stack).toBeVisible();
    await expect(stack.getByText(/cash/i).first()).toBeVisible();
    await expect(stack.getByText(/debt/i).first()).toBeVisible();
    await expect(stack.getByText(/headroom/i).first()).toBeVisible();
    await expect(stack.getByText(/covenant/i).first()).toBeVisible();
    // L34-R3 (Low): both readouts label their what-if blocks hypothetical,
    // but only the lender readout accepts the guarantee/rate/tier keys, and
    // the recorded rate must stay the authoritative one.
    await expect(stack.getByText(/hypothetical/i).first()).toBeVisible();
    await expect(stack.getByText(/recorded rate/i).first()).toBeVisible();
  });

  test('A borrowing ends in an in-dialog receipt, and a test names it: drawing the line updates cash and debt together and the covenant headroom after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: no borrowing receipt shows cash and debt settling together with covenant headroom after - the generic receipt keeps at most four money lines',
    );
    const receipt = office.getByRole('region', { name: 'Borrowing receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/cash/i)).toBeVisible();
    await expect(receipt.getByText(/debt/i)).toBeVisible();
    await expect(receipt.getByText(/headroom/i)).toBeVisible();
    await expect(receipt.getByRole('button', { name: /do another/i })).toBeVisible();
    // L34-R2 (Medium): the consent marker must be consumed by the draw, so a
    // later draw during an open breach regains the new-debt covenant marker.
    await expect(receipt.getByText(/consent.*consumed/i)).toBeVisible();
  });
});
