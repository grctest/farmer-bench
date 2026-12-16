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
 *
 * Results (prompt_results/entity-readiness/finance/coop-capital-call):
 * partially ready; overall Partially functional for technical support and not
 * established for economics; findings 0 high, 3 medium (COOP-06, COOP-07,
 * COOP-08), 0 low.
 */
const prompt = loadPrompt('plan-prompt/finance-13-coop-capital-call-and-default.md');

/** Join the co-op in a fresh API session, returning the session id. */
async function memberSession(
  request: Parameters<typeof createSession>[0],
): Promise<{ sessionId: string }> {
  const { sessionId } = await createSession(request);
  const join = await submitTurn(request, sessionId, [
    { name: 'join_coop', args: { shares: 1 } },
  ]);
  expect(join.ok, `joining the co-op should succeed: ${join.code}`).toBe(true);
  return { sessionId };
}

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
    // Stage 2 (Fully functional): the call is 10% of persisted equity, with a
    // 14-day notice and a year-carrying due date.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const join = await submitTurn(request, sessionId, [
        { name: 'join_coop', args: { shares: 1 } },
      ]);
      expect(join.ok).toBe(true);
      const equity = Number(join.results[0]?.details?.['equityCents']);
      const scheduled = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: { callPct: 0.5 } },
      ]);
      expect(scheduled.ok).toBe(true);
      const details = scheduled.results[0]?.details ?? {};
      expect(details['callPct']).toBe(0.1);
      expect(
        details['callCents'],
        'the call is 10% of the member equity',
      ).toBe(Math.round(equity * 0.1));
      expect(typeof details['dueDay']).toBe('number');
      expect(
        details['dueYearIndex'],
        'the due date carries its crop year',
      ).toBe(0);
      expect(
        details['ignoredArgs'],
        'a caller cannot set the call percentage',
      ).toContain('callPct');
    } finally {
      await stopSession(request, sessionId);
    }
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
    // Stage 3 (Fully functional): three deferrals shift the due date seven
    // absolute days each; a fourth is refused non-destructively.
    const request = page.request;
    const { sessionId } = await memberSession(request);
    try {
      const scheduled = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: {} },
      ]);
      expect(scheduled.ok).toBe(true);
      const firstDueDay = Number(
        scheduled.results[0]?.details?.['dueDay'],
      );
      let dueDay = firstDueDay;
      for (let count = 1; count <= 3; count += 1) {
        const deferred = await submitTurn(request, sessionId, [
          { name: 'coop_capital_call', args: { defer: true } },
        ]);
        expect(deferred.ok).toBe(true);
        const details = deferred.results[0]?.details ?? {};
        expect(details['deferrals']).toBe(count);
        expect(details['cap']).toBe(3);
        dueDay = Number(details['dueDay']);
        expect(
          dueDay,
          'each deferral moves the due day seven days',
        ).toBe(((firstDueDay - 1 + 7 * count) % 365) + 1);
      }
      const fourth = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: { defer: true } },
      ]);
      expect(fourth.ok, 'a fourth deferral is refused').toBe(false);
      const capped = fourth.results[0]?.details ?? {};
      expect(capped['code']).toBe('DEFERRAL_CAP_REACHED');
      expect(capped['deferrals']).toBe(3);
      expect(capped['cap']).toBe(3);
      expect(capped['enablingTool']).toBe('coop_capital_call');
    } finally {
      await stopSession(request, sessionId);
    }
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
      'gap: COOP-07 - the default is applied at Night with a notice only; the defaulted debt is a funds memo outside the ledger and NAV, and the Money desk shows none of the 5% equity write-down, the 10-point standing hit or the debt marker, so no receipt combines them',
    );
    await expect(office.getByText(/write-down/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Only one call exists per year and a call cannot be paid or deferred twice.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await memberSession(request);
    try {
      const scheduled = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: {} },
      ]);
      expect(scheduled.ok).toBe(true);
      const callId = scheduled.results[0]?.details?.['id'];
      const again = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: {} },
      ]);
      expect(again.ok, 'a second call for the year is refused').toBe(false);
      expect(again.results[0]?.details?.['code']).toBe('CALL_ALREADY_SCHEDULED');
      expect(again.results[0]?.details?.['existingId']).toBe(callId);
      const cashBefore = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const paid = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: {} },
      ]);
      expect(paid.ok).toBe(true);
      expect(paid.results[0]?.details?.['callId']).toBe(callId);
      const callCents = Number(paid.results[0]?.details?.['callCents']);
      const cashAfter = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect(
        (cashAfter ?? 0) - (cashBefore ?? 0),
        'payment leaves cash exactly once',
      ).toBe(-callCents);
      const secondPayment = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: {} },
      ]);
      expect(secondPayment.ok, 'a paid call cannot be paid twice').toBe(false);
      expect(secondPayment.results[0]?.details?.['code']).toBe(
        'NO_OUTSTANDING_CALL',
      );
      const secondDefer = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: { defer: true } },
      ]);
      expect(secondDefer.ok, 'a paid call cannot be deferred either').toBe(
        false,
      );
      const cashFinal = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect(cashFinal, 'the refused actions change no cash').toBe(cashAfter);
      test.fail(
        true,
        'gap: COOP-06 - after the call is paid, schedule_coop_capital_call can stack a second call in the same year because the manual producer never writes coop_call_scheduled:<year>; the UI also shows no call id and no read-only receipt',
      );
      const restacked = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: {} },
      ]);
      expect(
        restacked.ok,
        'one call per year holds after the first is paid',
      ).toBe(false);
      await startFarm(page);
      await openOffice(page, 'Money');
      const office = page.getByRole('dialog', { name: 'Farm office' });
      await expect(office.getByText(/already paid/i)).toBeVisible({
        timeout: 2_000,
      });
    } finally {
      await stopSession(request, sessionId);
    }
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
    // Stage 4 (Fully functional): the tool pays the whole outstanding call and
    // reports the call id, due date, deferrals and the updated paid total.
    const request = page.request;
    const { sessionId } = await memberSession(request);
    try {
      const scheduled = await submitTurn(request, sessionId, [
        { name: 'schedule_coop_capital_call', args: {} },
      ]);
      const callCents = Number(scheduled.results[0]?.details?.['callCents']);
      const cashBefore = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const paid = await submitTurn(request, sessionId, [
        { name: 'coop_capital_call', args: { call: 1 } },
      ]);
      expect(paid.ok).toBe(true);
      const details = paid.results[0]?.details ?? {};
      expect(details['callCents']).toBe(callCents);
      expect(details['dueDay']).toBe(scheduled.results[0]?.details?.['dueDay']);
      expect(details['deferralCap']).toBe(3);
      expect(details['capitalCallCents']).toBe(callCents);
      expect(details['ignoredArgs'], 'the amount is the call, not a choice').toContain(
        'call',
      );
      const cashAfter = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      expect((cashAfter ?? 0) - (cashBefore ?? 0)).toBe(-callCents);
    } finally {
      await stopSession(request, sessionId);
    }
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
    const { sessionId } = await memberSession(request);
    try {
      const result = await submitTurn(request, sessionId, [
        { name: 'pay_coop_call', args: {} },
      ]);
      expect(result.ok, 'there is no defaulted call to repay').toBe(false);
      const details = result.results[0]?.details ?? {};
      expect(details['code']).toBe('NO_DEFAULT');
      expect(
        String(details['debtKey']),
        'the default debt key is scoped to the current crop year',
      ).toMatch(/0$/);
      test.fail(
        true,
        'gap: COOP-08 - the debt key is year-scoped and pay_coop_call takes no year, so a default carried into the next year can never be paid; putting NO_OUTSTANDING_CALL on screen is not enough - paying a closed call never shows the read-only receipt, and the co-op codes have no language copy',
      );
      const nextYear = await submitTurn(request, sessionId, [
        { name: 'pay_coop_call', args: { yearIndex: 1 } },
      ]);
      expect(
        nextYear.ok,
        'an old default stays payable by its year',
      ).toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
    await expect(office.getByText(/read-only receipt/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
