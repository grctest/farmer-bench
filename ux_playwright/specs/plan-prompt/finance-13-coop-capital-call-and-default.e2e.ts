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
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Co-op capital call and default - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Co-op` card under the `Money desk` or
 * `Community` section. A call becomes a pinned `Capital call` action on day 30
 * with a 14-day notice. Payment, deferral and default outcomes appear in the
 * `Inbox`, the `Journal` and on the `Deadline wall`.
 *
 * Analysis (Partially supported): the engine runs a real annual call with a
 * day-30 issue, a 14-day notice, a 10%-of-equity amount, a persisted
 * three-deferral cap, a documented default (equity write-down, standing hit,
 * recoverable debt marker) and a `pay`/`defer` tool, but the player-facing side
 * is four numbers in the Money desk read from records, with no call card, no
 * deferral count, no three-way comparison, no default receipt and no
 * year-boundary warning.
 */
const prompt = loadPrompt('plan-prompt/finance-13-coop-capital-call-and-default.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what a capital call is and how it differs from a loan.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    // With no membership the panel is honest about having nothing to report.
    await expect(
      office.getByText('No co-op capital reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the panel only lists patronage, retained equity, a call figure and a due day - it never says a call is an equity obligation with a due day, not a loan',
    );
    await expect(office.getByText(/not a loan|equity obligation/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The call amount, due day and remaining deferrals are visible at all times.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the scheduled call is engine state and the panel figure is cumulative paid, not the outstanding call; the due-day row never fills and the remaining deferral count is never published',
    );
    await expect(
      office.getByText(/deferrals? (remaining|left)/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Deferral is a real bounded action, with the count and new due day shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: defer is a boolean hidden under More arguments - no Defer action, no deferral count and no new due day appear anywhere on the Money desk',
    );
    await expect(
      office.getByRole('button', { name: /^Defer/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Default shows the equity write-down, standing hit and debt in one receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the default is applied at Night with a notice only - the Money desk shows none of the equity write-down, standing hit or debt marker, and no receipt combines them',
    );
    await expect(office.getByText(/write-down/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Only one call exists per year and a call cannot be paid or deferred twice.', async ({
    page,
  }) => {
    // Engine guard: with no membership (or no outstanding call) a settle or a
    // defer is refused and posts nothing.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const settle = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: {} },
      ]);
      expect(settle.ok, 'there is no outstanding call to settle').toBe(false);
      const defer = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: { defer: true } },
      ]);
      expect(defer.ok, 'there is no outstanding call to defer').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused call action posts no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the UI shows no call id and no read-only receipt - a paid call cannot be seen as closed, so a duplicate cannot be refused on screen',
    );
    await expect(office.getByText(/already paid/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A year-end call has a safe settlement path.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Year boundary', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the year-boundary panel reports carryover but has no capital-call note or settlement path; the obligation prints a raw day with no "settles in the new year" wording',
    );
    await expect(office.getByText(/Settles in the new year/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The AI cockpit can follow the call from issue to settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cockpit streams logs and a timeline only - no Co-op monitor follows membership, equity, call ids, deferral count, due day, the model\'s decisions and the ledger lines',
    );
    await expect(
      office.getByText('Co-op monitor', { exact: true }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The payment amount is bounded to the outstanding call, defaults to full, and shows cash after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no payment sheet - the amount is not bounded to the call, not defaulted to full and cash after is never shown',
    );
    await expect(
      office.getByRole('spinbutton', { name: /payment/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The three-way comparison - pay, defer, default - is shown before any commitment with equity and standing after each.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no comparison exists - the only pre-commit numbers are the panel\'s four fields, with no equity after or standing after for any of the three choices',
    );
    await expect(office.getByText(/standing after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Pay and defer end in an in-dialog receipt; a default produces one receipt with the write-down, standing and debt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt shows returned details, but the call card does not persist the outcome - no call id, cash after or equity after stays on screen',
    );
    await expect(office.getByText(/call id/i)).toBeVisible({ timeout: 2_000 });
  });

  test('After a deferral the remaining count and the new due day are visible on the sheet and on the card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Night can defer automatically when cash is short, spending the count without the player choosing it, and nothing shows `1 deferral used, 2 left` or the shifted due day',
    );
    await expect(office.getByText(/1 deferral used/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A test names the behaviour: paying a closed call is refused and the read-only receipt is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Co-op capital', { exact: true }).first(),
    ).toBeVisible();
    // pay_coop_call is the repay path for a defaulted call and is refused when
    // no defaulted debt is on record (NO_DEFAULT).
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = await submitTurn(request, sessionId, [
        { name: 'pay_coop_call', args: {} },
      ]);
      expect(result.ok, 'there is no defaulted call to repay').toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: putting NO_OUTSTANDING_CALL on screen is not enough - paying a closed call never shows the read-only receipt, and the co-op codes have no language copy',
    );
    await expect(office.getByText(/read-only receipt/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
