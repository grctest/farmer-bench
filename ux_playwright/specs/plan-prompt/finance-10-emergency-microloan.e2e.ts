import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Emergency microloan - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an `Emergency cash` card appears in the
 * `Money desk` only when the farm is in distress or has an overdraft. It shows
 * the cap, the price, the due day and a single `Draw` action. Repayment
 * reminders appear in the `Inbox` and on the `Deadline wall`.
 *
 * Analysis (Partially supported): the Money desk already renders a
 * distress-gated `Emergency credit` card with the flat 8%-per-10-days charge
 * beside the engine's ~292% annual equivalent, the cap, a due-day estimate and
 * `Draw`/`Repay`, and the engine refuses a second draw and never reuses an id,
 * but the draw and repay steps remain the generic specialist form (no visible
 * amount, no cash-after or first-charge preview, no interest-saved line), the
 * Inbox reminder is a fixed Night notice, and there is no closed-loan receipt
 * or AI distress monitor.
 *
 * Results (prompt_results/entity-readiness/finance/emergency-microloan):
 * partially functional - 3 medium (EM-05, EM-06, EM-07), 0 high; the distress
 * gate, unique monotonic id, $5,000 cap, 8%/10-day charge, ~292% annual
 * equivalent, once-per-period accrual and due-day servicing are live, but the
 * loan row publishes a zero rate (EM-05), the debt counter is not synced
 * (EM-06) and the cap is per draw with no aggregate limit (EM-07).
 */
const prompt = loadPrompt('plan-prompt/finance-10-emergency-microloan.md');

/** The card's empty-state sentence on a solvent farm. */
const NO_LOAN =
  'No emergency loan. This option appears only when cash is short.';

/** Open the Money desk and wait for the emergency credit card. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Emergency credit' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why a 10-day charge is not the same as a 10-day interest rate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: on a solvent farm the card is an empty state, and the period-vs-annual explanation only appears once cash is short (results: the charge is 8% per 10 days, about 292% a year)',
    );
    await expect(office.getByText(/annual equivalent/i)).toBeVisible();
  });

  test('The annual equivalent and the due day are visible before the draw.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: the card is an empty state until distress or a loan exists, so no annual equivalent or due day is visible before a draw - the due day is a client-side estimate presented as fact',
    );
    await expect(office.getByText(/about .* a year/i)).toBeVisible();
  });

  test('A solvent farm cannot draw, and a second open loan cannot be stacked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Draw', exact: true }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the solvent-farm guard holds, but no open loan exists in a fresh run so a second draw cannot be exercised or shown refused (results: EM-07 Medium - the cap is per draw, so concurrent micro loans are unlimited)',
    );
    // Engine authority (results stage 2): a solvent farm is refused.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'request_emergency_micro',
          args: { amountCents: 100000 },
        },
      ]);
      expect(refused.ok, 'a solvent farm cannot draw').toBe(false);
      expect(JSON.stringify(refused)).toMatch(/NOT_ELIGIBLE|NO_DISTRESS/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await expect(
      office.getByText(/already have an open emergency loan/i),
    ).toBeVisible();
  });

  test('Interest posts once per period, not once per day.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: no loan runs, so no per-period interest line and no next-charge amount are shown - the card prints only the next charge day (results stage 3: accrual is once per 10-day period keyed on microInterestChargedThroughDay)',
    );
    await expect(office.getByText(/next charge/i)).toBeVisible();
  });

  test('A missed due day produces a specific, recoverable default outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: no loan can be missed, and no default receipt with standing effect and recovery is rendered - a defaulted run is terminal (results stage 4: the default is remembered once and stops accrual, no crash)',
    );
    await expect(
      office.getByRole('region', { name: 'Default receipt' }),
    ).toBeVisible();
  });

  test('The AI cockpit can replay the draw, charges and repayment.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of the draw, charges or repayment',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('The draw amount is bounded to the cap, defaults to the cash gap, and is labelled in dollars.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: no draw sheet exists to bound the amount to the cap, default it to the gap or label it in dollars - the amount field is hidden, in cents, and optional',
    );
    await expect(
      office.getByRole('region', { name: 'Draw sheet' }),
    ).toBeVisible();
  });

  test('The period charge, annual equivalent, due day and cash after are on the confirm step, not only behind `View terms`.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: there is no confirm step, and the terms are only reachable behind View terms once a loan exists',
    );
    await expect(
      office.getByRole('region', { name: 'Draw confirm' }),
    ).toBeVisible();
  });

  test('Draw and repay end in an in-dialog receipt naming the loan id; no result arrives only as a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: no draw or repay can post, so no in-dialog receipt naming the loan id exists (results: EM-05 Medium - the loan row is issued with annualInterestBps 0)',
    );
    await expect(
      office.getByRole('region', { name: 'Loan receipt' }),
    ).toBeVisible();
  });

  test('Any missing rate, cap or balance reads `Not published`, never `$0`.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    const card = office
      .getByRole('heading', { name: 'Emergency credit' })
      .locator('..');
    await expect(card.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: the empty state hides the terms, and when a figure is missing the card prints "not reported" rather than "Not published" (results: EM-05 - the persisted rate reads 0 even though the charge is 292% a year)',
    );
    await expect(card.getByText('Not published')).toBeVisible();
  });

  test('A test names the behaviour: a second draw on an open loan is refused and the existing balance and due day are shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText(NO_LOAN)).toBeVisible();
    test.fail(
      true,
      'gap: no open loan exists in a fresh run, so the second-draw refusal and its balance/due-day message cannot be shown (results: the engine refusal does carry balance and due day, but EM-07 shows the cap is per draw)',
    );
    await expect(
      office.getByText(/existing balance and due day/i),
    ).toBeVisible();
  });
});
