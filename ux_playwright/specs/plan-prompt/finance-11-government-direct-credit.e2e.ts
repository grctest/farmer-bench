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
 * Government direct credit - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Credit` section.
 * A `Government-backed credit` row appears when a commercial application has
 * been denied or a `Farming finance` objective is active. The card shows
 * eligibility, plan readiness, decision day and funds day. Events land in the
 * `Inbox` and on the `Deadline wall`.
 *
 * Analysis (Partially supported): the engine already enforces the denial gate,
 * product caps, processing lag and one disbursement per product, and the Money
 * desk carries a farm-plan panel, a lender shelf and quick actions for
 * `request_credit`, `get_credit_status` and `file_lender_package`, but there is
 * no government-backed credit card, no eligibility checklist, no decision or
 * funds timeline and no application tracker, so nothing player-facing shows
 * the denial-to-disbursement path.
 *
 * Results (prompt_results/entity-readiness/finance/government-direct-credit):
 * partially ready; overall Partially functional for technical support and not
 * established for economics; findings 1 high (GOV-06), 1 medium (GOV-07),
 * 1 low (GOV-08).
 */
const prompt = loadPrompt('plan-prompt/finance-11-government-direct-credit.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why the guaranteed product requires a commercial denial.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_direct', amountCents: 500_000 },
        },
      ]);
      expect(
        result.ok,
        'government direct credit is refused before a commercial denial',
      ).toBe(false);
      const details = result.results[0]?.details ?? {};
      // Stage 2 (Fully functional): the gate is state-derived, names the
      // guaranteed product as the fallback and carries its advisory lag.
      expect(details['reason']).toBe('COMMERCIAL_DENIAL_REQUIRED');
      expect(
        details['product'],
        'the guaranteed product is named as the fallback',
      ).toBe('government_guaranteed');
      expect(
        details['lagDays'],
        'the fallback carries its own advisory lag',
      ).toBe(14);
      expect(details['advisoryOnly']).toBe(true);
      expect(
        details['fallbackDisbursementScheduled'],
        'no fallback disbursement is scheduled on the refusal',
      ).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused application disburses no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The farm plan and cash-flow evidence are visible, editable and persisted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Money desk carries the Farm plan panel; with no plan filed it says
    // so and points at recording one (FarmPlanCard).
    await expect(
      office.getByText('Farm plan', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/No plan recorded for this year/),
    ).toBeVisible();
    // Stage 3 (Fully functional): the evidence is state-derived. Caller flags
    // are ignored, and a bare projection name is not evidence.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const flagged = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: {
            product: 'government_direct',
            amountCents: 500_000,
            cashFlowProjectionFiled: true,
            farmPlanFiled: true,
          },
        },
      ]);
      const ignored = flagged.results[0]?.details?.['ignoredArgs'];
      expect(
        ignored,
        'caller-supplied filing flags are ignored, not trusted',
      ).toEqual(expect.arrayContaining(['cashFlowProjectionFiled', 'farmPlanFiled']));
      const bareName = await submitTurn(request, sessionId, [
        {
          name: 'file_lender_package',
          args: { documents: ['cash_flow_projection'] },
        },
      ]);
      expect(bareName.ok, 'a bare projection name is not filed').toBe(false);
      const missing = bareName.results[0]?.details ?? {};
      expect(missing['code']).toBe('MISSING_DOCUMENT');
      expect(
        missing['reason'],
        'the projection needs a verified accountant artifact',
      ).toMatch(/verified accountant projection artifact id/);
      expect(missing['enablingTool']).toBe('manage_consultation');
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the plan panel is a read-only budget table - no credit-specific checklist shows which plan items an application needs, and the cash-flow projection (file_lender_package) needs an accountant artifact id the panel never mentions',
    );
    await expect(office.getByText(/cash[- ]flow/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The decision and funds dates are shown before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Credit line', { exact: true }).first(),
    ).toBeVisible();
    // Stage 4: an approved request returns the lag and both dates. The
    // guaranteed product needs no commercial denial, so it can be requested.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 1_000_000 },
        },
      ]);
      expect(
        result.ok,
        `the guaranteed request should be approved: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details ?? {};
      expect(details['lagDays']).toBe(21);
      expect(
        typeof details['disbursementDay'],
        'the funds day is returned with the approval',
      ).toBe('number');
      expect(details['disbursementYearIndex']).toBe(0);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: request_credit schedules a disbursement and returns both days, but the form shows neither beforehand and no card or timeline prints a decision day or funds day',
    );
    await expect(
      office.getByText(/decision day|funds day/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Exactly one disbursement and one debt record are created.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    // Stage 4: one scheduled item settles into one term loan named after it.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 1_000_000 },
        },
      ]);
      expect(result.ok).toBe(true);
      const details = result.results[0]?.details ?? {};
      const scheduledId = String(details['scheduledId']);
      expect(scheduledId).toMatch(/^CRD-/);
      expect(
        details['loanId'],
        'the debt record is named after the application',
      ).toBe(`CREDIT-government_guaranteed-${scheduledId}`);
      expect(
        details['amountCents'],
        'the borrower receives exactly the approved amount',
      ).toBe(1_000_000);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the engine guards one call per product per year and Night issues one term loan per disbursement, but pending items are not records and no surface reconciles one disbursement to one debt record or names the application id',
    );
    await expect(office.getByText(/disbursement/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A forged denial claim or a duplicate application cannot mint cash.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      // A typed denial claim is provenance only: it writes an
      // unverified_denial_claim marker and never the authoritative one.
      const claimed = await submitTurn(request, sessionId, [
        { name: 'record_credit_denial', args: { product: 'government_direct' } },
      ]);
      const claim = claimed.results[0]?.details ?? {};
      expect(claim['code'] ?? claimed.code).toBe('ADVISORY_ONLY');
      expect(
        claim['authoritative'],
        'the caller claim is never authoritative',
      ).toBe(false);
      const retried = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_direct', amountCents: 500_000 },
        },
      ]);
      expect(
        retried.ok,
        'a forged denial claim does not unlock the guaranteed product',
      ).toBe(false);
      expect(retried.results[0]?.details?.['reason']).toBe(
        'COMMERCIAL_DENIAL_REQUIRED',
      );
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents,
        'a forged denial claim plus a refused request mints no cash',
      ).toBe(cashBefore);
      // A duplicate application is refused while the first is pending, and
      // the refusal points at the existing one instead of posting again.
      const first = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 500_000 },
        },
      ]);
      expect(first.ok).toBe(true);
      const firstDetails = first.results[0]?.details ?? {};
      const cashAfterFirst = (await sessionDetail(request, sessionId)).context
        ?.finance?.cashCents;
      const duplicate = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 500_000 },
        },
      ]);
      expect(duplicate.ok, 'a second pending application is refused').toBe(
        false,
      );
      const duplicateDetails = duplicate.results[0]?.details ?? {};
      expect(duplicateDetails['code']).toBe('DUPLICATE_CREDIT_REQUEST');
      expect(
        duplicateDetails['pendingId'],
        'the refusal links the existing application',
      ).toBe(firstDetails['scheduledId']);
      expect(duplicateDetails['pendingDueDay']).toBe(
        firstDetails['disbursementDay'],
      );
      expect(
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents,
        'the refused duplicate mints no cash',
      ).toBe(cashAfterFirst);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The AI cockpit can follow one application from denial to repayment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Credit line', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cockpit streams logs and a timeline only - no Application tracker follows a product, denial evidence, plan checklist, decision, lag, disbursement and the model\'s calls',
    );
    await expect(
      page.getByText('Application tracker', { exact: true }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The application amount is bounded to the product cap, defaults from the plan, and is labelled in dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Credit line', { exact: true }).first(),
    ).toBeVisible();
    // Stage 1: a request above the direct-product cap is silently capped at
    // fsaDirectOperating.maxCents (40,000,000c = $400,000).
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const overCap = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_direct', amountCents: 50_000_000 },
        },
      ]);
      expect(overCap.ok).toBe(false);
      expect(
        overCap.results[0]?.details?.['amountCents'],
        'the requested amount is bounded to the published product cap',
      ).toBe(40_000_000);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the product picker hides under More options and the cap is applied silently - no amount control shows the product cap in dollars or defaults from the plan',
    );
    // GOV-06 (High): a guarantee is lender risk-sharing, not extra principal.
    const { sessionId: guaranteeSession } = await createSession(request);
    try {
      const guaranteed = await submitTurn(request, guaranteeSession, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 10_000_000 },
        },
      ]);
      if (guaranteed.ok) {
        const details = guaranteed.results[0]?.details ?? {};
        expect(
          details['amountCents'],
          'GOV-06: the scheduled principal is exactly the requested amount',
        ).toBe(10_000_000);
        expect(
          details['guaranteedCents'],
          'the guaranteed share is reported as a term',
        ).toBe(9_000_000);
        expect(details['guaranteePct']).toBe(0.9);
      }
    } finally {
      await stopSession(request, guaranteeSession);
    }
    await expect(office.getByText(/product cap/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The decision and funds days, rate, term and first payment are on the review step before submit and before accept.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Credit line', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no credit-deal preview - actionSummaryLines has no request_credit branch, so rate, term, lag, first payment and total cost appear only in the result',
    );
    // Stage 1: the approved rate is the discounted guaranteed rate.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 1_000_000 },
        },
      ]);
      if (result.ok) {
        const details = result.results[0]?.details ?? {};
        expect(
          typeof details['rateBps'],
          'the rate is published with the approval',
        ).toBe('number');
        expect(details['rateBps']).toBeLessThan(details['baseRateBps'] as number);
      }
    } finally {
      await stopSession(request, sessionId);
    }
    await expect(office.getByText(/first payment/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Submission and acceptance end in an in-dialog receipt with the application id and the resulting debt row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Loans').first()).toBeVisible();
    test.fail(
      true,
      'gap: funding creates CREDIT-<product>-<scheduledId> and the Loans table shows it, but the application id is never named to the player and no submission or acceptance receipt exists',
    );
    await expect(office.getByText(/application id/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The plan checklist uses `Done` / `Missing` words and each `Fix` link opens the exact field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Farm plan', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no eligibility checklist exists - there is no `Done` / `Missing` row and no `Fix: <item>` link that opens the exact field',
    );
    await expect(
      office.getByRole('button', { name: /^Fix: / }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A test names the behaviour: a second pending application is refused and links the existing one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Credit line', { exact: true }).first(),
    ).toBeVisible();
    // The engine refuses a duplicate per product per year (stage 5), but the
    // refusal is never surfaced and no pending application can be opened.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 500_000 },
        },
      ]);
      expect(first.ok).toBe(true);
      const second = await submitTurn(request, sessionId, [
        {
          name: 'request_credit',
          args: { product: 'government_guaranteed', amountCents: 500_000 },
        },
      ]);
      expect(second.ok).toBe(false);
      const details = second.results[0]?.details ?? {};
      expect(details['code']).toBe('DUPLICATE_CREDIT_REQUEST');
      expect(details['enablingTool']).toBe('get_credit_status');
      expect(details['pendingId']).toBe(
        first.results[0]?.details?.['scheduledId'],
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: DUPLICATE_CREDIT_REQUEST has no language copy and a second attempt cannot link the existing pending id - the engine refuses it, the UI never shows it',
    );
    await expect(office.getByText(/already pending/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
